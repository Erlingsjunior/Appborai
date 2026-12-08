/**
 * 🎨 Desenhos da espera do concierge (react-native-svg, estilo ilustrado e chapado do Boraí).
 *   · Paisagens de 360 × 112 que emendam uma na outra (para correr em loop): cidade, praia, serra e interior.
 *   · Peças soltas que se animam por cima: nuvem, passarinho e sol.
 * Quem anima é o components/EsperaConcierge.tsx.
 */
import React from "react";
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from "react-native-svg";
import type { TemaEspera } from "@/services/concierge/espera";

export const CENA_W = 360;
export const CENA_H = 112;

/** Céu de cada cenário: [alto, baixo]. */
export const CEU: Record<TemaEspera, [string, string]> = {
    cidade: ["#CFE8F2", "#F4FAFC"],
    praia: ["#FFE1A8", "#FFF8EA"],
    serra: ["#D3E2F0", "#F3F7FB"],
    interior: ["#D6EFDB", "#F5FBF6"],
};


export function Cidade() {
    return (
        <G>
            {/* prédios ao fundo */}
            {[0, 34, 70, 118, 160, 214, 262, 300, 334].map((x, i) => (
                <Rect key={x} x={x} y={18 + ((i * 17) % 30)} width={30} height={90} fill="#B9D9E5" />
            ))}
            {/* restaurante com toldo listrado */}
            <Rect x={14} y={52} width={84} height={50} fill="#FBF4EA" />
            <Path d="M10 52 L102 52 L96 64 L16 64 Z" fill="#D64550" />
            {[22, 40, 58, 76].map((x) => (
                <Path key={x} d={`M${x} 52 L${x + 9} 52 L${x + 8} 64 L${x + 1} 64 Z`} fill="#FFFFFF" />
            ))}
            <Rect x={24} y={72} width={26} height={30} rx={2} fill="#7FB8C9" />
            <Rect x={60} y={72} width={28} height={18} rx={2} fill="#F6C86B" opacity={0.85} />
            <Circle cx={56} cy={42} r={9} fill="#FFFFFF" stroke="#D64550" strokeWidth={2} />
            <Line x1={52} y1={37} x2={52} y2={47} stroke="#D64550" strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={60} y1={37} x2={60} y2={47} stroke="#D64550" strokeWidth={1.6} strokeLinecap="round" />
            {/* bar com letreiro de taça */}
            <Rect x={118} y={44} width={64} height={58} fill="#1F4E63" />
            <Path d="M136 54 L164 54 L150 68 Z" fill="none" stroke="#F6C86B" strokeWidth={2.2} strokeLinejoin="round" />
            <Line x1={150} y1={68} x2={150} y2={78} stroke="#F6C86B" strokeWidth={2.2} />
            <Line x1={143} y1={79} x2={157} y2={79} stroke="#F6C86B" strokeWidth={2.2} strokeLinecap="round" />
            <Rect x={140} y={86} width={20} height={16} rx={2} fill="#F6C86B" opacity={0.55} />
            {/* árvore */}
            <Rect x={196} y={80} width={4} height={22} fill="#7A5C3A" />
            <Circle cx={198} cy={74} r={13} fill="#5FAF77" />
            {/* hotel alto */}
            <Rect x={222} y={12} width={70} height={90} fill="#1F6F8B" />
            {[0, 1, 2, 3, 4].map((r) =>
                [0, 1, 2].map((k) => <Rect key={`${r}-${k}`} x={230 + k * 20} y={30 + r * 13} width={12} height={8} rx={1} fill={(r + k) % 3 ? "#CDE7F0" : "#F6C86B"} />),
            )}
            <Circle cx={257} cy={12} r={10} fill="#F6C86B" />
            <SvgText x={257} y={16.5} fontSize={12} fontWeight="800" fill="#1F4E63" textAnchor="middle">
                H
            </SvgText>
            {/* árvore e banca */}
            <Rect x={308} y={82} width={4} height={20} fill="#7A5C3A" />
            <Circle cx={310} cy={76} r={12} fill="#7CC291" />
            <Rect x={326} y={70} width={30} height={32} fill="#FBF4EA" />
            <Path d="M322 70 L360 70 L356 78 L326 78 Z" fill="#2E8B57" />
            {/* rua */}
            <Rect x={0} y={102} width={360} height={10} fill="#94ABB4" />
            {[10, 60, 110, 160, 210, 260, 310].map((x) => (
                <Rect key={x} x={x} y={106} width={24} height={2} rx={1} fill="#FFFFFF" />
            ))}
        </G>
    );
}

