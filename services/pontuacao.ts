/**
 * 🏅 Pontuação do Boraí: do viajante (pontos e nível) e do parceiro (0 a 100).
 * A mesma conta proposta ao motor (GET /viajante/pontuacao e `pontuacao` em /lugares).
 * Enquanto o motor não tiver as rotas, o app conta aqui, com o que sabe no aparelho.
 * Regra que não muda: só avalia quem teve o QR lido, o viajante e o parceiro.
 * Arquivo puro (sem React Native), coberto por __tests__/pontuacao.test.mjs.
 */

export const PONTOS = { reservaCumprida: 20, avaliacao: 10, foto: 5 } as const;

export type Nivel = "explorador" | "viajante" | "desbravador" | "embaixador";
export const NIVEIS: { nivel: Nivel; desde: number }[] = [
    { nivel: "explorador", desde: 0 },
    { nivel: "viajante", desde: 100 },
    { nivel: "desbravador", desde: 300 },
    { nivel: "embaixador", desde: 600 },
];

export type ContaViajante = { reservasCumpridas: number; avaliacoes: number; fotos: number };

export function pontosDoViajante(c: ContaViajante): number {
    return Math.max(0, c.reservasCumpridas) * PONTOS.reservaCumprida + Math.max(0, c.avaliacoes) * PONTOS.avaliacao + Math.max(0, c.fotos) * PONTOS.foto;
}

/** Nível atual, o próximo e quanto falta (0 a 1 da barra). */
export function nivelDe(pontos: number): { nivel: Nivel; proximo: Nivel | null; faltam: number; progresso: number } {
    let i = 0;
    for (let k = 0; k < NIVEIS.length; k++) if (pontos >= NIVEIS[k].desde) i = k;
    const atual = NIVEIS[i];
    const prox = NIVEIS[i + 1];
    if (!prox) return { nivel: atual.nivel, proximo: null, faltam: 0, progresso: 1 };
    return { nivel: atual.nivel, proximo: prox.nivel, faltam: prox.desde - pontos, progresso: (pontos - atual.desde) / (prox.desde - atual.desde) };
}

/**
 * Pontuação do parceiro, de 0 a 100:
 *  - nota média × 12 (até 60);
 *  - rapidez: até 15 min = 25, até 60 = 15, até 4 h = 8, mais = 0; sem dado = 10;
 *  - QRs lidos (visitas comprovadas) ÷ 4, até 15.
 */
export function pontuacaoDoParceiro(p: { nota: number; tempoRespostaMin: number | null | undefined; visitas: number }): number {
    const nota = Math.min(60, Math.max(0, p.nota) * 12);
    const t = p.tempoRespostaMin;
    const rapidez = typeof t !== "number" || t < 0 ? 10 : t <= 15 ? 25 : t <= 60 ? 15 : t <= 240 ? 8 : 0;
    const qrs = Math.min(15, Math.max(0, p.visitas) / 4);
    return Math.round(nota + rapidez + qrs);
}

/** Nota que um parceiro deu ao viajante (só depois do QR lido). */
export type AvaliacaoRecebida = { lugarNome: string; nota: number; texto: string; monthsAgo: number };

const ELOGIOS = [
    "Chegou na hora e foi muito educado. Volte sempre!",
    "Cuidou do espaço como se fosse dele. Hóspede nota 10.",
    "Simpatia do começo ao fim. Foi um prazer receber.",
    "Avisou o horário certinho e respeitou as regras da casa.",
    "Conversa boa e muito respeito com a equipe.",
];

/** Exemplo da demonstração: os parceiros das visitas comprovadas avaliam o viajante. */
export function avaliacoesRecebidasDemo(visitas: { id: string; lugarNome: string }[]): AvaliacaoRecebida[] {
    return visitas.map((v, i) => {
        let h = 0;
        for (const ch of v.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        return { lugarNome: v.lugarNome, nota: h % 5 === 0 ? 4 : 5, texto: ELOGIOS[h % ELOGIOS.length], monthsAgo: i };
    });
}

export function mediaDe(notas: number[]): number | null {
    if (!notas.length) return null;
    return Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 10) / 10;
}
