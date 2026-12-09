/**
 * 🔁 Do formato do motor para o formato do app (e de volta). Arquivo puro, sem React Native,
 * para os testes rodarem no Node sem internet.
 *
 * Rotas do motor (BotAí, src/routes/viajante.js):
 *   GET  /lugares, GET /lugares/:id                      vitrine pública dos parceiros
 *   POST /viajante/pedidos, GET /viajante/pedidos        pedido de reserva, estado e QR assinado
 *   POST /viajante/avaliacoes, GET /viajante/comentarios só depois do QR lido
 *   POST /viajante/descontos/:id/guardar, GET /viajante/descontos
 */
import type { Booking, Category, Cupom, Desconto, Endereco, Place, Region, Txt } from "@/types/borai";
import { limiteDeVideos, videosDoMotor } from "@/services/videos";

/* ───────────── O que o motor manda ───────────── */

export type LugarMotor = {
    id: string;
    nome: string;
    tipo?: string;
    subtipo?: string;
    cidade?: string;
    regiao?: string;
    precoAPartirDeBRL?: number | null;
    foto?: string | null;
    media?: number | null;
    total?: number;
    visitas?: number;
    verificado?: boolean;
    tempoRespostaMin?: number | null;
    temDesconto?: boolean;
    /** Pontuação Boraí do parceiro (0 a 100), calculada no motor. */
    pontos?: number;
    /** Nota em estrelas, pronta no motor: média com uma casa, null com menos de 3 avaliações. */
    estrelas?: EstrelasMotor;
    /** 0,25 a 1: nota baixa desce na lista (a ordem já vem do motor). */
    visibilidade?: number;
    /** lugar de exemplo (fase de teste): id "demo-<id do catálogo>" */
    demo?: boolean;
    /** false: não aceita pedido (POST /viajante/pedidos responde 409) */
    reservavel?: boolean;
    /** categoria do app (comer, beber, hospedagem…), mandada nos lugares de exemplo */
    categoria?: string;
    /** frase curta do momento ("Mesa livre às 19h30"), já no idioma pedido */
    agora?: string | null;
    /** POST /lugares/perto: distância até a pessoa, em km (1 casa) */
    distanciaKm?: number;
};

export type EstrelasMotor = { media?: number | null; total?: number; novo?: boolean; baixa?: boolean };

export type PaginaMotor = LugarMotor & {
    descricao?: string;
    fotos?: { url: string; ordem?: number }[];
    /** vídeos curtos (id, url, capa, duracaoMs, item); [] quando não tem */
    videos?: unknown;
    horarios?: { dias?: string; abre?: string; fecha?: string }[];
    /** lugares de exemplo mandam um horário só */
    horario?: { abre?: string; fecha?: string };
    tags?: string[];
    slots?: string[];
    acessibilidade?: boolean;
    pet?: boolean;
    estacionamento?: boolean;
    anfitriao?: { nome?: string; desde?: string; texto?: string } | null;
    inclui?: string[];
    idiomas?: string[];
    localAproximado?: { bairro?: string; cidade?: string; regiao?: string };
    descontos?: Desconto[];
    pontuacao?: { pontos?: number; maximo?: number };
    avaliacoes?: { media?: number | null; total?: number; comentarios?: { nome?: string; nota: number; texto?: string; em?: string }[] };
};

export type EstadoPedido = "aguardando" | "aceito" | "recusado" | "sugerido" | "chegou" | "cancelado" | "faltou";

export type PedidoMotor = {
    id: string;
    lugarId: string;
    lugarNome?: string;
    criadoEm?: string;
    tipo?: string;
    viajante?: { nome?: string; pessoas?: number };
    item?: string;
    dia?: string;
    horario?: string;
    obs?: string;
    estado: EstadoPedido;
    sugestao?: { dia?: string; horario?: string };
    /** "nota_baixa" quando o lugar recusou pela nota do viajante */
    motivo?: string;
    qr?: { codigo: string; curto?: string };
    avaliado?: boolean;
    naoLidas?: number;
    inicioEm?: string | null;
    fimEm?: string | null;
    duracaoMediaMin?: number | null;
    pontoDeEncontro?: boolean;
    endereco?: Endereco | null;
};

