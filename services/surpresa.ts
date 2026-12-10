/**
 * ✦ Saída surpresa: um roteiro pronto para agora, com 2 ou 3 paradas que se encaixam.
 *
 * Quem escolhe as paradas, de verdade, é o motor (POST /surpresa). Este arquivo tem:
 *  - o formato que o app usa (parceiro ou cultura pública em cada parada);
 *  - a leitura da resposta do motor;
 *  - um montador local, só com os lugares do catálogo, para a demonstração e para quando o motor não responde.
 * Funções puras: nada de rede, nada de tela.
 *
 * Regras do Erling: a primeira surpresa vem sem perguntas; nada que precise de preparo ou de equipamento
 * próprio (equipamento só quando o parceiro fornece); de preferência lugares onde é natural chegar sem
 * companhia, mas o app nunca fala em estar sozinho; só parceiros e cultura pública, só no Brasil; nada é
 * reservado sozinho.
 */
import type { Place, Txt } from "@/types/borai";
import { CENTRO_DA_CIDADE, enderecoDeDemonstracao } from "@/services/enderecoDemo";

export type FaixaGasto = "baixa" | "media" | "alta";

/** O que os chips mudam. Sem nada marcado, a surpresa é a "de agora". */
export type Ajustes = {
    orcamento?: "mais" | "menos";
    distancia?: "perto" | "longe";
    clima?: "calmo" | "agito";
    companhia?: "acompanhado";
    /** "Outra ideia": muda a sorte sem mudar o resto */
    sorte?: number;
};

export type Chip = "gastarMais" | "maisBarato" | "maisLonge" | "maisPerto" | "maisCalmo" | "maisAgito" | "comAlguem" | "outraIdeia";
export const CHIPS: Chip[] = ["gastarMais", "maisBarato", "maisLonge", "maisPerto", "maisCalmo", "maisAgito", "comAlguem", "outraIdeia"];

/** Um toque num chip: liga o ajuste (e desliga o oposto). Tocar de novo no mesmo desliga. */
export function aplicarChip(a: Ajustes, chip: Chip): Ajustes {
    const n = { ...a };
    const alterna = <K extends keyof Ajustes>(k: K, v: Ajustes[K]) => {
        n[k] = n[k] === v ? undefined : v;
    };
    if (chip === "gastarMais") alterna("orcamento", "mais");
    if (chip === "maisBarato") alterna("orcamento", "menos");
    if (chip === "maisLonge") alterna("distancia", "longe");
    if (chip === "maisPerto") alterna("distancia", "perto");
    if (chip === "maisCalmo") alterna("clima", "calmo");
    if (chip === "maisAgito") alterna("clima", "agito");
    if (chip === "comAlguem") alterna("companhia", "acompanhado");
    if (chip === "outraIdeia") n.sorte = (n.sorte ?? 0) + 1;
    return n;
}

export function chipLigado(a: Ajustes, chip: Chip): boolean {
    return (
        (chip === "gastarMais" && a.orcamento === "mais") ||
        (chip === "maisBarato" && a.orcamento === "menos") ||
        (chip === "maisLonge" && a.distancia === "longe") ||
        (chip === "maisPerto" && a.distancia === "perto") ||
        (chip === "maisCalmo" && a.clima === "calmo") ||
        (chip === "maisAgito" && a.clima === "agito") ||
        (chip === "comAlguem" && a.companhia === "acompanhado")
    );
}

export type SeloParada = "novidade" | "favorito" | "musica" | "semPressa" | "cultura" | "material" | null;

export type ParadaSurpresa = {
    tipo: "parceiro" | "cultura";
    /** id do parceiro (abre a página) ou "cultura:..." */
    lugarId: string;
    nome: string;
    /** chave de foto do catálogo (parceiro) ou URL (cultura / motor) */
    foto?: string;
    subtipo?: string;
    /** "HH:MM" */
    hora: string;
    duracaoMin: number;
    /** da parada anterior (ou da pessoa, na primeira) */
    distanciaM?: number;
    /** por pessoa, em reais; cultura pública: o texto do preço */
    preco?: number;
    gratuito?: boolean | null;
    precoTexto?: string;
    porQue?: Txt | string;
    selo: SeloParada;
    /** cultura pública: link oficial e "confira o horário antes de sair" */
    link?: string;
    conferirAntes?: boolean;
    horarioTexto?: string;
    lat?: number;
    lng?: number;
    /** parceiro que aceita reserva pelo app */
    reservavel: boolean;
};

export type Surpresa = {
    id: string;
    /** "amanha": já é tarde e nada mais se encaixa hoje, então a saída fica para amanhã */
    quando: "hoje" | "amanha";
    titulo: Txt | string;
    convite: Txt | string;
    cidade: string;
    /** soma do preço médio por pessoa */
    gastoEstimado: number;
    /** maior distância entre paradas (metros) */
    raioM: number;
    paradas: ParadaSurpresa[];
    ajustes: Ajustes;
    /** veio do motor ou foi montada no aparelho */
    origem: "motor" | "local";
};

