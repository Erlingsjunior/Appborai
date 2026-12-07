/**
 * 👋 Apresentação (as telas de deslizar da primeira abertura). Arquivo puro para os testes rodarem no Node.
 */

/** Quantas telas tem a apresentação (as chaves de texto ficam em apresentacao.telas.0 … 5). */
export const TOTAL_TELAS = 6;

/**
 * Desenho de QR Code só para ilustrar (não é lido por câmera): grade n×n com os 3 quadrados de canto
 * e o miolo sorteado de forma fixa pelo texto (o mesmo texto dá sempre o mesmo desenho).
 */
export function desenhoDeQr(texto: string, n = 21): boolean[][] {
    let h = 2166136261;
    for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const sorteio = () => {
        h ^= h << 13;
        h ^= h >>> 17;
        h ^= h << 5;
        h >>>= 0;
        return h % 100 < 48;
    };
    const canto = (r: number, c: number) => {
        for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
            const y = r - r0;
            const x = c - c0;
            if (y >= -1 && y <= 7 && x >= -1 && x <= 7) {
                if (y < 0 || y > 6 || x < 0 || x > 6) return false; // respiro em volta
                return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4);
            }
        }
        return null;
    };
    return Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => {
            const k = canto(r, c);
            return k === null ? sorteio() : k;
        }),
    );
}

/** Para onde ir quando a apresentação termina (ou a pessoa pula). */
export function destinoDaApresentacao(dePerfil: boolean, logado: boolean): "voltar" | "/inicio" | "/entrada" {
    if (dePerfil) return "voltar";
    return logado ? "/inicio" : "/entrada";
}
