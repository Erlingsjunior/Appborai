/**
 * 🔌 Conversa com o motor do BotAí (no PC do Erling). O endereço muda quando o túnel reinicia:
 * services/motor/endereco.ts lê https://appborai.com/motor.json e guarda o último que funcionou;
 * o EXPO_PUBLIC_BOTAI_MOTOR_URL do APK é a reserva.
 * Sem endereço, o app fica só na demonstração. Se o motor não responder, cada tela segue com o
 * que já tem. O login vai no cabeçalho, nunca na URL.
 */
import { getSessionToken } from "@/services/auth/taggedAuth";
import { atualizarEndereco, enderecoDoMotor, enderecoFuncionou, motorConfigurado } from "./endereco";

/** O APK tem motor (o endereço pode mudar). */
export const motorLigado = motorConfigurado();

export class ErroDoMotor extends Error {
    constructor(
        public status: number,
        mensagem: string,
    ) {
        super(mensagem);
    }
}

type Opcoes = { metodo?: "GET" | "POST"; corpo?: unknown; login?: boolean; ms?: number };

/** Chama o motor. Erro de rede ou demora vira ErroDoMotor com status 0; aí lê o motor.json e tenta mais uma vez. */
export async function chamarMotor<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
    const base = enderecoDoMotor();
    if (!base) throw new ErroDoMotor(0, "motor desligado");
    try {
        return await chamarEm<T>(base, caminho, opcoes);
    } catch (e) {
        if (!(e instanceof ErroDoMotor) || !semConexao(e.status)) throw e;
        const novo = await atualizarEndereco();
        if (!novo || novo === base) throw e;
        return chamarEm<T>(novo, caminho, opcoes);
    }
}

/** Túnel morto: sem resposta (0) ou o Cloudflare responde 502/530/1033 no lugar do motor. */
export const semConexao = (status: number) => status === 0 || status === 502 || status === 530;

async function chamarEm<T>(base: string, caminho: string, { metodo = "GET", corpo, login = false, ms = 12_000 }: Opcoes): Promise<T> {
    const token = login ? await getSessionToken() : null;
    if (login && !token) throw new ErroDoMotor(401, "sem login");
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), ms);
    try {
        const r = await fetch(`${base}${caminho}`, {
            method: metodo,
            headers: {
                Accept: "application/json",
                ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {}),
            signal: controle.signal,
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new ErroDoMotor(r.status, (j as { error?: string })?.error ?? `motor respondeu ${r.status}`);
        enderecoFuncionou(base);
        return j as T;
    } catch (e) {
        if (e instanceof ErroDoMotor) throw e;
        throw new ErroDoMotor(0, "sem conexão com o motor");
    } finally {
        clearTimeout(relogio);
    }
}