export type ContextoSurpresa = {
    agora: Date;
    /** cidade de referência (Perto de mim, a cidade escolhida, ou a dos favoritos) */
    cidade?: string;
    favoritos: string[];
    reservados: string[];
    faixa: FaixaGasto;
    ajustes: Ajustes;
    /** lugares que a pessoa trocou ou já viu nesta sessão */
    excluir?: string[];
};

/** A faixa de gasto vem dos preços das reservas. Só a faixa vai para o motor, nunca o valor nem a lista. */
export function faixaDeGasto(precos: number[]): FaixaGasto {
    const v = precos.filter((p) => Number.isFinite(p) && p > 0);
    if (!v.length) return "baixa"; // sem histórico: valor acessível
    const media = v.reduce((a, b) => a + b, 0) / v.length;
    return media < 80 ? "baixa" : media <= 180 ? "media" : "alta";
}

/* ───────────── o que entra numa surpresa ───────────── */

/** Tipos que pedem preparo, esforço ou equipamento próprio: nunca entram. */
const FORA = new Set(["escalada", "rafting", "trilha", "cachoeira", "surf", "sup"]);
/** Não é uma "saída": hospedagem, transporte, trabalho, serviços. */
const NAO_E_SAIDA = new Set(["hospedagem", "transporte", "trabalho"]);
const SERVICO = new Set(["barbearia", "restauranteNegocios"]);

/** Lugares onde chegar sem companhia é natural: passeio em grupo, balcão, aula, café com livros. */
const BOM_PARA_CHEGAR = new Set(["barco", "passeio", "centroHistorico", "museu", "feira", "parque", "ceramica", "culinaria", "ioga", "cafe", "barPraia", "barJazz", "pub", "cervejaria", "caicara", "padaria", "termas"]);
const A_DOIS = new Set(["bistro", "vinhos", "rooftop", "italiano", "japones", "spa", "massagem", "barDrinques", "pizzaria"]);
const CALMO = new Set(["cafe", "museu", "ceramica", "vinhos", "spa", "termas", "massagem", "ioga", "parque", "centroHistorico", "passeio", "bistro", "padaria"]);
const AGITO = new Set(["balada", "barDj", "pub", "cervejaria", "barJazz", "rooftop", "barPraia", "barDrinques"]);
const MUSICA = new Set(["barJazz", "barPraia", "barDj", "balada", "pub"]);

type Etapa = "atividade" | "comer" | "beber";
/** "abertura": o começo do fim de tarde, uma atividade ou um bar para ver o dia acabar */
type Passo = Etapa | "abertura";
const serve = (p: Place, passo: Passo) => {
    const e = etapaDe(p);
    if (passo === "abertura") return e === "atividade" || (e === "beber" && p.category === "beber");
    return e === passo;
};

function etapaDe(p: Place): Etapa | null {
    if (FORA.has(p.subtype) || NAO_E_SAIDA.has(p.category) || SERVICO.has(p.subtype)) return null;
    if (p.category === "comer") return p.subtype === "cafe" || p.subtype === "padaria" ? "beber" : "comer";
    if (p.category === "beber") return "beber";
    return "atividade"; // experiências, passeios, bem-estar e cultura
}

/** Quanto tempo cada tipo costuma levar (quando o parceiro ainda não disse). */
function duracaoDe(p: Place): number {
    const d = (p as Place & { duracaoMediaMin?: number }).duracaoMediaMin;
    if (d && d > 0) return d;
    if (p.category === "comer") return 75;
    if (p.category === "beber") return 90;
    if (p.subtype === "barco") return 90;
    if (p.subtype === "ceramica" || p.subtype === "culinaria") return 60;
    if (p.category === "bemestar") return 60;
    return 75;
}

/** preço máximo de cada parada, por pessoa */
const LIMITE: Record<FaixaGasto, number> = { baixa: 60, media: 150, alta: 1000 };
const ORDEM: FaixaGasto[] = ["baixa", "media", "alta"];

function limiteDePreco(faixa: FaixaGasto, a: Ajustes): number {
    const i = ORDEM.indexOf(faixa) + (a.orcamento === "mais" ? 1 : a.orcamento === "menos" ? -1 : 0);
    if (i < 0) return 50;
    return LIMITE[ORDEM[Math.min(i, ORDEM.length - 1)]];
}

const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const minDe = (s: string) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(s ?? "");
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};

