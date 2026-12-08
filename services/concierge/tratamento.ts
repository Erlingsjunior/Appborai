/**
 * 🛎️ Como o concierge trata a pessoa ("senhor", "milady"…) e a fala de chegada ao tocar o sino.
 * Nunca adivinha pelo nome ou pela foto: a pessoa escolhe na primeira vez. Sem escolha, fala neutra.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */

/** O que vai para o motor no campo `treatment`. "" = sem tratamento. */
export type Tratamento = "senhor" | "senhora" | "milady" | "milorde" | "nome" | "";
export const TRATAMENTOS: Exclude<Tratamento, "">[] = ["senhor", "senhora", "milady", "milorde", "nome"];

/**
 * Como o tratamento entra na frase: ", senhor", ", Ana" ou nada.
 * `palavras` são as formas na língua do app (senhor/sir/señor…); "nome" usa o primeiro nome.
 * `comNome`: título e nome juntos (", milorde Erling"), quando a pessoa escolhe os dois.
 */
export function vocativo(tr: Tratamento | null | undefined, palavras: Partial<Record<Tratamento, string>>, nome?: string, comNome = false): string {
    if (!tr) return "";
    const primeiro = (nome ?? "").trim().split(/\s+/)[0] ?? "";
    if (tr === "nome") return primeiro ? `, ${primeiro}` : "";
    const p = palavras[tr];
    if (!p) return "";
    return comNome && primeiro ? `, ${p} ${primeiro}` : `, ${p}`;
}

/** Sorteia uma fala de chegada da lista local e põe o tratamento no lugar de {trat}. */
export function falaDeChegada(falas: string[], trat: string, sorteio: number = Math.random()): string {
    if (!falas.length) return "";
    const fala = falas[Math.min(falas.length - 1, Math.floor(sorteio * falas.length))];
    return fala.replace(/\{trat\}/g, trat);
}

/** A pessoa tocou num dos chips da pergunta "como prefere que eu o(a) trate?". */
export function tratamentoDaResposta(texto: string, rotulos: Record<Exclude<Tratamento, "">, string>): Exclude<Tratamento, ""> | null {
    const limpo = texto.trim().toLowerCase();
    return TRATAMENTOS.find((k) => rotulos[k].trim().toLowerCase() === limpo) ?? null;
}
