/**
 * 🏅 Pontuação do Boraí: do viajante (pontos e nível) e do parceiro (0 a 100).
 * A conta existe num lugar só: no motor (PONTUACAO em borai-parceiro.js). O app só mostra
 * o número que vem de GET /viajante/pontuacao e de /lugares. Na demonstração, números fixos.
 * Regra que não muda: só avalia quem teve o QR lido, o viajante e o parceiro.
 * Arquivo puro (sem React Native), coberto por __tests__/pontuacao.test.mjs.
 */

export type Nivel = "novo" | "viajante" | "explorador" | "embaixador";
/** Onde começa cada nível (o mesmo do motor). Serve só para desenhar a barra. */
export const NIVEIS: { nivel: Nivel; desde: number }[] = [
    { nivel: "novo", desde: 0 },
    { nivel: "viajante", desde: 30 },
    { nivel: "explorador", desde: 100 },
    { nivel: "embaixador", desde: 300 },
];

export type AvaliacaoRecebida = { id: string; lugarNome: string; nota: number; texto: string };

export type DetalhesPontuacao = { reservasCumpridas: number; avaliacoesEscritas: number; avaliacoesComFoto: number; faltas: number };

export type PontuacaoViajante = {
    pontos: number;
    nivel: Nivel;
    notaMedia: number | null;
    totalAvaliacoes: number;
    detalhes: DetalhesPontuacao;
    avaliacoesRecebidas: AvaliacaoRecebida[];
    /** o motor disse "Novo" (menos de 3 avaliações) */
    novo?: boolean;
    /** o motor disse que a nota está baixa (abaixo de 4) */
    baixa?: boolean;
    /** texto pronto do motor sobre nota baixa e como melhorar */
    avisoNotaBaixa?: string;
};

/** O que GET /viajante/pontuacao manda. */
export type PontuacaoMotor = {
    pontos?: number;
    nivel?: string;
    notaMedia?: number | null;
    totalAvaliacoes?: number;
    detalhes?: Partial<DetalhesPontuacao>;
    estrelas?: { media?: number | null; total?: number; novo?: boolean; baixa?: boolean };
    avisos?: { tipo?: string; texto?: string }[];
    avaliacoesRecebidas?: { id?: string; pedidoId?: string; lugarId?: string; lugarNome?: string; nota?: number; texto?: string; em?: string }[];
};

const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
const ehNivel = (v: unknown): v is Nivel => NIVEIS.some((x) => x.nivel === v);

/** Do motor para a tela, sem refazer conta nenhuma. */
export function pontuacaoDoMotor(m: PontuacaoMotor): PontuacaoViajante {
    const pontos = Math.max(0, n(m.pontos));
    const d = m.detalhes ?? {};
    return {
        pontos,
        nivel: ehNivel(m.nivel) ? m.nivel : "novo",
        notaMedia: typeof m.estrelas?.media === "number" ? m.estrelas.media : typeof m.notaMedia === "number" ? m.notaMedia : null,
        totalAvaliacoes: n(m.estrelas?.total ?? m.totalAvaliacoes),
        ...(m.estrelas?.novo ? { novo: true } : {}),
        ...(m.estrelas?.baixa ? { baixa: true } : {}),
        ...(() => {
            const a = (m.avisos ?? []).find((x) => x?.tipo === "nota_baixa" && (x.texto ?? "").trim());
            return a ? { avisoNotaBaixa: a.texto!.trim() } : {};
        })(),
        detalhes: { reservasCumpridas: n(d.reservasCumpridas), avaliacoesEscritas: n(d.avaliacoesEscritas), avaliacoesComFoto: n(d.avaliacoesComFoto), faltas: n(d.faltas) },
        avaliacoesRecebidas: (m.avaliacoesRecebidas ?? [])
            .filter((a) => a && a.lugarNome && typeof a.nota === "number")
            .map((a, i) => ({ id: a.id ?? a.pedidoId ?? String(i), lugarNome: a.lugarNome!, nota: a.nota!, texto: (a.texto ?? "").trim() })),
    };
}

/** Próximo nível e quanto da barra está cheio (o nível em si vem do motor). */
export function barraDoNivel(pontos: number, nivel: Nivel): { proximo: Nivel | null; faltam: number; progresso: number } {
    const i = Math.max(0, NIVEIS.findIndex((x) => x.nivel === nivel));
    const atual = NIVEIS[i];
    const prox = NIVEIS[i + 1];
    if (!prox) return { proximo: null, faltam: 0, progresso: 1 };
    const progresso = Math.min(1, Math.max(0, (pontos - atual.desde) / (prox.desde - atual.desde)));
    return { proximo: prox.nivel, faltam: Math.max(0, prox.desde - pontos), progresso };
}

/** Demonstração: números fixos, iguais para todo mundo. */
export const PONTUACAO_DEMO: PontuacaoViajante = {
    pontos: 58,
    nivel: "viajante",
    notaMedia: 4.8,
    totalAvaliacoes: 4,
    detalhes: { reservasCumpridas: 4, avaliacoesEscritas: 3, avaliacoesComFoto: 1, faltas: 0 },
    avaliacoesRecebidas: [
        { id: "d1", lugarNome: "Bistrô Tapera Alta", nota: 5, texto: "Chegou na hora e foi muito educado. Volte sempre!" },
        { id: "d2", lugarNome: "Trilha da Pedra Furada", nota: 5, texto: "Cuidou do espaço como se fosse dele. Hóspede nota 10." },
        { id: "d3", lugarNome: "Café do Largo", nota: 4, texto: "Avisou o horário certinho e respeitou as regras da casa." },
        { id: "d4", lugarNome: "Ateliê Barro Vivo", nota: 5, texto: "Conversa boa e muito respeito com a equipe." },
    ],
};

/** Pontuação do parceiro na demonstração: um número fixo por lugar (de 72 a 97). */
export function pontosDoParceiroDemo(id: string): number {
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return 72 + (h % 26);
}
