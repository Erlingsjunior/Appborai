/**
 * Tipos do Boraí. Valem para os dados de verdade (quando o servidor existir)
 * e para os dados da demonstração (demo/). As telas só conhecem estes tipos.
 */

/** Texto nos três idiomas. Conteúdo gerado (bios, comentários, cardápio) usa isto. */
export type Txt = { pt: string; en: string; es: string };

/** trabalho (coworking, sala) e transporte (translado, motorista) existem nas cidades grandes. */
export type Category = "comer" | "beber" | "experiencias" | "passeios" | "bemestar" | "cultura" | "hospedagem" | "trabalho" | "transporte";

/** As atividades dos filtros e dos gostos. Trabalho e transporte ficam de fora: aparecem só pelo foco Negócios e na cidade. */
export const CATEGORIES: Category[] = ["comer", "beber", "experiencias", "passeios", "bemestar", "cultura", "hospedagem"];

/** cidade = cidade grande (São Paulo, Rio, Nova York...). */
export type Region = "litoral" | "serra" | "interior" | "cidade";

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
    /** Quantas avaliações a nota tem (motor). Sem o número, vale `visits`. */
    totalAvaliacoes?: number;
    /** O motor disse "Novo" (menos de 3 avaliações) */
    notaNova?: boolean;
    /** Pontuação Boraí (0 a 100) que vem do motor; na demonstração não existe. */
    pontos?: number;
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
    /** vídeos curtos (motor); na demonstração vêm do catálogo pelo tipo do lugar */
    videos?: VideoCurto[];
    /** cores do desenho que aparece enquanto não há foto */
    colors: [string, string, string];
    reviews: Review[];
    /** horários que o concierge oferece */
    slots: string[];
    /** onde fica a reserva ("Varanda", "Saída do porto"), mostrado no bilhete */
    bookingDetail?: Txt;
    /** veio da vitrine do motor (parceiro de verdade); sem isso, é da demonstração */
    origem?: "motor";
    /** lugar de EXEMPLO do motor (fase de teste): aparece, mas não aceita reserva */
    exemplo?: boolean;
    /** false: o botão de reservar some (o motor responde 409 a um pedido) */
    reservavel?: boolean;
    /** distância de verdade até a pessoa (Perto de mim, vinda do motor), em km */
    pertoKm?: number;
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
    status: "aguardando" | "confirmada" | "feita" | "sugerida" | "recusada" | "faltou";
    /** id do pedido no motor (reserva com parceiro de verdade) */
    pedidoId?: string;
    /** o texto assinado do QR que o motor manda quando o lugar aceita */
    qr?: string;
    /** outro dia ou horário que o lugar sugeriu */
    sugestao?: { dia?: string; horario?: string };
    /** por que o lugar recusou ("nota_baixa" = pela nota do viajante) */
    motivo?: string;
    /** o pedido não chegou ao motor (sem internet): dá para tentar de novo */
    naoEnviado?: boolean;
    /** nota já dada (feitas) */
    stars?: number;
    /** início e fim com data e hora completas ("2026-12-12T19:30:00-03:00"), vindos do motor */
    inicioEm?: string | null;
    fimEm?: string | null;
    duracaoMediaMin?: number | null;
    /** o prestador vai até o cliente: o endereço é o ponto de encontro */
    pontoDeEncontro?: boolean;
    endereco?: Endereco | null;
};

/** Vídeo curto do lugar (3 a 7 s, sem som). `fonte` e `capa`: endereço do motor ou arquivo do app (require). */
export type VideoCurto = {
    id: string;
    fonte: string | number;
    /** foto parada mostrada antes de tocar */
    capa?: string | number;
    duracaoMs?: number;
    /** nome do quarto/casa ("o que oferece"), quando o vídeo é de um deles */
    item?: string;
};

/** Endereço do lugar. A rota só abre com o ponto confirmado no mapa (lat/lng). */
export type Endereco = {
    rua?: string;
    numero?: string;
    bairro?: string;
    cidade?: string;
    regiao?: string;
    lat?: number | null;
    lng?: number | null;
    confirmadoNoMapa?: boolean;
    confirmadoEm?: string | null;
};

export type DemoConversation = {
    id: string;
    title: Txt;
    /** o pedido que o viajante faz (vai para o concierge como se fosse digitado) */
    ask: Txt;
};

/**
 * Desconto que o negócio criou no app Boraí Parceiro.
 * Mesmo formato de `GET /lugares/:id` → `descontos` no motor. Cada viajante usa uma vez só.
 */
export type Desconto = {
    id: string;
    /** texto simples, no idioma em que o negócio escreveu (o motor não traduz) */
    titulo: string;
    alvo: "item" | "loja";
    item?: { nome: string; precoBRL: number };
    tipo: "percentual" | "valor";
    /** 10 = 10% (percentual) ou R$ 10 (valor) */
    valor: number;
    /** AAAA-MM-DD, ou null quando não tem data para acabar */
    validoAte: string | null;
    ativo: boolean;
    /** tipo de venda para a comissão (loja, restaurante, passeio...): quem calcula é o motor */
    tipoVenda: string;
    precoComDescontoBRL: number | null;
};

/**
 * Desconto guardado pelo viajante. Mesmo formato do `cupom` de
 * `POST /viajante/descontos/:id/guardar` e de `GET /viajante/descontos`.
 */
export type Cupom = {
    id: string;
    descontoId: string;
    lugarId: string;
    lugarNome: string;
    desconto: Desconto;
    /** data e hora ISO */
    guardadoEm: string;
    /** AAAA-MM-DD: 7 dias ou a data da loja, o que vier primeiro (calculado pelo motor) */
    validoAte: string;
    usadoEm: string | null;
    situacao: "valido" | "usado" | "vencido";
    /** o texto assinado que vai no QR; só vem enquanto o cupom vale */
    codigo?: string;
    /** 6 letras e números para digitar à mão (sem 0/O e 1/I/L); só vem enquanto vale */
    curto?: string;
    /** veio do motor (parceiro de verdade); sem isso, é da demonstração */
    origem?: "motor";
};