export function Praia() {
    return (
        <G>
            {/* mar */}
            <Rect x={0} y={52} width={360} height={28} fill="#4FB3C9" />
            {[0, 60, 120, 180, 240, 300].map((x) => (
                <Path key={x} d={`M${x} 60 q15 -6 30 0 t30 0`} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
            ))}
            {/* barco */}
            <Path d="M250 62 L290 62 L284 70 L256 70 Z" fill="#D64550" />
            <Line x1={270} y1={62} x2={270} y2={36} stroke="#5C3A24" strokeWidth={2} />
            <Path d="M272 38 L288 58 L272 58 Z" fill="#FFFFFF" />
            {/* areia */}
            <Path d="M0 78 Q90 70 180 78 T360 78 L360 112 L0 112 Z" fill="#F3D9A4" />
            {/* guarda-sol vermelho */}
            <Line x1={50} y1={60} x2={50} y2={100} stroke="#7A5C3A" strokeWidth={2.4} />
            <Path d="M22 62 Q50 36 78 62 Z" fill="#D64550" />
            <Path d="M41 62 Q50 40 59 62 Z" fill="#FFFFFF" />
            {/* quiosque */}
            <Rect x={110} y={70} width={52} height={32} fill="#8A5A3B" />
            <Rect x={118} y={78} width={36} height={12} fill="#F6C86B" opacity={0.7} />
            <Polygon points="102,72 136,48 170,72" fill="#C9A25B" />
            {[110, 122, 134, 146, 158].map((x) => (
                <Line key={x} x1={x} y1={72} x2={x + 2} y2={78} stroke="#A88442" strokeWidth={1.5} />
            ))}
            {/* guarda-sol azul */}
            <Line x1={205} y1={66} x2={205} y2={102} stroke="#7A5C3A" strokeWidth={2.4} />
            <Path d="M180 68 Q205 46 230 68 Z" fill="#1F6F8B" />
            <Path d="M197 68 Q205 50 213 68 Z" fill="#FFFFFF" />
            {/* coqueiro */}
            <Path d="M330 104 Q326 80 336 58" fill="none" stroke="#8A5A3B" strokeWidth={4} strokeLinecap="round" />
            <Path d="M336 58 Q318 50 306 60 M336 58 Q352 48 362 58 M336 58 Q330 42 318 40 M336 58 Q346 42 356 42" fill="none" stroke="#2E8B57" strokeWidth={4} strokeLinecap="round" />
        </G>
    );
}

