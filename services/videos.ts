/**
 * 🎬 Vídeos curtos dos lugares (3 a 7 s, sem som, em loop). Arquivo puro, para os testes.
 *
 * Regras:
 *  · limite por tipo de negócio (o mesmo do motor): bar/restaurante 4, prestador 2, hospedagem 5, transporte 2;
 *  · na lista, só toca UM vídeo por vez, e só o que está na faixa do meio da tela
 *    (a área acima do menu, dividida em 20% em cima, 60% no meio e 20% embaixo);
 *  · fora da faixa o tocador é desmontado (libera a memória) e fica só a foto parada (capa).
 */
import type { Category, VideoCurto } from "@/types/borai";

/** Tipos do motor: negocio_local, prestador, anfitriao, transporte. */
export const LIMITE_POR_TIPO: Record<string, number> = { negocio_local: 4, prestador: 2, anfitriao: 5, transporte: 2 };

/** Limite de vídeos de um lugar: pelo tipo do motor; sem ele, pela categoria do app. */
export function limiteDeVideos(tipo: string | undefined, categoria: Category): number {
    if (tipo && LIMITE_POR_TIPO[tipo] !== undefined) return LIMITE_POR_TIPO[tipo];
    if (categoria === "hospedagem") return 5;
    if (categoria === "comer" || categoria === "beber") return 4;
    return 2;
}

const http = (u: unknown): string | null => (typeof u === "string" && /^https?:\/\/\S+$/i.test(u.trim()) ? u.trim() : null);

/** O que o motor manda em `videos[]`: só os que têm endereço de verdade, sem repetir, até o limite. */
export function videosDoMotor(lista: unknown, limite: number): VideoCurto[] {
    if (!Array.isArray(lista)) return [];
    const vistos = new Set<string>();
    const out: VideoCurto[] = [];
    for (const v of lista) {
        if (!v || typeof v !== "object") continue;
        const o = v as Record<string, unknown>;
        const url = http(o.url);
        if (!url || vistos.has(url)) continue;
        vistos.add(url);
        const capa = http(o.capa);
        const dur = Number(o.duracaoMs);
        out.push({
            id: typeof o.id === "string" && o.id ? o.id : url,
            fonte: url,
            ...(capa ? { capa } : {}),
            ...(Number.isFinite(dur) && dur > 0 ? { duracaoMs: dur } : {}),
            ...(typeof o.item === "string" && o.item.trim() ? { item: o.item.trim() } : {}),
        });
        if (out.length >= limite) break;
    }
    return out;
}

export type Caixa = { id: string; x: number; y: number; w: number; h: number };

/**
 * Qual vídeo toca: o que tem o centro dentro da faixa do meio (20% a 80% da altura útil, acima do menu)
 * e dentro da largura da tela; havendo mais de um, o mais perto do meio da faixa. Nenhum: null.
 */
export function videoDaFaixa(caixas: Caixa[], tela: { w: number; h: number; menu: number }): string | null {
    const util = Math.max(0, tela.h - tela.menu);
    const topo = util * 0.2;
    const base = util * 0.8;
    const meio = util / 2;
    let melhor: { id: string; d: number } | null = null;
    for (const c of caixas) {
        if (c.w <= 0 || c.h <= 0) continue;
        const cy = c.y + c.h / 2;
        const cx = c.x + c.w / 2;
        if (cy < topo || cy > base || cx < 0 || cx > tela.w) continue;
        const d = Math.abs(cy - meio);
        if (!melhor || d < melhor.d) melhor = { id: c.id, d };
    }
    return melhor?.id ?? null;
}

/** Ordem do carrossel do topo: a foto de capa, os vídeos, depois as outras fotos. */
export function slidesDoTopo<F>(fotos: F[], videos: VideoCurto[]): ({ tipo: "foto"; foto: F } | { tipo: "video"; video: VideoCurto })[] {
    const [capa, ...resto] = fotos;
    return [
        ...(capa !== undefined ? [{ tipo: "foto" as const, foto: capa }] : []),
        ...videos.map((video) => ({ tipo: "video" as const, video })),
        ...resto.map((foto) => ({ tipo: "foto" as const, foto })),
    ];
}
