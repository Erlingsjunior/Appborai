/**
 * 🎯 Foco da conversa e régua de lugar e gasto.
 * - Foco: a pessoa tocou "Negócios", "Cultura"… no Início. A conversa abre com um selo do foco,
 *   uma fala local (sem IA) e espera a pessoa escrever. Todo pedido dessa conversa leva `focus`.
 * - Régua: região (litoral, serra, interior ou todas) e gasto máximo por item, em R$ (0 = sem limite).
 *   O motor e o simulado não oferecem nada fora dela.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */

/** As chaves que o motor entende no campo `focus`. */
export const FOCOS = ["negocios", "cultura", "lazer", "comer", "beber", "experiencias", "passeios", "hospedagem", "bemestar", "familia", "romantico"] as const;
export type Foco = (typeof FOCOS)[number];

export const ehFoco = (v: unknown): v is Foco => typeof v === "string" && (FOCOS as readonly string[]).includes(v);

/** O que vai no campo `region`. "" = todas. */
export type RegiaoRegua = "" | "litoral" | "serra" | "interior";
export const REGIOES_REGUA: RegiaoRegua[] = ["", "litoral", "serra", "interior"];

/** Paradas do controle de gasto por item, em R$. 0 = sem limite (fica no fim da régua). */
export const PARADAS_GASTO = [100, 200, 400, 800, 0];

/** O lugar cabe na régua? Sem preço conhecido, cabe em qualquer gasto. */
export function dentroDaRegua(p: { region?: string; priceFrom?: number }, region: RegiaoRegua | undefined, budgetMax: number | undefined): boolean {
    if (region && p.region !== region) return false;
    if (budgetMax && budgetMax > 0 && typeof p.priceFrom === "number" && p.priceFrom > budgetMax) return false;
    return true;
}

/**
 * O que o simulado procura quando a pessoa pede algo vago dentro de um foco
 * ("quero algo bom para hoje" com foco Negócios → onde ficar + onde comer).
 */
export const BUSCA_DO_FOCO: Record<Foco, string[]> = {
    negocios: ["cat:hospedagem", "cat:comer"],
    cultura: ["cat:cultura"],
    lazer: ["cat:experiencias", "cat:passeios"],
    comer: ["cat:comer"],
    beber: ["cat:beber"],
    experiencias: ["cat:experiencias"],
    passeios: ["cat:passeios"],
    hospedagem: ["cat:hospedagem"],
    bemestar: ["cat:bemestar"],
    familia: ["cat:passeios", "cat:comer"],
    romantico: ["cat:hospedagem", "cat:comer"],
};

/** Índice da parada mais perto de um ponto da régua (0…1). */
export function paradaNoPonto(fracao: number, total = PARADAS_GASTO.length): number {
    const f = Math.min(1, Math.max(0, fracao));
    return Math.round(f * (total - 1));
}