export function Serra() {
    return (
        <G>
            <Polygon points="-20,90 50,20 120,90" fill="#A9BFD2" />
            <Polygon points="90,90 170,12 250,90" fill="#A9BFD2" />
            <Polygon points="220,90 300,24 380,90" fill="#A9BFD2" />
            <Polygon points="20,100 90,38 160,100" fill="#6F8FA9" />
            <Polygon points="74,52 90,38 106,52 98,50 90,56 82,50" fill="#FFFFFF" />
            <Polygon points="200,100 270,34 340,100" fill="#6F8FA9" />
            <Polygon points="254,48 270,34 286,48 278,46 270,52 262,46" fill="#FFFFFF" />
            {/* chão */}
            <Rect x={0} y={96} width={360} height={16} fill="#BFDCC4" />
            <Path d="M0 106 Q60 100 120 106 T240 106 T360 106" fill="none" stroke="#A57F5B" strokeWidth={2} strokeDasharray="6 5" />
            {/* pinheiros */}
            {[14, 36, 118, 238, 330].map((x) => (
                <G key={x}>
                    <Rect x={x - 2} y={88} width={4} height={10} fill="#5C3A24" />
                    <Polygon points={`${x - 12},90 ${x},62 ${x + 12},90`} fill="#2E7D5B" />
                    <Polygon points={`${x - 9},78 ${x},56 ${x + 9},78`} fill="#3C9670" />
                </G>
            ))}
            {/* chalé com fumaça */}
            <Rect x={150} y={70} width={60} height={30} fill="#8A5A3B" />
            <Polygon points="142,72 180,46 218,72" fill="#5C3A24" />
            <Rect x={196} y={48} width={8} height={16} fill="#5C3A24" />
            <Circle cx={202} cy={40} r={4} fill="#FFFFFF" opacity={0.9} />
            <Circle cx={208} cy={32} r={5} fill="#FFFFFF" opacity={0.7} />
            <Circle cx={216} cy={23} r={6} fill="#FFFFFF" opacity={0.5} />
            <Rect x={158} y={78} width={14} height={12} rx={1} fill="#F6C86B" />
            <Rect x={186} y={80} width={14} height={20} rx={1} fill="#C9A25B" />
            {/* placa do café */}
            <Rect x={286} y={76} width={2.5} height={22} fill="#5C3A24" />
            <Rect x={274} y={70} width={28} height={12} rx={3} fill="#FBF4EA" stroke="#8A5A3B" strokeWidth={1.4} />
            <Circle cx={288} cy={76} r={2.6} fill="#8A5A3B" />
        </G>
    );
}

export function Interior() {
    return (
        <G>
            {/* balão */}
            <Ellipse cx={300} cy={28} rx={15} ry={17} fill="#F6C86B" />
            <Path d="M293 14 Q300 28 293 42 M307 14 Q300 28 307 42" fill="none" stroke="#D64550" strokeWidth={4} />
            <Line x1={292} y1={42} x2={296} y2={52} stroke="#7A5C3A" strokeWidth={1} />
            <Line x1={308} y1={42} x2={304} y2={52} stroke="#7A5C3A" strokeWidth={1} />
            <Rect x={295} y={52} width={10} height={7} rx={1} fill="#8A5A3B" />
            {/* morros */}
            <Ellipse cx={80} cy={104} rx={120} ry={46} fill="#9ED3A8" />
            <Ellipse cx={280} cy={108} rx={130} ry={44} fill="#9ED3A8" />
            <Ellipse cx={190} cy={112} rx={140} ry={30} fill="#5FAF77" />
            {/* cachoeira */}
            <Path d="M40 50 L96 50 L104 100 L32 100 Z" fill="#7C8F86" />
            <Rect x={56} y={50} width={22} height={46} fill="#7FD0E3" />
            {[60, 66, 72].map((x) => (
                <Line key={x} x1={x} y1={54} x2={x} y2={92} stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />
            ))}
            <Ellipse cx={67} cy={100} rx={26} ry={6} fill="#4FB3C9" />
            {/* casa da fazenda */}
            <Rect x={170} y={66} width={62} height={34} fill="#C8553D" />
            <Polygon points="162,68 201,44 240,68" fill="#8A3B2C" />
            <Rect x={194} y={80} width={14} height={20} fill="#FBF4EA" />
            <Line x1={194} y1={80} x2={208} y2={100} stroke="#C8553D" strokeWidth={1.4} />
            <Line x1={208} y1={80} x2={194} y2={100} stroke="#C8553D" strokeWidth={1.4} />
            <Rect x={176} y={74} width={12} height={10} fill="#F6C86B" />
            <Rect x={214} y={74} width={12} height={10} fill="#F6C86B" />
            {/* cerca */}
            {[248, 262, 276, 290, 304, 318, 332].map((x) => (
                <Rect key={x} x={x} y={86} width={3} height={16} fill="#FBF4EA" />
            ))}
            <Rect x={246} y={90} width={92} height={2.5} fill="#FBF4EA" />
            <Rect x={246} y={97} width={92} height={2.5} fill="#FBF4EA" />
        </G>
    );
}


export const CENARIO: Record<TemaEspera, () => React.JSX.Element> = { cidade: Cidade, praia: Praia, serra: Serra, interior: Interior };

