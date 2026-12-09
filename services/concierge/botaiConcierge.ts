/**
 * 🌊 Ponte com o motor do BotAí. Ligada com EXPO_PUBLIC_CONCIERGE_MODO=botai (veja index.ts:
 * se o motor não responder, o simulado responde no lugar).
 *
 * O motor do BotAí roda no PC do Erling (Node). Quando esta ponte for ligada,
 * o Boraí manda o pedido do viajante para o motor, e o motor:
 *   1. procura parceiros na cidade do viajante;
 *   2. conversa com o atendente de cada negócio, que confere a Agenda da Suíte;
 *   3. devolve a resposta no formato ConciergeReply (types.ts).
 *
 * Para ligar (quando o motor tiver a rota pronta):
 *   EXPO_PUBLIC_CONCIERGE_MODO=botai
 *   EXPO_PUBLIC_BOTAI_MOTOR_URL=<endereço do motor>
 *
 * O que o motor precisa ter (combinado aqui, para quem for fazer o lado de lá):
 *   POST {MOTOR}/concierge/mensagem
 *   corpo:   ConciergeRequest (JSON)
 *   resposta: ConciergeReply  (JSON)
 *   cabeçalho Authorization: Bearer <token de sessão da conta Tagged/Firebase>
 *   O motor confere o token antes de responder. Nenhuma chave fica dentro do app.
 */
import type { ConciergeClient, ConciergeReply, ConciergeRequest } from "./types";
import { atualizarEndereco, enderecoDoMotor, enderecoFuncionou } from "@/services/motor/endereco";
import { semConexao } from "@/services/motor/cliente";

const TIMEOUT_MS = 30_000;

/** Quando o login existir, devolve o token da sessão (Firebase Auth). */
export type TokenProvider = () => Promise<string | null>;

class SemConexao extends Error {}

async function mandar(base: string, req: ConciergeRequest, token: string | null): Promise<ConciergeReply> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        let res: Response;
        try {
            res = await fetch(`${base}/concierge/mensagem`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(req),
                signal: controller.signal,
            });
        } catch {
            throw new SemConexao("sem conexão com o motor");
        }
        if (semConexao(res.status)) throw new SemConexao(`motor respondeu ${res.status}`);
        if (!res.ok) throw new Error(`motor respondeu ${res.status}`);
        const j = (await res.json()) as ConciergeReply;
        enderecoFuncionou(base);
        return j;
    } finally {
        clearTimeout(timer);
    }
}

export function createBotaiConcierge(getToken: TokenProvider): ConciergeClient {
    return {
        name: "botai",
        async send(req: ConciergeRequest): Promise<ConciergeReply> {
            const base = enderecoDoMotor();
            if (!base) throw new Error("EXPO_PUBLIC_BOTAI_MOTOR_URL não foi preenchido no .env");
            const token = await getToken();
            try {
                return await mandar(base, req, token);
            } catch (e) {
                // o túnel mudou? lê o motor.json e tenta de novo no endereço novo
                if (!(e instanceof SemConexao)) throw e;
                const novo = await atualizarEndereco();
                if (!novo || novo === base) throw e;
                return mandar(novo, req, token);
            }
        },
    };
}
