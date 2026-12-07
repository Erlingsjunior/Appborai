/**
 * 💬 Conversas com o concierge: título curto, data, arquivada ou não.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import type { ConciergeMessage } from "./types";

export type Conversa = {
    id: string;
    title: string;
    createdAt: number;
    updatedAt: number;
    archived?: boolean;
    /** foco escolhido no Início ("negocios", "cultura"…); vai em todo pedido desta conversa */
    focus?: string;
    messages: ConciergeMessage[];
};

let seq = 0;

export function novaConversa(primeira: ConciergeMessage, semTitulo: string, agora = Date.now(), focus?: string): Conversa {
    return { id: `c-${agora}-${seq++}`, title: semTitulo, createdAt: agora, updatedAt: agora, messages: [primeira], ...(focus ? { focus } : {}) };
}

/** Título: o do plano, se já tem plano; senão a primeira frase da pessoa (curta). */
export function tituloDaConversa(messages: ConciergeMessage[], semTitulo: string): string {
    const plano = [...messages].reverse().find((m) => m.plan?.title)?.plan?.title;
    if (plano) return plano;
    const primeira = messages.find((m) => m.role === "viajante")?.text.trim();
    if (!primeira) return semTitulo;
    const frase = primeira.split(/(?<=[.!?])\s/)[0];
    return frase.length > 48 ? `${frase.slice(0, 47).trimEnd()}…` : frase;
}

/** Lista para a tela: as ativas (mais novas primeiro) e as arquivadas, à parte. Só conversas com pedido. */
export function separarConversas(conversas: Conversa[]): { ativas: Conversa[]; arquivadas: Conversa[] } {
    const uteis = conversas.filter((c) => c.messages.some((m) => m.role === "viajante")).sort((a, b) => b.updatedAt - a.updatedAt);
    return { ativas: uteis.filter((c) => !c.archived), arquivadas: uteis.filter((c) => c.archived) };
}
