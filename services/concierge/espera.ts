/**
 * 🎬 Espera do concierge: qual cenário mostrar enquanto ele procura.
 * Lê o pedido (pt, en, es) e a régua: praia, serra, interior ou cidade (a padrão).
 * Arquivo puro, coberto por __tests__/espera.test.mjs.
 */
export type TemaEspera = "cidade" | "praia" | "serra" | "interior";
export const TEMAS_ESPERA: TemaEspera[] = ["cidade", "praia", "serra", "interior"];

const PALAVRAS: Record<Exclude<TemaEspera, "cidade">, string[]> = {
    praia: ["praia", "mar", "litoral", "ilha", "surf", "beach", "sea", "island", "playa", "costa", "caicara", "quiosque", "barco", "boat"],
    serra: ["serra", "montanha", "frio", "lareira", "fondue", "chale", "mountain", "fireplace", "sierra", "montana", "campos do jordao", "cunha", "pinheiro"],
    interior: ["interior", "cachoeira", "fazenda", "campo", "rafting", "trilha", "waterfall", "farm", "countryside", "cascada", "termas", "brotas", "socorro", "holambra"],
};

const sem = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

/** O pedido manda; sem pista no pedido, vale a região da régua; sem nada, cidade. */
export function temaDaEspera(pedido: string | undefined, regiao?: string): TemaEspera {
    const t = sem(pedido ?? "");
    let melhor: { tema: TemaEspera; at: number } | null = null;
    for (const [tema, ps] of Object.entries(PALAVRAS) as [TemaEspera, string[]][]) {
        for (const p of ps) {
            // começo de palavra; palavra curta ("mar", "sea") tem de ser inteira ("marcar" não é praia)
            const at = t.search(new RegExp(`(^|[^a-z])${p}${p.length <= 4 ? "($|[^a-z])" : ""}`));
            if (at >= 0 && (!melhor || at < melhor.at)) melhor = { tema, at };
        }
    }
    if (melhor) return melhor.tema;
    if (regiao === "litoral") return "praia";
    if (regiao === "serra" || regiao === "interior") return regiao;
    return "cidade";
}

/** Ícones da espera, em ciclo: o sino, o aperto de mãos e o dinheiro; depois mais coisas da viagem, e volta ao sino. */
export const ICONES_ESPERA = ["sino", "acordo", "dinheiro", "chave", "prato", "cama", "taca", "mala", "aviao", "barco", "cafe", "camera", "ingresso"] as const;
export type IconeEspera = (typeof ICONES_ESPERA)[number];
/** Quanto dura cada ícone (entra girando, pulsa, estoura). */
export const CICLO_ICONE_MS = 2800;
/** Quantas frases de efeito há (concierge.espera.frases.f1 … fN, nos 3 idiomas). */
export const FRASES_ESPERA = 16;
/** De quanto em quanto tempo troca a frase. */
export const TROCA_FRASE_MS = 3000;
