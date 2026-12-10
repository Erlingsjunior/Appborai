/**
 * 👋 Apresentação (as telas de deslizar da primeira abertura). Arquivo puro para os testes rodarem no Node.
 */

/** Quantas telas tem a apresentação: os 6 atos de "Como funciona o Boraí" do appborai.com (textos em apresentacao.atos.0 … 5). */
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
    // entrar é opcional: a pessoa vê o app primeiro e cria a conta quando quiser
    void logado;
    return "/inicio";
}

/* ───────────── a cena "Como funciona o Boraí" (a mesma do site, adaptada ao app) ───────────── */

/** Quanto dura cada ato, em segundos (como no site: 7,5 · 8 · 6,5 · 9,5 · 7 · 11,5, um pouco mais curtos no celular). */
export const DURACAO_ATOS = [4, 8, 4.5, 7.5, 4.5, 10.5] as const;

/** Os lugares (fictícios) do panorama, na ordem do site. O 1º de cada grupo é o escolhido no ato 4. */
export const PANORAMA = [
    { grupo: 1, nome: "Pousada Pinheirinho Bravo", cidade: "Ubatuba", nota: "4,3", preco: 570, escolhido: true },
    { grupo: 1, nome: "Pousada Tiê-Sangue", cidade: "Caraguatatuba", nota: "4,6", preco: 490, escolhido: false },
    { grupo: 2, nome: "Cozinha Caiçara Água Fria", cidade: "Ubatuba", nota: "4,5", preco: 125, escolhido: true },
    { grupo: 2, nome: "Quiosque Brisa de Março", cidade: "Caraguatatuba", nota: "4,6", preco: 140, escolhido: false },
    { grupo: 3, nome: "Escola de Surf Juçara do Morro", cidade: "Ubatuba", nota: "4,4", preco: 150, escolhido: true },
    { grupo: 3, nome: "Escola de Surf Araucária Torta", cidade: "Ubatuba", nota: "4,6", preco: 165, escolhido: false },
    { grupo: 3, nome: "Remada Maré de Lua", cidade: "Caraguatatuba", nota: "4,4", preco: 95, escolhido: false },
] as const;

export const ESCOLHIDOS = PANORAMA.filter((l) => l.escolhido);

/** Cada bolinha da rede vale 3 lugares: 22 bolinhas = os 66 lugares consultados do site. */
export const LUGARES_POR_PONTO = 3;

export type No = { x: number; y: number; ida: number; volta: number; cheio: boolean; esc: number };

function rnd(i: number) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * A rede do ato 2: o concierge no meio (cx, cy em 0…1) e os lugares em espiral em volta.
 * Os 3 escolhidos ficam em lugares fixos para o balão caber na tela do celular.
 * ida = quando a pergunta chega; volta = quando a resposta sai (os escolhidos respondem na hora).
 */
export function redeDoAto2(n = 22): { cx: number; cy: number; nos: No[] } {
    const cx = 0.42;
    const cy = 0.5;
    const fixos: [number, number][] = [
        [0.12, 0.36],
        [0.88, 0.8],
        [0.16, 0.92],
    ];
    const nos: No[] = [];
    let e = 0;
    for (let i = 0; i < n; i++) {
        const ida = 0.4 + i * 0.09;
        const esc = i % 7 === 2 && e < 3 ? e++ : -1;
        let x: number;
        let y: number;
        if (esc >= 0) [x, y] = fixos[esc];
        else {
            const f = Math.sqrt((i + 0.6) / n);
            const ang = i * 2.39996 + 0.5;
            const r = 0.3 + 0.7 * f;
            x = cx + Math.cos(ang) * 0.44 * r;
            y = cy + Math.sin(ang) * 0.42 * r;
        }
        const rapido = esc >= 0 || rnd(i + 11) < 0.34;
        nos.push({ x, y, ida, esc, cheio: esc < 0 && rnd(i + 7) < 0.2, volta: ida + 0.6 + (rapido ? 0.4 + rnd(i + 3) * 0.3 : 1.1 + rnd(i + 3) * 1.6) });
    }
    return { cx, cy, nos };
}

/** Os números do painel no ato 2 (como no site: perguntas = lugares × 3, vaga, valor e horário). */
export function contagemDoAto2(nos: No[], t: number): { lugares: number; perguntas: number; respostas: number } {
    let lug = 0;
    let resp = 0;
    for (const n of nos) {
        if (t >= n.ida + 0.6) lug++;
        if (t >= n.volta + 0.6) resp++;
    }
    const lugares = lug * LUGARES_POR_PONTO;
    return { lugares, perguntas: lugares * 3, respostas: resp * LUGARES_POR_PONTO * 3 };
}