/** O lugar está aberto de `ini` até `ini + dur`? (abre e fecha no mesmo dia; "fecha" depois da meia-noite conta como fim do dia) */
function abertoNoIntervalo(p: Place, ini: number, dur: number): boolean {
    const a = minDe(p.opens);
    let f = minDe(p.closes);
    if (!Number.isFinite(a) || !Number.isFinite(f)) return true;
    if (f <= a) f += 24 * 60;
    return ini >= a && ini + dur <= f + 1;
}

/** Hora de começar: o primeiro horário do lugar depois de `desde`, ou `desde` mesmo (lugares sem horário marcado). */
function horaDeComeco(p: Place, desde: number, dur: number): number | null {
    const slots = (p.slots ?? []).map(minDe).filter(Number.isFinite).sort((x, y) => x - y);
    if (slots.length) {
        const s = slots.find((x) => x >= desde && x - desde <= 120);
        if (s !== undefined && abertoNoIntervalo(p, s, dur)) return s;
        // horário marcado, mas o lugar recebe a qualquer hora em que está aberto (comer e beber)
        if (p.category !== "comer" && p.category !== "beber") return null;
    }
    return abertoNoIntervalo(p, desde, dur) ? desde : null;
}

function sorteio(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return ((h >>> 0) % 1000) / 1000;
}

