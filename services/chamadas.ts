/**
 * 📣 Chamadas: "Agora: 50 lugares com vaga", "Bares com música hoje"...
 * Cada chamada é um filtro do catálogo. O número mostrado é sempre contado dos lugares
 * de verdade (ou da demonstração), nunca escrito à mão. Chamada sem lugar não aparece.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import type { Place } from "../types/borai";

/** Faixas de tema do Início ("Para agora", "Essa noite"...). O "Ver todos" abre o Explorar com o tema. */
export type TemaKey = "temaAgora" | "temaNoite" | "temaEsqueleto" | "temaRico" | "temaCultura" | "temaCedo";

export type ChamadaKey = "vagaAgora" | "barMusica" | "jantarHoje" | "culturaAberta" | "passeioCedo" | "bemEstarLivre" | TemaKey;

/** tema: true = faixa do Início (no Explorar só aparece quando vem de lá) */
export type Chamada = { key: ChamadaKey; icon: string; filtro: (p: Place) => boolean; tema?: true };

/** Hospedagem, trabalho e transporte não entram nas faixas de "o que fazer". */
const programa = (p: Place) => p.category !== "hospedagem" && p.category !== "trabalho" && p.category !== "transporte";
const sub = (...ks: string[]) => (p: Place) => ks.includes(p.subtype);
const cedo = (s: string) => s >= "05:00" && s < "10:00";

const temTag = (p: Place, pt: string) => p.tags.some((t) => t.pt === pt);

export const CHAMADAS: Chamada[] = [
    { key: "vagaAgora", icon: "flash", filtro: (p) => p.slots.length > 0 },
    { key: "barMusica", icon: "musical-notes", filtro: (p) => p.category === "beber" && temTag(p, "Música ao vivo") && p.slots.length > 0 },
    { key: "jantarHoje", icon: "restaurant", filtro: (p) => p.category === "comer" && p.slots.some((s) => s >= "18:00") },
    { key: "culturaAberta", icon: "color-palette", filtro: (p) => p.category === "cultura" && p.slots.length > 0 },
    { key: "passeioCedo", icon: "sunny", filtro: (p) => p.category === "passeios" && p.slots.some((s) => s < "10:00") },
    { key: "bemEstarLivre", icon: "leaf", filtro: (p) => p.category === "bemestar" && p.slots.length > 0 },

    // Faixas de tema do Início
    { key: "temaAgora", icon: "flash", tema: true, filtro: (p) => programa(p) && p.slots.length > 0 },
    { key: "temaNoite", icon: "moon", tema: true, filtro: (p) => (p.category === "comer" || p.category === "beber") && p.subtype !== "restauranteNegocios" && (p.slots.some((s) => s >= "18:00") || ["balada", "barDj"].includes(p.subtype)) },
    { key: "temaEsqueleto", icon: "bicycle", tema: true, filtro: sub("surf", "escalada", "sup", "trilha", "rafting", "cachoeira", "ioga", "balada", "barDj") },
    { key: "temaRico", icon: "diamond", tema: true, filtro: (p) => sub("spa", "termas", "massagem", "bistro", "vinhos", "barco")(p) || (p.category === "hospedagem" && p.region !== "cidade" && p.price >= 4) },
    { key: "temaCultura", icon: "color-palette", tema: true, filtro: (p) => p.category === "cultura" || sub("culinaria", "caipira", "caicara")(p) },
    { key: "temaCedo", icon: "sunny", tema: true, filtro: (p) => programa(p) && p.category !== "beber" && p.slots.some(cedo) },
];

/** Ordem das faixas no Início ("Perto de você" entra logo depois de "Para agora"). */
export const TEMAS_INICIO: TemaKey[] = ["temaAgora", "temaNoite", "temaEsqueleto", "temaRico", "temaCultura", "temaCedo"];

/** Faixa só aparece com pelo menos 3 lugares: nunca uma opção sozinha. */
export const MIN_FAIXA = 3;
export const MAX_FAIXA = 8;

/**
 * Os lugares de uma faixa: os melhores, variando o tipo (um de cada antes de repetir),
 * para a faixa não virar "7 pousadas".
 */
export function lugaresDoTema(places: Place[], key: ChamadaKey, max = MAX_FAIXA): Place[] {
    const c = chamada(key);
    if (!c) return [];
    const melhores = places.filter(c.filtro).sort((a, b) => b.rating - a.rating || b.visits - a.visits);
    const out: Place[] = [];
    const vistos = new Map<string, number>();
    for (let rodada = 0; out.length < max && out.length < melhores.length; rodada++) {
        for (const p of melhores) {
            if (out.length >= max) break;
            if (out.includes(p) || (vistos.get(p.subtype) ?? 0) > rodada) continue;
            vistos.set(p.subtype, (vistos.get(p.subtype) ?? 0) + 1);
            out.push(p);
        }
    }
    return out;
}

export function chamada(key: string | undefined): Chamada | undefined {
    return CHAMADAS.find((c) => c.key === key);
}

/** Chamadas com pelo menos um lugar, já com a contagem. */
export function chamadasComLugares(places: Place[], keys?: ChamadaKey[]): { chamada: Chamada; n: number }[] {
    return CHAMADAS.filter((c) => (keys ? keys.includes(c.key) : !c.tema))
        .map((c) => ({ chamada: c, n: places.filter(c.filtro).length }))
        .filter((x) => x.n > 0);
}
