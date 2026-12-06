/**
 * 🛟 Concierge de verdade com volta para o simulado.
 * Tenta o motor do BotAí; se ele não responder, demorar demais ou mandar algo estranho,
 * quem responde é o concierge simulado, sem mensagem de erro na tela.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import { limparOpcoes } from "./opcoes";
import type { ConciergeClient, ConciergeMessage, ConciergeReply, ConciergeRequest } from "./types";

/**
 * Confere a resposta do motor antes de mostrar: só mensagens com texto, só lugares
 * que o app conhece (o plano abre a tela do lugar pelo id). Devolve null se nada prestar.
 */
export function limparRespostaDoMotor(reply: unknown, lugarExiste: (id: string) => boolean): ConciergeReply | null {
    const lista = (reply as ConciergeReply | null)?.messages;
    if (!Array.isArray(lista)) return null;
    const agora = Date.now();
    const messages: ConciergeMessage[] = [];
    lista.forEach((m, i) => {
        const text = typeof m?.text === "string" ? m.text.trim() : "";
        if (!text) return;
        const items = Array.isArray(m.plan?.items) ? m.plan!.items.filter((it) => it && lugarExiste(String(it.placeId))) : [];
        const options = limparOpcoes(m.options, lugarExiste);
        const quickReplies = Array.isArray(m.quickReplies) ? m.quickReplies.filter((q) => typeof q === "string" && q.trim()).slice(0, 3) : [];
        messages.push({
            id: typeof m.id === "string" && m.id ? m.id : `motor-${agora}-${i}`,
            role: "concierge",
            text,
            at: typeof m.at === "number" ? m.at : agora,
            source: "motor",
            ...(options.length ? { options } : {}),
            // Enquanto há opções para escolher, o plano ainda não vem.
            ...(!options.length && m.plan && items.length ? { plan: { ...m.plan, people: Math.max(1, Number(m.plan.people) || 2), items } } : {}),
            ...(quickReplies.length ? { quickReplies } : {}),
        });
    });
    return messages.length ? { messages } : null;
}

export function conciergeComVolta(motor: ConciergeClient, simulado: ConciergeClient, lugarExiste: (id: string) => boolean): ConciergeClient {
    return {
        name: "botai",
        async send(req: ConciergeRequest): Promise<ConciergeReply> {
            try {
                const limpa = limparRespostaDoMotor(await motor.send(req), lugarExiste);
                if (limpa) return limpa;
            } catch {
                // motor fora do ar, túnel caído ou demora: segue no simulado
            }
            const r = await simulado.send(req);
            return { messages: r.messages.map((m) => ({ ...m, source: "simulado" as const })) };
        },
    };
}
