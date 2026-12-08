/**
 * ⭐ Nota em estrelas (de 1 a 5), igual para viajante e parceiro.
 *  - Com menos de 3 avaliações: "Novo" (uma nota só não diz muito).
 *  - Abaixo de 4: aviso gentil. A visibilidade cai e o outro lado pode recusar reservas.
 * A nota vem do motor (só avalia quem teve o QR lido). Arquivo puro, coberto por __tests__/estrelas.test.mjs.
 */
export const MIN_AVALIACOES = 3;
export const NOTA_ALERTA = 4;

export type Estrelas = { novo: true; total: number } | { novo: false; nota: number; total: number; alerta: boolean };

export function estrelasDe(nota: number | null | undefined, total: number | null | undefined): Estrelas {
    const t = typeof total === "number" && isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
    if (typeof nota !== "number" || !isFinite(nota) || nota <= 0 || t < MIN_AVALIACOES) return { novo: true, total: t };
    const n = Math.round(Math.min(5, nota) * 10) / 10;
    return { novo: false, nota: n, total: t, alerta: n < NOTA_ALERTA };
}

/** "4,8" / "4.8", sempre com uma casa. */
export function notaTexto(nota: number, idioma: string): string {
    return nota.toLocaleString(idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Estrelas de um lugar: o "Novo" do motor vale; sem o total, conta as visitas (demonstração). */
export function estrelasDoLugar(p: { rating: number; visits: number; totalAvaliacoes?: number; notaNova?: boolean }): Estrelas {
    const total = p.totalAvaliacoes ?? p.visits;
    return p.notaNova ? { novo: true, total } : estrelasDe(p.rating, total);
}
