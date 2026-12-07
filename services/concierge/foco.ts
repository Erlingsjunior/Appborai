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

/** O que vai no campo `region`. "" = todas; "cidade" = uma cidade grande, que vai em `destino`. */
export type RegiaoRegua = "" | "cidade" | "litoral" | "serra" | "interior";
export const REGIOES_REGUA: RegiaoRegua[] = ["", "cidade", "litoral", "serra", "interior"];

const normCid = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/**
 * Gasto por item: régua contínua, sem paradas, de R$ 200 a R$ 50 mil (tem hotel e restaurante caríssimo).
 * A escala é logarítmica: o começo da régua anda de 10 em 10, o fim de 500 em 500.
 */
export const GASTO_MIN = 200;
export const GASTO_MAX = 50_000;

/** Arredonda para um valor fácil de ler: de 10 em 10 até 500, 50 em 50 até 2 mil, 100 em 100 até 10 mil, depois de 500 em 500. */
export function arredondarGasto(v: number): number {
    const passo = v < 500 ? 10 : v < 2000 ? 50 : v < 10_000 ? 100 : 500;
    return Math.min(GASTO_MAX, Math.max(GASTO_MIN, Math.round(v / passo) * passo));
}

/** Ponto da régua (0…1) → valor em R$. */
export function gastoDaFracao(fracao: number): number {
    const f = Math.min(1, Math.max(0, fracao));
    return arredondarGasto(GASTO_MIN * Math.pow(GASTO_MAX / GASTO_MIN, f));
}

/** Valor em R$ → ponto da régua (0…1). 0 ou vazio (de versões antigas) = fim da régua. */
export function fracaoDoGasto(v: number): number {
    if (!v || v >= GASTO_MAX) return 1;
    if (v <= GASTO_MIN) return 0;
    return Math.log(v / GASTO_MIN) / Math.log(GASTO_MAX / GASTO_MIN);
}

/** O lugar cabe na régua? Sem preço conhecido, cabe em qualquer gasto. */
export function dentroDaRegua(p: { region?: string; city?: string; priceFrom?: number }, region: RegiaoRegua | undefined, budgetMax: number | undefined, cidade?: string): boolean {
    // Cidade: vale a cidade escolhida (sem cidade escolhida, qualquer cidade grande).
    if (region === "cidade") {
        if (cidade ? normCid(p.city ?? "") !== normCid(cidade) : p.region !== "cidade") return false;
    } else if (region && p.region !== region) return false;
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