export type ComentarioMotor = { id: string; pedidoId: string; lugarId: string; nota: number; texto: string; em: string; publico: boolean; conselhoAoDono: boolean };

/* ───────────── Lugar ───────────── */

/** Mesmas chaves de `subtipos.*` do app (e do app Boraí Parceiro). */
const CATEGORIA_DO_SUBTIPO: Record<string, Category> = {
    caicara: "comer", bistro: "comer", caipira: "comer", pizzaria: "comer", cafe: "comer", restauranteNegocios: "comer",
    churrascaria: "comer", japones: "comer", italiano: "comer", padaria: "comer", hamburgueria: "comer",
    pub: "beber", barJazz: "beber", rooftop: "beber",
    passeio: "passeios", parque: "passeios", feira: "cultura",
    barDrinques: "beber", cervejaria: "beber", barPraia: "beber", vinhos: "beber", balada: "beber", barDj: "beber",
    surf: "experiencias", ioga: "experiencias", escalada: "experiencias", sup: "experiencias", culinaria: "experiencias",
    barco: "passeios", cachoeira: "passeios", trilha: "passeios", rafting: "passeios",
    spa: "bemestar", massagem: "bemestar", termas: "bemestar", barbearia: "bemestar",
    ceramica: "cultura", museu: "cultura", centroHistorico: "cultura",
    pousada: "hospedagem", hotel: "hospedagem", casa: "hospedagem",
    coworking: "trabalho", salaReuniao: "trabalho",
    translado: "transporte", motorista: "transporte", van: "transporte", aluguelCarro: "transporte", travessia: "transporte", transfer: "transporte", buggy: "transporte",
};

/**
 * Subtipos de transporte do motor (SUBTIPOS_TRANSPORTE em concierge-vocabulario.js) → a chave do app.
 * O motor é a fonte; o app aceita os dois jeitos e mostra o mesmo nome.
 */
const SUBTIPO_DO_MOTOR: Record<string, string> = {
    "traslado-aeroporto": "translado",
    "transfer-intermunicipal": "transfer",
    "motorista-particular": "motorista",
    "van-turismo": "van",
    "aluguel-carro": "aluguelCarro",
    "barco-lancha": "travessia",
};
export const subtipoDoApp = (s?: string | null): string => {
    const v = (s ?? "").trim();
    return SUBTIPO_DO_MOTOR[v] ?? v;
};

const CATEGORIAS: Category[] = ["comer", "beber", "experiencias", "passeios", "bemestar", "cultura", "hospedagem", "trabalho", "transporte"];

export function categoriaDe(tipo?: string, subtipo?: string, categoria?: string): Category {
    if (categoria && CATEGORIAS.includes(categoria as Category)) return categoria as Category;
    const sub = subtipoDoApp(subtipo);
    if (sub && CATEGORIA_DO_SUBTIPO[sub]) return CATEGORIA_DO_SUBTIPO[sub];
    if (tipo === "anfitriao") return "hospedagem";
    if (tipo === "prestador") return "experiencias";
    return "cultura";
}

const REGIOES: Region[] = ["litoral", "serra", "interior", "cidade"];
export const regiaoDe = (r?: string): Region => (REGIOES.includes(r as Region) ? (r as Region) : "cidade");

/** Cores do desenho que aparece no lugar da foto (o parceiro ainda sem foto). */
const CORES: Record<Category, [string, string, string]> = {
    comer: ["#F7E3C8", "#E59A4B", "#A85A1C"],
    beber: ["#F3DDE0", "#C9707C", "#7E3442"],
    experiencias: ["#D8EEF3", "#3D9BB5", "#0A6E8C"],
    passeios: ["#DCEFE1", "#5FA873", "#2F6B40"],
    bemestar: ["#EAE3F3", "#9A84C4", "#5B4787"],
    cultura: ["#F2E8D5", "#C29A5B", "#7A5A26"],
    hospedagem: ["#DCE9F5", "#5D8FC4", "#2C5A8C"],
    trabalho: ["#E4E8EC", "#7D8C99", "#46525D"],
    transporte: ["#E4E8EC", "#6C8798", "#34505F"],
};

const txt = (s?: string | null): Txt => {
    const v = (s ?? "").trim();
    return { pt: v, en: v, es: v };
};

const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);

