/**
 * 🔌 Conversa com o motor do BotAí (no PC do Erling). O endereço entra no APK na hora de gerar:
 *   EXPO_PUBLIC_BOTAI_MOTOR_URL=<endereço do motor>
 * Sem endereço, o app fica só na demonstração. Se o motor não responder, cada tela segue com o
 * que já tem (a demonstração nunca some). O login vai no cabeçalho, nunca na URL.
 */
import { getSessionToken } from "@/services/auth/taggedAuth";

const BASE = (process.env.EXPO_PUBLIC_BOTAI_MOTOR_URL ?? "").trim().replace(/\/+$/, "");

export const motorLigado = !!BASE;

export class ErroDoMotor extends Error {
    constructor(
        public status: number,
        mensagem: string,
    ) {
        super(mensagem);
    }
}

type Opcoes = { metodo?: "GET" | "POST"; corpo?: unknown; login?: boolean; ms?: number };

/** Chama o motor. Erro de rede ou demora vira ErroDoMotor com status 0. */
export async function chamarMotor<T>(caminho: string, { metodo = "GET", corpo, login = false, ms = 12_000 }: Opcoes = {}): Promise<T> {
    if (!BASE) throw new ErroDoMotor(0, "motor desligado");
    const token = login ? await getSessionToken() : null;
    if (login && !token) throw new ErroDoMotor(401, "sem login");
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), ms);
    try {
        const r = await fetch(`${BASE}${caminho}`, {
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
        return j as T;
    } catch (e) {
        if (e instanceof ErroDoMotor) throw e;
        throw new ErroDoMotor(0, "sem conexão com o motor");
    } finally {
        clearTimeout(relogio);
    }
}