/** Nuvem fofa (largura 64). */
export function Nuvem({ largura = 64 }: { largura?: number }) {
    return (
        <Svg width={largura} height={largura * 0.5} viewBox="0 0 64 32">
            <Ellipse cx={20} cy={22} rx={16} ry={10} fill="#FFFFFF" />
            <Ellipse cx={36} cy={15} rx={16} ry={13} fill="#FFFFFF" />
            <Ellipse cx={50} cy={22} rx={13} ry={9} fill="#FFFFFF" />
            <Rect x={8} y={22} width={52} height={9} rx={4.5} fill="#FFFFFF" />
        </Svg>
    );
}

/** Uma asa do passarinho (o EsperaConcierge bate as duas). */
export function Asa({ cor = "#1F4E63", lado }: { cor?: string; lado: "esq" | "dir" }) {
    return (
        <Svg width={12} height={8} viewBox="0 0 12 8">
            <Path d={lado === "esq" ? "M12 7 Q6 0 0 3" : "M0 7 Q6 0 12 3"} fill="none" stroke={cor} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
    );
}

/** Raios do sol (giram); o miolo fica por cima, parado. */
export function RaiosDoSol({ tamanho = 56 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 56 56">
            {Array.from({ length: 10 }, (_, k) => {
                const a = (k / 10) * Math.PI * 2;
                return <Line key={k} x1={28 + Math.cos(a) * 17} y1={28 + Math.sin(a) * 17} x2={28 + Math.cos(a) * 26} y2={28 + Math.sin(a) * 26} stroke="#F6BF4F" strokeWidth={3} strokeLinecap="round" />;
            })}
        </Svg>
    );
}

/* ───────────── Figurinhas desenhadas (as que não existem nos ícones) ───────────── */

/** Prancha de surfe em pé na areia. */
export function Prancha({ tamanho = 30 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho * 0.5} height={tamanho} viewBox="0 0 15 30">
            <Path d="M7.5 1 C13 7 13 22 7.5 29 C2 22 2 7 7.5 1 Z" fill="#F6BF4F" stroke="#C6451A" strokeWidth={1} />
            <Path d="M7.5 3 L7.5 27" stroke="#D64550" strokeWidth={2} />
        </Svg>
    );
}

/** Coco verde com canudo. */
export function Coco({ tamanho = 24 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
            <Path d="M14 9 L19 1" stroke="#D64550" strokeWidth={1.8} strokeLinecap="round" />
            <Circle cx={12} cy={15} r={8.5} fill="#5FAF4A" />
            <Ellipse cx={12} cy={9.5} rx={5} ry={2} fill="#F3EBD3" />
            <Path d="M6.5 14 Q7 18 10 20" fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
        </Svg>
    );
}

/** Rede de dormir presa em dois paus. */
export function Rede({ tamanho = 48 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho * 0.5} viewBox="0 0 48 24">
            <Rect x={1} y={2} width={3} height={22} rx={1} fill="#8A5A3B" />
            <Rect x={44} y={2} width={3} height={22} rx={1} fill="#8A5A3B" />
            <Path d="M4 5 Q24 24 44 5" fill="none" stroke="#7A5C3A" strokeWidth={1} />
            <Path d="M7 7 Q24 22 41 7 L41 10 Q24 25 7 10 Z" fill="#D64550" />
            <Path d="M12 11 Q24 20 36 11" fill="none" stroke="#F6BF4F" strokeWidth={1.6} />
        </Svg>
    );
}

/** Ursinho andando (de lado). */
export function Urso({ tamanho = 34 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho * 0.7} viewBox="0 0 34 24">
            <Ellipse cx={15} cy={14} rx={11} ry={7} fill="#7A4B2A" />
            <Circle cx={27} cy={10} r={5.5} fill="#7A4B2A" />
            <Circle cx={25} cy={5} r={2} fill="#7A4B2A" />
            <Ellipse cx={31.5} cy={11.5} rx={2.4} ry={1.8} fill="#C79A6B" />
            <Circle cx={32.6} cy={11} r={0.9} fill="#2B1A10" />
            <Circle cx={28} cy={8.6} r={0.9} fill="#2B1A10" />
            <Rect x={7} y={18} width={4} height={6} rx={2} fill="#6A3F22" />
            <Rect x={19} y={18} width={4} height={6} rx={2} fill="#6A3F22" />
        </Svg>
    );
}