const nivelDoPreco = (preco: number): Place["price"] => (preco <= 0 ? 2 : preco < 80 ? 1 : preco < 200 ? 2 : preco < 500 ? 3 : 4);

/** Endereço de foto que o app consegue abrir. */
export const fotoValida = (url?: string | null) => (typeof url === "string" && /^(https:\/\/|data:image\/)/.test(url) ? url : undefined);

/** O que aparece no lugar do "livre agora" enquanto o parceiro não publica vagas. */
function agoraDoParceiro(min?: number | null): Txt {
    if (typeof min === "number" && min >= 0 && min <= 120) {
        const m = Math.max(1, Math.round(min));
        return { pt: `Responde em cerca de ${m} min`, en: `Replies in about ${m} min`, es: `Responde en unos ${m} min` };
    }
    return { pt: "Peça pelo concierge: o dono responde aqui", en: "Ask the concierge: the owner replies here", es: "Pide al conserje: el dueño responde aquí" };
}

/** Lugar da vitrine do motor → Place do app (a página completa, se já veio, completa o resto). */
export function lugarDoMotor(l: LugarMotor, p?: PaginaMotor | null): Place {
    const category = categoriaDe(p?.tipo ?? l.tipo, p?.subtipo ?? l.subtipo, p?.categoria ?? l.categoria);
    const agoraTexto = (p?.agora ?? l.agora ?? "").trim();
    const exemplo = !!(p?.demo ?? l.demo);
    const priceFrom = num(p?.precoAPartirDeBRL ?? l.precoAPartirDeBRL);
    const fotos = [...(p?.fotos ?? [])].sort((a, b) => num(a.ordem) - num(b.ordem)).map((f) => fotoValida(f.url)).filter((u): u is string => !!u);
    const capa = fotoValida(l.foto) ?? fotos[0];
    const h = p?.horarios?.[0] ?? p?.horario;
    const videos = videosDoMotor(p?.videos, limiteDeVideos(p?.tipo ?? l.tipo, category));
    return {
        id: l.id,
        name: (p?.nome ?? l.nome ?? "").trim(),
        category,
        subtype: subtipoDoApp(p?.subtipo ?? l.subtipo),
        city: (p?.localAproximado?.cidade || l.cidade || "").trim(),
        region: regiaoDe(p?.localAproximado?.regiao || l.regiao),
        rating: num((p?.estrelas ?? l.estrelas)?.media ?? p?.avaliacoes?.media ?? l.media),
        visits: num(p?.visitas ?? l.visitas),
        distanceKm: 0,
        price: nivelDoPreco(priceFrom),
        priceFrom,
        opens: h?.abre ?? "",
        closes: h?.fecha ?? "",
        description: txt(p?.descricao),
        now: agoraTexto ? txt(agoraTexto) : agoraDoParceiro(p?.tempoRespostaMin ?? l.tempoRespostaMin),
        menu: [],
        tags: (p?.tags ?? []).filter((s) => typeof s === "string" && s.trim()).map((s) => txt(s)),
        ...(capa ? { photoKey: capa } : {}),
        ...(fotos.length ? { gallery: fotos } : {}),
        ...(videos.length ? { videos } : {}),
        colors: CORES[category],
        reviews: [],
        slots: (p?.slots ?? []).filter((s) => /^\d{2}:\d{2}$/.test(s)),
        origem: "motor",
        ...(typeof l.distanciaKm === "number" && Number.isFinite(l.distanciaKm) ? { pertoKm: l.distanciaKm } : {}),
        ...(exemplo ? { exemplo: true } : {}),
        ...((p?.reservavel ?? l.reservavel) === false || exemplo ? { reservavel: false } : {}),
        totalAvaliacoes: num((p?.estrelas ?? l.estrelas)?.total ?? p?.avaliacoes?.total ?? l.total),
        ...((p?.estrelas ?? l.estrelas)?.novo ? { notaNova: true } : {}),
        ...(typeof (p?.pontuacao?.pontos ?? l.pontos) === "number" ? { pontos: Math.max(0, Math.min(100, Math.round((p?.pontuacao?.pontos ?? l.pontos)!))) } : {}),
    };
}

