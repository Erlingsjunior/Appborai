/**
 * ✨ Verbos do título do Início ("Já decidiu o que vai {verbo} hoje?").
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */

/** Divide a pergunta no lugar do verbo: { antes, depois }. Sem {verbo}, tudo fica em "antes". */
export function dividirPergunta(pergunta: string): { antes: string; depois: string } {
    const [antes, depois = ""] = pergunta.split("{verbo}");
    return { antes: antes.trim(), depois: depois.trim() };
}

/** Próximo verbo da lista; depois do último (reservar), volta ao começo. */
export function proximoVerbo(i: number, total: number): number {
    return total > 0 ? (i + 1) % total : 0;
}