function distanciaM(a?: { lat: number; lng: number } | null, b?: { lat: number; lng: number } | null): number | undefined {
    if (!a || !b) return undefined;
    const R = 6371000;
    const r = (x: number) => (x * Math.PI) / 180;
    const dLat = r(b.lat - a.lat);
    const dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function pontoDe(p: Place): { lat: number; lng: number } | null {
    const e = (p as Place & { endereco?: { lat?: number | null; lng?: number | null } }).endereco;
    if (e?.lat != null && e?.lng != null) return { lat: e.lat, lng: e.lng };
    const d = enderecoDeDemonstracao(p.id, p.city);
    return d?.lat != null && d?.lng != null ? { lat: d.lat, lng: d.lng } : null;
}

/** Nota de um lugar para uma etapa: quanto maior, melhor. -Infinity: não serve. */
function nota(p: Place, ctx: ContextoSurpresa, etapa: Etapa, sorte: string): number {
    const a = ctx.ajustes;
    if (p.exemplo || p.reservavel === false) return -Infinity;
    if (p.priceFrom > limiteDePreco(ctx.faixa, a)) return -Infinity;
    if (a.clima === "calmo" && AGITO.has(p.subtype) && !CALMO.has(p.subtype)) return -Infinity;
    let n = p.rating;
    if (ctx.favoritos.includes(p.id)) n += etapa === "comer" ? 2.2 : 1.2;
    if (etapa === "atividade" && !ctx.reservados.includes(p.id)) n += 1.5; // a novidade da noite
    if (a.companhia === "acompanhado") n += A_DOIS.has(p.subtype) ? 1.4 : 0;
    else n += BOM_PARA_CHEGAR.has(p.subtype) ? 1.4 : 0;
    if (a.clima === "calmo") n += CALMO.has(p.subtype) ? 1.6 : 0;
    if (a.clima === "agito") n += AGITO.has(p.subtype) ? 1.8 : -0.8;
    if (a.orcamento === "mais") n += p.priceFrom / 150;
    if (a.orcamento === "menos") n -= p.priceFrom / 120;
    if (a.distancia === "perto") n -= (p.distanceKm ?? 0) / 20;
    n += sorteio(`${sorte}|${p.id}`) * 1.6;
    return n;
}

const T = (pt: string, en: string, es: string): Txt => ({ pt, en, es });

function daCidadeDe(lugares: Place[], paradas: ParadaSurpresa[]): string | undefined {
    const conta = new Map<string, number>();
    for (const p of paradas) {
        const c = lugares.find((l) => l.id === p.lugarId)?.city;
        if (c) conta.set(c, (conta.get(c) ?? 0) + 1);
    }
    return [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

const centro = (cidade: string) => {
    const c = CENTRO_DA_CIDADE[cidade.split(",")[0].trim()];
    return c ? { lat: c[0], lng: c[1] } : null;
};

/** Até onde a surpresa vai, a partir da cidade de referência (km). "Mais perto": só a cidade. */
const RAIO_KM = { perto: 0, normal: 45 };
/** "Mais longe": outra cidade a pelo menos esta distância (vira um passeio de fim de semana). */
const LONGE_KM = 80;

/**
 * Onde procurar, em ordem: cada item é a cidade que dá nome ao roteiro e as cidades que entram junto
 * (as vizinhas, quando a cidade sozinha tem poucos parceiros).
 */
function lugaresPossiveis(lugares: Place[], ctx: ContextoSurpresa): { cidade: string; cidades: Set<string> }[] {
    const cidades = [...new Set(lugares.filter((p) => etapaDe(p)).map((p) => p.city))];
    if (!cidades.length) return [];
    const doHistorico = [...ctx.favoritos, ...ctx.reservados].map((id) => lugares.find((p) => p.id === id)?.city).find((c) => c && cidades.includes(c));
    const contagem = (c: string) => lugares.filter((p) => p.city === c && etapaDe(p)).length;
    const ref = (ctx.cidade && cidades.includes(ctx.cidade) ? ctx.cidade : null) ?? (ctx.cidade && centro(ctx.cidade) ? ctx.cidade : null) ?? doHistorico ?? [...cidades].sort((a, b) => contagem(b) - contagem(a))[0];
    const c0 = centro(ref);
    const km = (c: string) => {
        const c1 = centro(c);
        return c0 && c1 ? (distanciaM(c0, c1) ?? 0) / 1000 : c === ref ? 0 : Infinity;
    };
    const vizinhas = (raio: number) => new Set(cidades.filter((c) => c === ref || km(c) <= raio));
    if (ctx.ajustes.distancia === "longe") {
        const longe = cidades.filter((c) => km(c) >= LONGE_KM && contagem(c) >= 2);
        const giro = Math.floor(sorteio(`longe|${ctx.ajustes.sorte ?? 0}|${ref}`) * Math.max(1, longe.length));
        const ordem = [...longe.slice(giro), ...longe.slice(0, giro)];
        return ordem.map((c) => ({ cidade: c, cidades: new Set([c]) }));
    }
    const raio = ctx.ajustes.distancia === "perto" ? RAIO_KM.perto : RAIO_KM.normal;
    const opcoes = [
        { cidade: ref, cidades: new Set([ref]) },
        { cidade: ref, cidades: vizinhas(raio) },
    ];
    // sem cidade escolhida nem localização, a cidade é só um palpite (a do histórico):
    // se ali não fecha uma saída, tenta as outras cidades do histórico e, por fim, a que tem mais lugares
    if (!ctx.cidade && ctx.ajustes.distancia !== "perto") {
        const doHist = [...ctx.favoritos, ...ctx.reservados].map((id) => lugares.find((p) => p.id === id)?.city).filter((c): c is string => !!c && cidades.includes(c));
        const outras = [...new Set([...doHist, ...[...cidades].sort((a, b) => contagem(b) - contagem(a)).slice(0, 1)])].filter((c) => c !== ref);
        for (const c of outras) opcoes.push({ cidade: c, cidades: new Set([c]) });
    }
    return opcoes;
}

/** As etapas da noite, pela hora: de dia começa com uma atividade; tarde da noite, só comer e beber. */
function etapasPara(min: number): Passo[] {
    if (min >= 22 * 60 || min < 6 * 60) return ["beber"];
    if (min >= 20 * 60) return ["comer", "beber"];
    if (min < 11 * 60) return ["beber", "atividade", "comer"]; // café, atividade, almoço
    if (min < 17 * 60) return ["atividade", "beber", "comer"];
    return ["abertura", "comer", "beber"];
}

const DESLOCAMENTO_MIN = 15;
/** de uma parada para a outra, no máximo (a pé ou poucos minutos de carro) */
const SALTO_MAX_M = 8000;

/**
 * Monta uma surpresa só com o catálogo do aparelho (demonstração, ou o motor fora do ar).
 * Devolve null quando não há lugares que formem pelo menos 2 paradas.
 */
export function montarSurpresa(lugares: Place[], ctx: ContextoSurpresa, fixas: Record<number, ParadaSurpresa> = {}): Surpresa | null {
    for (const onde of lugaresPossiveis(lugares, ctx)) {
        const s = montarEm(lugares, ctx, fixas, onde.cidade, onde.cidades, "hoje");
        if (s) return s;
    }
    // tarde da noite (ou de madrugada) e nada mais aberto: a saída fica para amanhã no fim da tarde
    const h = ctx.agora.getHours();
    if (!Object.keys(fixas).length && (h >= 17 || h < 6)) {
        const amanha = new Date(ctx.agora);
        if (h >= 17) amanha.setDate(amanha.getDate() + 1);
        for (const [hh, mm] of [[16, 40], [12, 0]]) {
            amanha.setHours(hh, mm, 0, 0);
            const ctx2 = { ...ctx, agora: new Date(amanha) };
            for (const onde of lugaresPossiveis(lugares, ctx2)) {
                const s = montarEm(lugares, ctx2, fixas, onde.cidade, onde.cidades, "amanha");
                if (s) return s;
            }
        }
    }
    return null;
}

/** A cidade que a surpresa usa quando a pessoa não ligou o Perto de mim nem escolheu cidade (a dos favoritos e reservas). */
export function cidadeDeReferencia(lugares: Place[], ctx: Pick<ContextoSurpresa, "cidade" | "favoritos" | "reservados">): string | undefined {
    if (ctx.cidade) return ctx.cidade;
    const conta = new Map<string, number>();
    for (const id of [...ctx.favoritos, ...ctx.reservados]) {
        const c = lugares.find((p) => p.id === id)?.city;
        if (c) conta.set(c, (conta.get(c) ?? 0) + 1);
    }
    return [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function montarEm(lugares: Place[], ctx: ContextoSurpresa, fixas: Record<number, ParadaSurpresa>, cidade: string, cidades: Set<string>, quando: "hoje" | "amanha"): Surpresa | null {
    const agoraMin = ctx.agora.getHours() * 60 + ctx.agora.getMinutes();
    const inicio = quando === "amanha" ? agoraMin : Math.ceil((agoraMin + 20) / 5) * 5; // dá tempo de se arrumar e sair
    const etapas = etapasPara(inicio);
    const sorte = `${ctx.agora.toDateString()}|${JSON.stringify(ctx.ajustes)}`;
    const excluir = new Set(ctx.excluir ?? []);
    const daCidade = lugares.filter((p) => cidades.has(p.city) && etapaDe(p));

    const paradas: ParadaSurpresa[] = [];
    const usados = new Set<string>();
    const tipos = new Set<string>(); // nada de dois lugares do mesmo tipo na mesma saída
    let relogio = inicio;
    let anterior: { lat: number; lng: number } | null = null;
    for (let i = 0; i < etapas.length; i++) {
        const fixa = fixas[i];
        if (fixa) {
            paradas.push(fixa);
            usados.add(fixa.lugarId);
            if (fixa.subtipo) tipos.add(fixa.subtipo);
            relogio = minDe(fixa.hora) + fixa.duracaoMin + DESLOCAMENTO_MIN;
            anterior = fixa.lat != null && fixa.lng != null ? { lat: fixa.lat, lng: fixa.lng } : anterior;
            continue;
        }
        const etapa = etapas[i];
        const candidatos = daCidade
            .filter((p) => serve(p, etapa) && !usados.has(p.id) && !excluir.has(p.id) && !tipos.has(p.subtype))
            .filter((p) => !anterior || (distanciaM(anterior, pontoDe(p)) ?? 0) <= SALTO_MAX_M)
            .map((p) => {
                const dur = duracaoDe(p);
                const ini = horaDeComeco(p, relogio, dur);
                return { p, dur, ini, n: ini === null ? -Infinity : nota(p, ctx, etapaDe(p) as Etapa, `${sorte}|${i}`) };
            })
            .filter((c) => c.n > -Infinity)
            .sort((x, y) => y.n - x.n);
        const esc = candidatos[0];
        if (!esc || esc.ini === null) continue;
        const ponto = pontoDe(esc.p);
        const fav = ctx.favoritos.includes(esc.p.id);
        const novo = etapaDe(esc.p) === "atividade" && !ctx.reservados.includes(esc.p.id) && !fav;
        paradas.push({
            tipo: "parceiro",
            lugarId: esc.p.id,
            nome: esc.p.name,
            foto: esc.p.photoKey,
            subtipo: esc.p.subtype,
            hora: hhmm(esc.ini),
            duracaoMin: esc.dur,
            // a primeira parada: da pessoa (na cidade vizinha, do centro da cidade de referência)
            distanciaM: anterior
                ? distanciaM(anterior, ponto)
                : esc.p.city !== cidade && centro(cidade)
                  ? distanciaM(centro(cidade), ponto)
                  : esc.p.distanceKm
                    ? Math.round(esc.p.distanceKm * 1000)
                    : undefined,
            preco: esc.p.priceFrom,
            porQue: fav ? T("Está nos seus favoritos.", "It's in your favorites.", "Está en tus favoritos.") : esc.p.now,
            selo: fav ? "favorito" : novo ? "novidade" : MUSICA.has(esc.p.subtype) ? "musica" : CALMO.has(esc.p.subtype) && ctx.ajustes.clima === "calmo" ? "semPressa" : null,
            lat: ponto?.lat,
            lng: ponto?.lng,
            reservavel: esc.p.reservavel !== false && !esc.p.exemplo,
        });
        usados.add(esc.p.id);
        tipos.add(esc.p.subtype);
        relogio = esc.ini + esc.dur + DESLOCAMENTO_MIN;
        anterior = ponto;
    }
    if (paradas.length < 2 && !(etapas.length === 1 && paradas.length === 1)) return null;
    const gasto = paradas.reduce((s, p) => s + (p.preco ?? 0), 0);
    const raio = Math.max(0, ...paradas.slice(1).map((p) => p.distanciaM ?? 0));
    return {
        id: `local-${sorteio(sorte + cidade).toFixed(3).slice(2)}-${paradas.map((p) => p.lugarId).join("+")}`,
        titulo: tituloDe(paradas),
        convite: conviteDe(paradas, daCidadeDe(lugares, paradas) ?? cidade, inicio, ctx.ajustes, quando),
        quando,
        // o roteiro leva o nome da cidade onde ele acontece
        cidade: daCidadeDe(lugares, paradas) ?? cidade,
        gastoEstimado: gasto,
        raioM: raio,
        paradas,
        ajustes: ctx.ajustes,
        origem: "local",
    };
}

/** Troca só a parada `i`; as outras ficam (e os horários seguintes se ajustam). */
export function trocarParada(lugares: Place[], s: Surpresa, i: number, ctx: ContextoSurpresa): Surpresa | null {
    const fixas: Record<number, ParadaSurpresa> = {};
    s.paradas.forEach((p, k) => {
        if (k < i) fixas[k] = p;
    });
    const excluir = [...(ctx.excluir ?? []), s.paradas[i]?.lugarId].filter(Boolean) as string[];
    const nova = montarSurpresa(lugares, { ...ctx, ajustes: s.ajustes, excluir, cidade: s.cidade }, fixas);
    if (!nova) return null;
    // as paradas depois da trocada continuam as mesmas, se ainda couberem
    const depois = s.paradas.slice(i + 1);
    const paradas = nova.paradas.map((p, k) => (k > i && depois[k - i - 1] && depois[k - i - 1].lugarId !== nova.paradas[i]?.lugarId ? { ...depois[k - i - 1], hora: p.hora } : p));
    return { ...nova, paradas, titulo: tituloDe(paradas), convite: nova.convite };
}

/* ───────────── textos ───────────── */

/** Nome curto de cada tipo para o título ("Passeio de barco, cozinha caiçara e bar pé na areia"). */
const CURTO: Record<string, Txt> = {
    barco: T("mar no fim da tarde", "the sea at sunset", "mar al atardecer"),
    caicara: T("mesa caiçara", "a caiçara table", "mesa caiçara"),
    barPraia: T("pé na areia", "toes in the sand", "pies en la arena"),
    barJazz: T("jazz ao vivo", "live jazz", "jazz en vivo"),
    cafe: T("um café sem pressa", "an unhurried coffee", "un café sin prisa"),
    museu: T("uma exposição", "an exhibition", "una exposición"),
    ceramica: T("mãos no barro", "hands in clay", "manos en el barro"),
    culinaria: T("uma aula de cozinha", "a cooking class", "una clase de cocina"),
    vinhos: T("uma taça de vinho", "a glass of wine", "una copa de vino"),
    centroHistorico: T("ruas antigas", "old streets", "calles antiguas"),
    passeio: T("um passeio a pé", "a walk", "un paseo a pie"),
    cervejaria: T("cerveja da casa", "house beer", "cerveza de la casa"),
    pub: T("um balcão animado", "a lively bar", "una barra animada"),
    rooftop: T("a cidade do alto", "the city from above", "la ciudad desde arriba"),
    feira: T("uma feira de rua", "a street fair", "una feria callejera"),
    parque: T("um parque", "a park", "un parque"),
    ioga: T("uma aula de ioga", "a yoga class", "una clase de yoga"),
    spa: T("um tempo de spa", "some spa time", "un rato de spa"),
    termas: T("águas quentes", "warm waters", "aguas termales"),
    bistro: T("um bistrô", "a bistro", "un bistró"),
    pizzaria: T("pizza de forno a lenha", "wood-fired pizza", "pizza a la leña"),
    barDrinques: T("um drinque bem feito", "a well-made drink", "un trago bien hecho"),
    barDj: T("música com DJ", "a DJ set", "música con DJ"),
    balada: T("pista de dança", "a dance floor", "pista de baile"),
    massagem: T("uma massagem", "a massage", "un masaje"),
    churrascaria: T("um churrasco", "a barbecue dinner", "un asado"),
    italiano: T("uma cantina italiana", "an Italian trattoria", "una cantina italiana"),
    japones: T("comida japonesa", "Japanese food", "comida japonesa"),
    padaria: T("um café da manhã de padaria", "a bakery breakfast", "un desayuno de panadería"),
    caipira: T("comida caipira", "country food", "comida campera"),
    hamburgueria: T("um hambúrguer", "a burger", "una hamburguesa"),
};
const curtoBase = (p: ParadaSurpresa): Txt => (p.subtipo && CURTO[p.subtipo]) || (p.tipo === "cultura" ? CURTO.museu : T(p.nome, p.nome, p.nome));

/** Nome curto; se dois tipos dariam o mesmo nome, o segundo usa o nome do lugar. */
function curtos(paradas: ParadaSurpresa[]): Txt[] {
    const vistos = new Set<string>();
    return paradas.map((p) => {
        const c = curtoBase(p);
        if (vistos.has(c.pt)) return T(p.nome, p.nome, p.nome);
        vistos.add(c.pt);
        return c;
    });
}

function juntar(partes: string[], e: string): string {
    if (partes.length <= 1) return partes.join("");
    return `${partes.slice(0, -1).join(", ")} ${e} ${partes[partes.length - 1]}`;
}

export function tituloDe(paradas: ParadaSurpresa[]): Txt {
    const lang = (l: keyof Txt) => {
        const t = juntar(curtos(paradas).map((c) => c[l]), l === "en" ? "and" : l === "es" ? "y" : "e");
        return t.charAt(0).toUpperCase() + t.slice(1);
    };
    return { pt: lang("pt"), en: lang("en"), es: lang("es") };
}

function conviteDe(paradas: ParadaSurpresa[], cidade: string, inicioMin: number, a: Ajustes, quando: "hoje" | "amanha" = "hoje"): Txt {
    const fim = quando === "amanha" ? 3 : inicioMin >= 21 * 60 || inicioMin < 5 * 60 ? 4 : inicioMin >= 17 * 60 ? 0 : inicioMin >= 11 * 60 ? 1 : 2; // fim de tarde, tarde, manhã, amanhã, noite
    const abre = [
        T(`Hoje ${cidade} tem um fim de dia bonito pela frente.`, `${cidade} has a lovely evening ahead today.`, `Hoy ${cidade} tiene una linda tarde por delante.`),
        T(`Ainda dá tempo de mudar o dia em ${cidade}.`, `There's still time to change your day in ${cidade}.`, `Todavía hay tiempo de cambiar el día en ${cidade}.`),
        T(`O dia está só começando em ${cidade}.`, `The day is just starting in ${cidade}.`, `El día recién empieza en ${cidade}.`),
        T(`Para hoje não fechou uma boa saída, então deixei pronta para amanhã em ${cidade}.`, `Nothing good fit for today, so I set this up for tomorrow in ${cidade}.`, `Para hoy no cerró una buena salida, así que la dejé lista para mañana en ${cidade}.`),
        T(`A noite ainda rende em ${cidade}.`, `The night is still young in ${cidade}.`, `La noche todavía rinde en ${cidade}.`),
    ][fim];
    const calmo = a.clima === "calmo";
    const meio = T(
        calmo ? "Uma saída sem pressa: " : "Separei para você ",
        calmo ? "An unhurried outing: " : "I put together ",
        calmo ? "Una salida sin prisa: " : "Te preparé ",
    );
    const lista = (l: keyof Txt) => juntar(curtos(paradas).map((c) => c[l]), l === "en" ? "and" : l === "es" ? "y" : "e");
    const raio = Math.max(0, ...paradas.slice(1).map((p) => p.distanciaM ?? 0));
    const fecha =
        paradas.length < 2
            ? T("Fica a seu critério quanto tempo ficar.", "Stay as long as you like.", "Quédate el tiempo que quieras.")
            : raio <= 1500
            ? T("Uma parada pertinho da outra, dá para ir a pé.", "Each stop is a short walk from the last.", "Una parada cerca de la otra, se puede ir a pie.")
            : T("Uma parada perto da outra, poucos minutos de carro.", "Each stop is a few minutes' drive from the last.", "Una parada cerca de la otra, a pocos minutos en auto.");
    const g = (l: keyof Txt) => `${abre[l]} ${meio[l]}${lista(l)}. ${fecha[l]}`;
    return { pt: g("pt"), en: g("en"), es: g("es") };
}

/* ───────────── motor ───────────── */

/** O que o app manda para POST /surpresa (só a faixa de gasto, nunca o valor nem a lista de compras). */
/**
 * O corpo do POST /surpresa (contrato do motor). Sai só a faixa de gasto (nunca valores nem a lista de compras),
 * e só quando há histórico; os ids reservados vão com o tipo do lugar.
 */
export function corpoDaSurpresa(ctx: ContextoSurpresa & { pos?: { lat: number; lng: number } | null; lang: string; subtipoDe?: (id: string) => string | undefined }) {
    const d = ctx.agora;
    const z = (n: number) => String(n).padStart(2, "0");
    const a = ctx.ajustes;
    const ajustes: Record<string, string | boolean> = {};
    if (a.orcamento) ajustes.orcamento = a.orcamento;
    if (a.distancia) ajustes.distancia = a.distancia;
    if (a.clima) ajustes.clima = a.clima;
    if (a.companhia === "acompanhado") ajustes.acompanhado = true;
    if (a.sorte) ajustes.outraIdeia = `ideia-${a.sorte}-${d.getTime()}`;
    return {
        ...(ctx.pos ? { lat: ctx.pos.lat, lng: ctx.pos.lng } : {}),
        ...(ctx.cidade ? { cidade: ctx.cidade } : {}),
        quando: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`,
        favoritos: ctx.favoritos.slice(0, 40),
        reservados: ctx.reservados.slice(0, 40).map((id) => ({ id, subtipo: ctx.subtipoDe?.(id) ?? null })),
        ...(ctx.reservados.length ? { faixaGasto: ctx.faixa } : {}),
        ajustes,
        excluir: ctx.excluir ?? [],
        lang: ctx.lang,
    };
}

const SELO_DO_MOTOR: Record<string, Exclude<SeloParada, null>> = {
    "cultura pública": "cultura",
    "dos seus favoritos": "favorito",
    "novidade para você": "novidade",
    "música ao vivo": "musica",
    "material incluso": "material",
};

const txtOuTexto = (v: unknown): Txt | string | undefined => {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object" && typeof (v as Txt).pt === "string") return v as Txt;
    return undefined;
};
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Lê a resposta do motor. Paradas sem id ou sem nome ficam de fora; menos de 1 parada: null. */
export function surpresaDoMotor(j: unknown, ajustes: Ajustes): Surpresa | null {
    if (!j || typeof j !== "object") return null;
    const o = j as Record<string, unknown>;
    const lista = Array.isArray(o.paradas) ? o.paradas : [];
    const paradas: ParadaSurpresa[] = [];
    for (const x of lista) {
        if (!x || typeof x !== "object") continue;
        const p = x as Record<string, unknown>;
        const id = str(p.lugarId) ?? str(p.id);
        const nome = str(p.nome);
        if (!id || !nome) continue;
        const cultura = p.tipo === "cultura" || id.startsWith("cultura:") || p.culturaPublica === true;
        const lugar = (p.lugar && typeof p.lugar === "object" ? p.lugar : {}) as Record<string, unknown>;
        paradas.push({
            tipo: cultura ? "cultura" : "parceiro",
            lugarId: id,
            nome,
            foto: str(p.foto),
            subtipo: str(p.subtipo) ?? str(p.tipoLugar) ?? (cultura ? str(p.tipo) : undefined),
            hora: str(p.horaSugerida) ?? str(p.hora) ?? str(p.horaInicio) ?? "",
            duracaoMin: num(p.duracaoMin) ?? 60,
            distanciaM: num(p.distanciaM) ?? (num(p.distanciaKm) !== undefined ? Math.round((num(p.distanciaKm) as number) * 1000) : undefined),
            preco: cultura ? undefined : (num(p.precoMedioPessoa) ?? num(p.preco)),
            gratuito: typeof p.gratuito === "boolean" ? p.gratuito : null,
            precoTexto: str(p.precoTexto),
            porQue: txtOuTexto(p.porQue),
            // na cultura pública o selo é sempre "cultura pública" (discreto, como combinado)
            selo: cultura
                ? "cultura"
                : (Array.isArray(p.selos) ? p.selos.map((x) => SELO_DO_MOTOR[String(x)]).find(Boolean) : undefined) ??
                  (p.favorito === true ? "favorito" : p.novidade === true ? "novidade" : p.musica === true ? "musica" : null),
            link: cultura ? str(p.link) : undefined,
            conferirAntes: p.conferirAntes === true,
            horarioTexto: str(p.horarioTexto),
            lat: num(p.lat) ?? num(lugar.lat),
            lng: num(p.lng) ?? num(lugar.lng),
            reservavel: !cultura && p.reservavel !== false && p.culturaPublica !== true,
        });
    }
    if (!paradas.length) return null;
    return {
        id: str(o.id) ?? `motor-${paradas.map((p) => p.lugarId).join("+")}`,
        quando: o.quando === "amanha" || o.dia === "amanha" ? "amanha" : "hoje",
        titulo: txtOuTexto(o.titulo) ?? tituloDe(paradas),
        convite: txtOuTexto(o.convite) ?? "",
        cidade: str(o.cidade) ?? "",
        gastoEstimado: num(o.gastoEstimado) ?? paradas.reduce((s, p) => s + (p.preco ?? 0), 0),
        raioM: Math.max(0, ...paradas.slice(1).map((p) => p.distanciaM ?? 0)),
        paradas,
        ajustes,
        origem: "motor",
    };
}

/** A cidade de demonstração mais perto de uma posição (até 60 km); serve de referência para a surpresa local. */
export function cidadeMaisPerto(pos: { lat: number; lng: number } | null | undefined): string | undefined {
    if (!pos) return undefined;
    let melhor: { c: string; d: number } | null = null;
    for (const [c, [lat, lng]] of Object.entries(CENTRO_DA_CIDADE)) {
        const d = distanciaM(pos, { lat, lng }) ?? Infinity;
        if (!melhor || d < melhor.d) melhor = { c, d };
    }
    return melhor && melhor.d <= 60_000 ? melhor.c : undefined;
}