/** Página completa → o que a tela do lugar mostra (mesmo formato da demonstração). */
export function paginaDoMotor(p: PaginaMotor, agora: Date) {
    const meses = (em?: string) => {
        const d = em ? new Date(em) : null;
        if (!d || isNaN(d.getTime())) return 0;
        return Math.max(0, (agora.getFullYear() - d.getFullYear()) * 12 + agora.getMonth() - d.getMonth());
    };
    const idiomas = (p.idiomas ?? []).filter((i): i is "pt" | "en" | "es" => i === "pt" || i === "en" || i === "es");
    return {
        anfitriao: p.anfitriao?.nome ? { nome: p.anfitriao.nome, ...(p.anfitriao.desde ? { desde: p.anfitriao.desde } : {}), texto: txt(p.anfitriao.texto) } : undefined,
        inclui: (p.inclui ?? []).filter(Boolean).map((s) => txt(s)),
        idiomas: idiomas.length ? idiomas : (["pt"] as ("pt" | "en" | "es")[]),
        localAproximado: {
            ...(p.localAproximado?.bairro ? { bairro: p.localAproximado.bairro } : {}),
            cidade: p.localAproximado?.cidade ?? p.cidade ?? "",
            regiao: p.localAproximado?.regiao ?? p.regiao ?? "",
        },
        verificado: !!p.verificado,
        tempoRespostaMin: typeof p.tempoRespostaMin === "number" ? p.tempoRespostaMin : null,
        acessibilidade: p.acessibilidade ? { pt: "Acesso para cadeira de rodas", en: "Wheelchair access", es: "Acceso para silla de ruedas" } : null,
        comentarios: (p.avaliacoes?.comentarios ?? [])
            .filter((c) => c.nota >= 4)
            .map((c, i) => ({ id: `${p.id}-c${i}`, nome: c.nome || "Viajante", nota: c.nota, texto: txt(c.texto), monthsAgo: meses(c.em) })),
    };
}

/* ───────────── Pedido de reserva ───────────── */

/** Tipo da venda que o motor aceita (a comissão segue esse tipo). */
const TIPO_VENDA: Record<Category, string> = {
    comer: "restaurante",
    beber: "restaurante",
    hospedagem: "hospedagem",
    passeios: "passeio",
    experiencias: "passeio",
    bemestar: "servico",
    cultura: "loja",
    trabalho: "servico",
    transporte: "servico",
};
export const tipoDeVenda = (c: Category) => TIPO_VENDA[c] ?? "servico";

const dois = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

/** "hoje", "amanhã" ou "12/12" → AAAA-MM-DD (uma data que já passou neste ano vai para o ano que vem). */
export function diaDoPedido(b: Pick<Booking, "dayLabelKey" | "dateLabel">, agora: Date): string {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (b.dayLabelKey === "amanha") d.setDate(d.getDate() + 1);
    if (b.dayLabelKey === "data") {
        const m = /^(\d{1,2})\/(\d{1,2})/.exec(b.dateLabel ?? "");
        if (!m) return iso(d);
        const alvo = new Date(d.getFullYear(), Number(m[2]) - 1, Number(m[1]));
        if (alvo < d) alvo.setFullYear(alvo.getFullYear() + 1);
        return iso(alvo);
    }
    return iso(d);
}

/** AAAA-MM-DD → como a reserva mostra o dia ("hoje", "amanhã" ou "12/12"). */
export function rotuloDoDia(dia: string | undefined, agora: Date): Pick<Booking, "dayLabelKey" | "dateLabel"> {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia ?? "");
    if (!m) return { dayLabelKey: "hoje" };
    const hoje = iso(agora);
    const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
    if (dia === hoje) return { dayLabelKey: "hoje" };
    if (dia === iso(amanha)) return { dayLabelKey: "amanha" };
    return { dayLabelKey: "data", dateLabel: `${m[3]}/${m[2]}` };
}

export function statusDoEstado(estado: EstadoPedido): Booking["status"] {
    if (estado === "aceito") return "confirmada";
    if (estado === "chegou") return "feita";
    if (estado === "sugerido") return "sugerida";
    if (estado === "faltou") return "faltou";
    if (estado === "recusado" || estado === "cancelado") return "recusada";
    return "aguardando";
}