/** Caranguejo. */
export function Caranguejo({ tamanho = 22 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho * 0.7} viewBox="0 0 22 15">
            <Path d="M3 4 Q1 1 4 1 M19 4 Q21 1 18 1" fill="none" stroke="#D64550" strokeWidth={1.6} strokeLinecap="round" />
            <Ellipse cx={11} cy={9} rx={7} ry={4.5} fill="#E4572E" />
            <Path d="M4 11 L1 14 M6 12 L4 15 M18 11 L21 14 M16 12 L18 15" stroke="#D64550" strokeWidth={1.3} strokeLinecap="round" />
            <Circle cx={8.5} cy={4.5} r={1.4} fill="#FFFFFF" />
            <Circle cx={13.5} cy={4.5} r={1.4} fill="#FFFFFF" />
            <Circle cx={8.5} cy={4.5} r={0.7} fill="#1F2933" />
            <Circle cx={13.5} cy={4.5} r={0.7} fill="#1F2933" />
        </Svg>
    );
}

/* ───────────── A turma de cada cenário ───────────── */

/**
 * Como cada figurinha se mexe (devagar, sempre):
 *   boia: sobe e desce · balanca: balança presa no chão · nada: vai e volta na água
 *   pula: quica e gira (bola) · anda / volta: atravessa a cena (para a direita / para a esquerda)
 *   voa: atravessa o céu ondulando · cai: cai do céu (neve) · brilha: cresce e diminui (fogueira)
 */
export type Movimento = "boia" | "balanca" | "nada" | "pula" | "anda" | "volta" | "voa" | "cai" | "brilha";
export type Desenhada = "prancha" | "coco" | "rede" | "urso" | "caranguejo";
export type Figurinha = {
    icone?: string; // nome em MaterialCommunityIcons
    desenho?: Desenhada;
    cor?: string;
    tam: number;
    x: number; // 0 a 1 da largura (para anda/volta/voa, é a fase)
    y: number; // px do topo do palco
    mov: Movimento;
    vel?: number; // 1 = normal
    fase?: number;
    gira?: number; // graus fixos (ex.: avião de lado)
};

