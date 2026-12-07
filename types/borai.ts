/**
 * Tipos do Boraí. Valem para os dados de verdade (quando o servidor existir)
 * e para os dados da demonstração (demo/). As telas só conhecem estes tipos.
 */

/** Texto nos três idiomas. Conteúdo gerado (bios, comentários, cardápio) usa isto. */
export type Txt = { pt: string; en: string; es: string };

export type Category = "comer" | "beber" | "experiencias" | "passeios" | "bemestar" | "cultura" | "hospedagem";

export const CATEGORIES: Category[] = ["comer", "beber", "experiencias", "passeios", "bemestar", "cultura", "hospedagem"];

export type Region = "litoral" | "serra" | "interior";

export type MenuItem = { name: Txt; price: number };

export type Review = {
    id: string;
    authorId: string;
    stars: number; // 1..5
    /** 4–5 vira celebração (texto público); 1–2 vira conselho (texto só para o dono). */
    kind: "celebracao" | "meio" | "conselho";
    text: Txt;
    monthsAgo: number;
    /** O dono respondeu ao conselho? */
    ownerReplied?: boolean;
};

export type Place = {
    id: string;
    name: string;
    category: Category;
    /** chave em i18n `subtipos.*` (surf, ioga, pousada, bistro...) */
    subtype: string;
    city: string;
    region: Region;
    rating: number; // média das visitas comprovadas
    visits: number; // visitas comprovadas pelo QR Code
    distanceKm: number;
    price: 1 | 2 | 3 | 4;
    /** preço "a partir de", em reais, por pessoa (ou por noite na hospedagem) */
    priceFrom: number;
    opens: string;
    closes: string;
    description: Txt;
    /** o que está livre agora ("Mesa na varanda às 20h") */
    now: Txt;
    menu: MenuItem[];
    tags: Txt[];
    /** chave da foto em demo/fotos (ou URL no servidor real) */
    photoKey?: string;
    /** Galeria do lugar (chaves de foto); a primeira é a capa. */
    gallery?: string[];
    /** cores do desenho que aparece enquanto não há foto */
    colors: [string, string, string];
    reviews: Review[];
    /** horários que o concierge oferece */
    slots: string[];
    /** onde fica a reserva ("Varanda", "Saída do porto"), mostrado no bilhete */
    bookingDetail?: Txt;
};

export type Traveller = {
    id: string;
    name: string;
    handle: string;
    homeCity: string;
    bio: Txt;
    interests: Category[];
    visits: number;
    photos: number;
    advice: number;
    followers: number;
    cities: string[];
    /** duas cores do avatar desenhado (nunca foto de gente de verdade) */
    avatar: [string, string];
};

export type Booking = {
    id: string;
    placeId: string;
    /** "hoje" | "amanha" | data curta "12/12" */
    dayLabelKey: "hoje" | "amanha" | "data";
    dateLabel?: string;
    time: string;
    people: number;
    detail: Txt;
    code: string;
    /** aguardando: o pedido foi ao lugar e ele ainda não respondeu; confirmada: o lugar aceitou (QR Code liberado); feita: QR Code lido na chegada */
    status: "aguardando" | "confirmada" | "feita";
    /** nota já dada (feitas) */
    stars?: number;
};

export type DemoConversation = {
    id: string;
    title: Txt;
    /** o pedido que o viajante faz (vai para o concierge como se fosse digitado) */
    ask: Txt;
};
