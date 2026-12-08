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

/** Preço por noite na hospedagem, por trecho no transporte, por hora no coworking ou sala; por pessoa no resto. */
export type UnidadePreco = "noite" | "pessoa" | "trecho" | "hora";
export const unidadeDoPreco = (category?: string): UnidadePreco =>
    category === "hospedagem" ? "noite" : category === "transporte" ? "trecho" : category === "trabalho" ? "hora" : "pessoa";

/** Dá para escolher e reservar? Dica de quem não é parceiro Boraí, não. */
export const reservavel = (o: Pick<ConciergeOption, "parceiro" | "reservavel">) => o.parceiro !== false && o.reservavel !== false;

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
    // Etapa só com dicas (ninguém ali é parceiro) não conta: não tem o que escolher.
    const contam = etapas.filter((e) => e.items.some(reservavel));
    const ok = (e: { group: string; items: ConciergeOption[] }) => e.items.some((o) => reservavel(o) && o.placeId === escolhidas[e.group]);
    const feitas = contam.filter(ok).length;
    return { etapas, total: contam.length, feitas, falta: contam.find((e) => !ok(e))?.group ?? null, podeReservar: feitas > 0 };
}

/** Os lugares escolhidos, na ordem das etapas. */
export function escolhidosEmOrdem(options: ConciergeOption[], escolhidas: Record<string, string>): string[] {
    return estadoDoPanorama(options, escolhidas)
        .etapas.map((e) => e.items.find((o) => reservavel(o) && o.placeId === escolhidas[e.group])?.placeId)
        .filter((id): id is string => !!id);
}

