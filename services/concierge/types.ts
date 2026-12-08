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
    /** do item anterior até este, no mesmo dia ("cerca de 12 min a pé") */
    trajeto?: Trajeto;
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
    /** tipo do lugar, na chave do app ("translado", "van"…); o nome vem de subtipos.* */
    subtype?: string;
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
    /** false = não é parceiro Boraí (dica do concierge): sem preço, sem horário, sem "Reservar" e sem QR. */
    parceiro?: boolean;
    reservavel?: boolean;
    /** de onde veio a dica de quem não é parceiro ("OpenStreetMap": citar os colaboradores) */
    fonte?: string;
    bairro?: string;
    respondeNaHora?: boolean;
    /** distância até o compromisso (Negócios); estimado = o app escreve "cerca de" */
    trajeto?: Trajeto;
    /** Perto de mim: distância até a pessoa, em km (a posição nunca volta) */
    distanciaKm?: number;
};

export type Trajeto = { de: string; minutos: number; meio: "a pé" | "carro"; km?: number; estimado?: boolean };

/** O cartão "Antes de ir": só para cidade fora do Brasil. */
export type GuiaDaCidade = { cidade: string; pais: string; moeda: string; fuso: string; idioma: string; gorjeta: string; tomada: string; documentos: string; verificadoEm?: string };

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
    /** Antes de ir: moeda, fuso, idioma, gorjeta, tomada e documentos (cidade fora do Brasil) */
    guia?: GuiaDaCidade;
    /** nenhum parceiro na cidade: o texto fala só da cidade */
    semParceiros?: boolean;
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
    /** régua: "cidade" | "litoral" | "serra" | "interior"; vazio = todas */
    region?: string;
    /** com region "cidade": a cidade grande, como a pessoa escreveu ("NYC", "Sampa") */
    /** base da busca: uma cidade, ou um país inteiro (soPais, com cidade vazia) */
    destino?: { cidade: string; pais?: string; codigoPais?: string; soPais?: boolean };
    /** foco Negócios: o compromisso (dia AAAA-MM-DD, hora HH:MM) e se a noite está livre */
    negocios?: { compromisso?: { local?: string; dia: string; hora: string }; noiteLivre?: boolean };
    /** régua: gasto máximo por item, em R$; 0 = sem limite */
    budgetMax?: number;
    /** Perto de mim: posição aproximada (3 casas) só neste pedido; nunca vai para o histórico salvo */
    perto?: { lat: number; lng: number; raioKm?: number };
    /** sem GPS: a cidade onde a pessoa mora vira a base */
    casa?: string;
};

export type ConciergeReply = {
    messages: ConciergeMessage[];
};

export interface ConciergeClient {
    /** Nome curto, para a tela de diagnóstico e os registros. */
    readonly name: "simulado" | "botai";
    send(request: ConciergeRequest): Promise<ConciergeReply>;
}