/** Corpo do POST /viajante/pedidos. */
export function corpoDoPedido(b: Pick<Booking, "dayLabelKey" | "dateLabel" | "time" | "people" | "detail">, place: Pick<Place, "id" | "category" | "priceFrom">, agora: Date) {
    return {
        lugarId: place.id,
        tipo: tipoDeVenda(place.category),
        pessoas: b.people,
        item: b.detail.pt,
        dia: diaDoPedido(b, agora),
        ...(/^\d{2}:\d{2}$/.test(b.time) ? { horario: b.time } : {}),
        ...(place.priceFrom > 0 ? { valorBRL: place.priceFrom } : {}),
    };
}

/** Pedido do motor → reserva do app. `base` é a reserva que já existia no aparelho (mantém id e detalhe). */
export function reservaDoPedido(p: PedidoMotor, agora: Date, base?: Booking): Booking {
    const dia = rotuloDoDia(p.dia, agora);
    return {
        ...(base ?? {}),
        id: base?.id ?? p.id,
        placeId: p.lugarId,
        ...dia,
        ...(dia.dayLabelKey !== "data" ? { dateLabel: undefined } : {}),
        time: p.horario || base?.time || "",
        people: Math.max(1, num(p.viajante?.pessoas) || base?.people || 1),
        detail: base?.detail ?? txt(p.item || p.lugarNome || "Reserva"),
        code: p.qr?.curto || base?.code || "",
        status: statusDoEstado(p.estado),
        pedidoId: p.id,
        ...(p.qr?.codigo ? { qr: p.qr.codigo } : { qr: undefined }),
        ...(p.estado === "sugerido" && p.sugestao ? { sugestao: { ...p.sugestao } } : { sugestao: undefined }),
        motivo: p.estado === "recusado" && p.motivo ? p.motivo : undefined,
        inicioEm: p.inicioEm ?? null,
        fimEm: p.fimEm ?? null,
        duracaoMediaMin: Number.isFinite(Number(p.duracaoMediaMin)) && p.duracaoMediaMin ? Number(p.duracaoMediaMin) : null,
        pontoDeEncontro: p.pontoDeEncontro === true,
        endereco: p.endereco ? enderecoDoMotor(p.endereco) : (base?.endereco ?? null),
    };
}

/** Endereço do motor: só números de verdade viram coordenada; o ponto vale só se o parceiro confirmou no mapa. */
export function enderecoDoMotor(e: Endereco): Endereco {
    const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && isFinite(Number(v)) ? Number(v) : null);
    const lat = n(e.lat);
    const lng = n(e.lng);
    const ok = lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    const txt = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
    return { rua: txt(e.rua), numero: txt(e.numero), bairro: txt(e.bairro), cidade: txt(e.cidade), regiao: txt(e.regiao), lat: ok ? lat : null, lng: ok ? lng : null, confirmadoNoMapa: ok && e.confirmadoNoMapa === true, confirmadoEm: txt(e.confirmadoEm) ?? null };
}

/** Junta o que o motor diz com as reservas do aparelho: atualiza as que ele conhece e traz as que faltam. */
export function juntarPedidos(locais: Booking[], pedidos: PedidoMotor[], agora: Date): Booking[] {
    const porPedido = new Map(pedidos.map((p) => [p.id, p]));
    const atualizadas = locais.map((b) => (b.pedidoId && porPedido.has(b.pedidoId) ? reservaDoPedido(porPedido.get(b.pedidoId)!, agora, b) : b));
    const conhecidas = new Set(locais.map((b) => b.pedidoId).filter(Boolean));
    const novas = pedidos.filter((p) => !conhecidas.has(p.id)).map((p) => reservaDoPedido(p, agora));
    return [...atualizadas, ...novas];
}

/* ───────────── Descontos ───────────── */

/** Cupom que veio do motor: marcado para a carteira saber de onde ele é. */
export const cupomDoMotor = (c: Cupom): Cupom => ({ ...c, origem: "motor" });

/** Os cupons do motor substituem os do motor que o aparelho tinha; os da demonstração ficam. */
export function juntarCupons(locais: Cupom[], doMotor: Cupom[]): Cupom[] {
    const novos = doMotor.map(cupomDoMotor);
    const ids = new Set(novos.map((c) => c.descontoId));
    return [...novos, ...locais.filter((c) => c.origem !== "motor" && !ids.has(c.descontoId))];
}
