/**
 * 🤝 Contrato do concierge.
 *
 * As telas do Boraí falam SÓ com esta interface. Hoje quem responde é o
 * `mockConcierge` (respostas locais, sem internet). Amanhã quem responde é o
 * `botaiConcierge`, que manda o pedido para o motor do BotAí (no PC do Erling)
 * e o motor conversa com o atendente de cada negócio, que confere a Agenda.
 *
 * Trocar um pelo outro não mexe em tela nenhuma: veja services/concierge/index.ts.
 */
import type { Language } from "@/constants/languages";

export type ConciergeRole = "viajante" | "concierge";

export type PlanItem = {
    placeId: string;
    /** "Jantar · mesa na varanda" — já no idioma do pedido */
    label: string;
    time: string; // "20:00"
    /** "hoje" | "amanhã" | "sábado" — já no idioma do pedido */
    dayLabel: string;
    dayKey: "hoje" | "amanha" | "data";
    /** data curta para o bilhete ("sáb., 12/12"), quando dayKey = "data" */
    dateLabel?: string;
};

export type ConciergePlan = {
    title: string;
    people: number;
    items: PlanItem[];
};

export type ConciergeMessage = {
    id: string;
    role: ConciergeRole;
    text: string;
    at: number; // epoch ms
    plan?: ConciergePlan;
    /** Respostas prontas para tocar ("Primeira vez dos dois", "Reservar os dois"). */
    quickReplies?: string[];
    /** Quem respondeu: o motor do BotAí (concierge de verdade) ou o simulado. */
    source?: "motor" | "simulado";
};

export type ConciergeRequest = {
    conversationId: string;
    /** id do viajante (o mesmo uid da conta Tagged, quando o login existir) */
    travellerId: string;
    language: Language;
    /** cidade onde o viajante está, para o motor procurar parceiros perto */
    city: string;
    text: string;
    /** conversa até aqui, do mais antigo ao mais novo */
    history: ConciergeMessage[];
};

export type ConciergeReply = {
    messages: ConciergeMessage[];
};

export interface ConciergeClient {
    /** Nome curto, para a tela de diagnóstico e os registros. */
    readonly name: "simulado" | "botai";
    send(request: ConciergeRequest): Promise<ConciergeReply>;
}
