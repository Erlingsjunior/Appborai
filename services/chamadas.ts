/**
 * 📣 Chamadas: "Agora: 50 lugares com vaga", "Bares com música hoje"...
 * Cada chamada é um filtro do catálogo. O número mostrado é sempre contado dos lugares
 * de verdade (ou da demonstração), nunca escrito à mão. Chamada sem lugar não aparece.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import type { Place } from "../types/borai";

export type ChamadaKey = "vagaAgora" | "barMusica" | "jantarHoje" | "culturaAberta" | "passeioCedo" | "bemEstarLivre";

export type Chamada = { key: ChamadaKey; icon: string; filtro: (p: Place) => boolean };

const temTag = (p: Place, pt: string) => p.tags.some((t) => t.pt === pt);

export const CHAMADAS: Chamada[] = [
    { key: "vagaAgora", icon: "flash", filtro: (p) => p.slots.length > 0 },
    { key: "barMusica", icon: "musical-notes", filtro: (p) => p.category === "beber" && temTag(p, "Música ao vivo") && p.slots.length > 0 },
    { key: "jantarHoje", icon: "restaurant", filtro: (p) => p.category === "comer" && p.slots.some((s) => s >= "18:00") },
    { key: "culturaAberta", icon: "color-palette", filtro: (p) => p.category === "cultura" && p.slots.length > 0 },
    { key: "passeioCedo", icon: "sunny", filtro: (p) => p.category === "passeios" && p.slots.some((s) => s < "10:00") },
    { key: "bemEstarLivre", icon: "leaf", filtro: (p) => p.category === "bemestar" && p.slots.length > 0 },
];

export function chamada(key: string | undefined): Chamada | undefined {
    return CHAMADAS.find((c) => c.key === key);
}

/** Chamadas com pelo menos um lugar, já com a contagem. */
export function chamadasComLugares(places: Place[], keys?: ChamadaKey[]): { chamada: Chamada; n: number }[] {
    return CHAMADAS.filter((c) => !keys || keys.includes(c.key))
        .map((c) => ({ chamada: c, n: places.filter(c.filtro).length }))
        .filter((x) => x.n > 0);
}
