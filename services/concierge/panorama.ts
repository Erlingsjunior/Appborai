/**
 * 🪗 Panorama em sanfona: as regras puras (sem React Native, para os testes no Node).
 * "A busca é IA, a parte difícil é IA; a escolha é humana, sempre."
 * A pessoa escolhe 1 lugar por etapa, sem mandar mensagem, e reserva só os escolhidos.
 */
import type { ConciergeOption } from "./types";
import { agruparOpcoes } from "./opcoes";

/** Até quantos minutos de resposta o lugar ganha o selo "responde rápido". */
export const RESPONDE_RAPIDO_MIN = 15;

export const respondeRapido = (min?: number | null) => typeof min === "number" && min >= 0 && min <= RESPONDE_RAPIDO_MIN;

/** Preço por noite na hospedagem; por pessoa no resto. */
export const unidadeDoPreco = (category?: string): "noite" | "pessoa" => (category === "hospedagem" ? "noite" : "pessoa");

export type EstadoPanorama = {
    etapas: { group: string; items: ConciergeOption[] }[];
    total: number;
    /** quantas etapas já têm um escolhido */
    feitas: number;
    /** a primeira etapa ainda sem escolha (ou null) */
    falta: string | null;
    /** dá para reservar: pelo menos um escolhido */
    podeReservar: boolean;
};

/** Só vale a escolha que aponta para uma opção que existe naquela etapa. */
export function estadoDoPanorama(options: ConciergeOption[], escolhidas: Record<string, string>): EstadoPanorama {
    const etapas = agruparOpcoes(options);
    const ok = (e: { group: string; items: ConciergeOption[] }) => e.items.some((o) => o.placeId === escolhidas[e.group]);
    const feitas = etapas.filter(ok).length;
    return { etapas, total: etapas.length, feitas, falta: etapas.find((e) => !ok(e))?.group ?? null, podeReservar: feitas > 0 };
}

/** Os lugares escolhidos, na ordem das etapas. */
export function escolhidosEmOrdem(options: ConciergeOption[], escolhidas: Record<string, string>): string[] {
    return estadoDoPanorama(options, escolhidas)
        .etapas.map((e) => e.items.find((o) => o.placeId === escolhidas[e.group])?.placeId)
        .filter((id): id is string => !!id);
}

/* ───────────── A viagem do concierge (espera) ───────────── */

/** sino toca → sai de mala → táxi → avião → balões nos lugares → volta à sala */
export const QUADROS_ESPERA = ["sino", "sai", "taxi", "aviao", "baloes", "volta"] as const;
export type QuadroEspera = (typeof QUADROS_ESPERA)[number];
/** cada quadro fica ~1,4 s: o looping inteiro dura ~8 s */
export const QUADRO_MS = 1400;
export const LOOP_MS = QUADRO_MS * QUADROS_ESPERA.length;

/** Em que quadro a animação está e quanto dele já passou (0 a 1). */
export function quadroNoTempo(ms: number): { i: number; quadro: QuadroEspera; p: number } {
    const t = ((ms % LOOP_MS) + LOOP_MS) % LOOP_MS;
    const i = Math.floor(t / QUADRO_MS);
    return { i, quadro: QUADROS_ESPERA[i], p: (t - i * QUADRO_MS) / QUADRO_MS };
}
