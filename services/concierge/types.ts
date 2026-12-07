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

/**
 * Uma opção para a pessoa escolher (até 3 por etapa, 9 no total). Nome, cidade, nota,
 * preço e descrição vêm do catálogo; reason e inside são o concierge explicando.
 * A foto o app tira do catálogo pelo placeId.
 */
export type ConciergeOption = {
    /** a etapa: "Onde ficar", "Almoço de peixe no sábado" */
    group: string;
    placeId: string;
    name: string;
    category: string;
    city: string;
    region: string;
    rating: number;
    visits: number;
    priceFrom?: number;
    description: string;
    /** por que combina com o pedido */
    reason: string;
    /** como é lá dentro */
    inside: string;
    time?: string;
    /** O melhor desconto ativo do lugar (o mesmo id de POST /viajante/descontos/:id/guardar). */
    desconto?: { id: string; titulo: string };
};

export type ConciergeMessage = {
    id: string;
    role: ConciergeRole;
    text: string;
    at: number; // epoch ms
    plan?: ConciergePlan;
    /** Opções para escolher, por etapa. Enquanto há opções, o plano ainda não veio. */
    options?: ConciergeOption[];
    /** Respostas prontas para tocar ("Primeira vez dos dois", "Reservar os dois"). */
    quickReplies?: string[];
    /** Quem respondeu: o motor do BotAí (concierge de verdade) ou o simulado. */
    source?: "motor" | "simulado";
    /** Panorama: o que a pessoa escolheu em cada etapa (etapa → placeId). Escolher não manda mensagem. */
    escolhidas?: Record<string, string>;
    /** Panorama já reservado: as reservas (ids) que saíram dos escolhidos. Depois disso, não muda mais. */
    reservas?: string[];
    /** fala local do sino que pede o tratamento (a resposta não vai para a IA) */
    pedeTratamento?: boolean;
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
    /** como a pessoa escolheu ser tratada ("senhor", "milady"…); "" = sem tratamento */
    treatment?: "senhor" | "senhora" | "milady" | "milorde" | "nome" | "";
    /** nome de exibição da pessoa (para "Às suas ordens, Ana") */
    travellerName?: string;
    /** foco da conversa (tocou "Negócios", "Cultura"… no Início); vazio = sem foco */
    focus?: string;
    /** régua: "litoral" | "serra" | "interior"; vazio = todas */
    region?: string;
    /** régua: gasto máximo por item, em R$; 0 = sem limite */
    budgetMax?: number;
};

export type ConciergeReply = {
    messages: ConciergeMessage[];
};

export interface ConciergeClient {
    /** Nome curto, para a tela de diagnóstico e os registros. */
    readonly name: "simulado" | "botai";
    send(request: ConciergeRequest): Promise<ConciergeReply>;
}