export const TURMA: Record<TemaEspera, Figurinha[]> = {
    praia: [
        { icone: "sail-boat", cor: "#1F6F8B", tam: 20, x: 0.6, y: 140, mov: "nada", vel: 0.5 },
        { icone: "shark-fin", cor: "#3E5C6B", tam: 24, x: 0.42, y: 150, mov: "nada" },
        { icone: "lifebuoy", cor: "#E4572E", tam: 20, x: 0.3, y: 154, mov: "boia" },
        { desenho: "prancha", tam: 34, x: 0.05, y: 160, mov: "balanca" },
        { desenho: "rede", tam: 48, x: 0.2, y: 176, mov: "balanca", vel: 0.8 },
        { icone: "volleyball", cor: "#E9A23B", tam: 22, x: 0.46, y: 184, mov: "pula" },
        { desenho: "coco", tam: 24, x: 0.64, y: 182, mov: "boia", fase: 1 },
        { desenho: "caranguejo", tam: 22, x: 0.3, y: 196, mov: "volta", vel: 0.7 },
        { icone: "fish", cor: "#DC8F22", tam: 16, x: 0.15, y: 160, mov: "nada", vel: 1.3, fase: 2 },
    ],
    serra: [
        { icone: "gondola", cor: "#D64550", tam: 22, x: 0.1, y: 58, mov: "anda", vel: 0.4 },
        { icone: "pine-tree", cor: "#2E7D5B", tam: 36, x: 0.04, y: 152, mov: "balanca" },
        { icone: "pine-tree", cor: "#3C9670", tam: 28, x: 0.9, y: 160, mov: "balanca", fase: 1.5 },
        { icone: "owl", cor: "#8A5A3B", tam: 20, x: 0.17, y: 128, mov: "boia" },
        { desenho: "urso", tam: 36, x: 0.2, y: 180, mov: "anda", vel: 0.5 },
        { icone: "rabbit", cor: "#A57F5B", tam: 18, x: 0.6, y: 192, mov: "pula", fase: 1 },
        { icone: "campfire", cor: "#DC5A22", tam: 24, x: 0.76, y: 182, mov: "brilha" },
        { icone: "mushroom", cor: "#C8553D", tam: 16, x: 0.36, y: 196, mov: "balanca", fase: 2 },
        { icone: "snowflake", cor: "#9FC3DA", tam: 14, x: 0.3, y: 0, mov: "cai" },
        { icone: "snowflake", cor: "#B7D3E6", tam: 11, x: 0.68, y: 0, mov: "cai", fase: 1.7 },
    ],
    interior: [
        { icone: "kite", cor: "#D64550", tam: 24, x: 0.16, y: 26, mov: "boia", vel: 0.7 },
        { icone: "butterfly", cor: "#7A3E9D", tam: 18, x: 0.3, y: 96, mov: "voa", vel: 0.8 },
        { icone: "bee", cor: "#E9A23B", tam: 14, x: 0.7, y: 120, mov: "voa", vel: 1.2, fase: 0.5 },
        { icone: "cow", cor: "#3E4A59", tam: 32, x: 0.1, y: 176, mov: "anda", vel: 0.35 },
        { icone: "tractor-variant", cor: "#2E8B57", tam: 28, x: 0.6, y: 184, mov: "volta", vel: 0.45 },
        { icone: "horse", cor: "#8A5A3B", tam: 28, x: 0.78, y: 166, mov: "boia", fase: 1 },
        { icone: "flower", cor: "#E9A23B", tam: 24, x: 0.92, y: 182, mov: "balanca" },
        { icone: "flower-tulip", cor: "#D64550", tam: 20, x: 0.04, y: 186, mov: "balanca", fase: 1.2 },
        { icone: "duck", cor: "#DC8F22", tam: 18, x: 0.16, y: 192, mov: "boia", fase: 2 },
        { icone: "pig", cor: "#E58FA0", tam: 20, x: 0.4, y: 196, mov: "anda", vel: 0.6, fase: 0.5 },
    ],
    cidade: [
        { icone: "airplane", cor: "#0A6E8C", tam: 22, x: 0, y: 24, mov: "voa", vel: 0.5, gira: 90 },
        { icone: "helicopter", cor: "#C8553D", tam: 22, x: 0.1, y: 50, mov: "boia" },
        { icone: "balloon", cor: "#D64550", tam: 20, x: 0.82, y: 70, mov: "boia", fase: 1.3 },
        { icone: "traffic-light", cor: "#3E4A59", tam: 30, x: 0.94, y: 164, mov: "brilha", vel: 0.6 },
        { icone: "taxi", cor: "#E9A23B", tam: 28, x: 0.1, y: 182, mov: "anda", vel: 0.6 },
        { icone: "bus-side", cor: "#0A6E8C", tam: 34, x: 0.5, y: 178, mov: "volta", vel: 0.4 },
        { icone: "bike", cor: "#2E8B57", tam: 22, x: 0.7, y: 192, mov: "anda", vel: 0.8, fase: 0.4 },
        { icone: "bird", cor: "#7D8B99", tam: 16, x: 0.3, y: 196, mov: "pula", fase: 0.6 },
        { icone: "ice-cream", cor: "#E58FA0", tam: 20, x: 0.62, y: 160, mov: "boia", fase: 2 },
        { icone: "dog", cor: "#8A5A3B", tam: 20, x: 0.2, y: 192, mov: "volta", vel: 0.5, fase: 0.3 },
    ],
};

export function DesenhoDaFigurinha({ f }: { f: Figurinha }) {
    switch (f.desenho) {
        case "prancha":
            return <Prancha tamanho={f.tam} />;
        case "coco":
            return <Coco tamanho={f.tam} />;
        case "rede":
            return <Rede tamanho={f.tam} />;
        case "urso":
            return <Urso tamanho={f.tam} />;
        case "caranguejo":
            return <Caranguejo tamanho={f.tam} />;
        default:
            return null;
    }
}
