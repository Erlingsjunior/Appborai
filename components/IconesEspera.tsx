/**
 * 🎨 Ícones do plop da espera do concierge.
 * O ciclo começa sempre com sino → aperto de mãos → dinheiro e segue com a turma do pedido
 * (praia, serra, interior, negócios ou cidade). Quem anima é o components/EsperaConcierge.tsx.
 * A maioria vem do MaterialCommunityIcons; o que não existe lá é desenhado aqui (react-native-svg).
 */
import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { Sino } from "@/components/Brand/Sino";
import type { TemaEspera } from "@/services/concierge/espera";

/** Prancha de surfe em ícone de linha (minimalista): bico apontado, rabeta em V, linha do meio e quilha. */
export function Prancha({ tamanho = 44, cor = "#1F8FB0" }: { tamanho?: number; cor?: string }) {
    return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 48 48" fill="none" stroke={cor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <G transform="rotate(-45 24 24)">
                <Path d="M45 24 C36 14.5 15 15 4 19.5 L8 24 L4 28.5 C15 33 36 33.5 45 24 Z" />
                <Path d="M22 24 L39 24" />
                <Path d="M11 24 C12.5 21 15.5 20.5 17.5 22" />
            </G>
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

type Desenhada = "sino" | "prancha" | "coco" | "rede" | "urso" | "caranguejo";
export type IconePlop = { icone?: keyof typeof MaterialCommunityIcons.glyphMap; desenho?: Desenhada; cor: string };

/** O começo de todo ciclo: o sino do concierge, o aperto de mãos e o dinheiro. */
export const COMECO: IconePlop[] = [
    { desenho: "sino", cor: "#0A6E8C" },
    { icone: "handshake", cor: "#0B7A5A" },
    { icone: "cash-multiple", cor: "#2E8B57" },
];

/** A turma de cada pedido, depois do começo; e volta ao sino. */
export const TURMA_DO_PLOP: Record<TemaEspera, IconePlop[]> = {
    praia: [
        { desenho: "prancha", cor: "#1F8FB0" },
        { icone: "volleyball", cor: "#E9A23B" },
        { icone: "shark-fin", cor: "#3E5C6B" },
        { icone: "umbrella-beach", cor: "#D64550" },
        { desenho: "coco", cor: "#5FAF4A" },
        { desenho: "rede", cor: "#D64550" },
        { desenho: "caranguejo", cor: "#E4572E" },
        { icone: "lifebuoy", cor: "#E4572E" },
        { icone: "palm-tree", cor: "#2E8B57" },
        { icone: "sail-boat", cor: "#1F6F8B" },
    ],
    serra: [
        { icone: "pine-tree", cor: "#2E7D5B" },
        { desenho: "urso", cor: "#7A4B2A" },
        { icone: "campfire", cor: "#DC5A22" },
        { icone: "gondola", cor: "#D64550" },
        { icone: "owl", cor: "#8A5A3B" },
        { icone: "snowflake", cor: "#4F8FB8" },
        { icone: "coffee", cor: "#8A5A3B" },
        { icone: "rabbit", cor: "#A57F5B" },
        { icone: "mushroom", cor: "#C8553D" },
        { icone: "tent", cor: "#DC8F22" },
    ],
    interior: [
        { icone: "cow", cor: "#3E4A59" },
        { icone: "horse", cor: "#8A5A3B" },
        { icone: "tractor-variant", cor: "#2E8B57" },
        { icone: "flower", cor: "#E9A23B" },
        { icone: "butterfly", cor: "#7A3E9D" },
        { icone: "duck", cor: "#DC8F22" },
        { icone: "pig", cor: "#D9708A" },
        { icone: "barn", cor: "#C8553D" },
        { icone: "bee", cor: "#C98A10" },
        { icone: "kite", cor: "#D64550" },
    ],
    negocios: [
        { icone: "briefcase", cor: "#2F6FA8" },
        { icone: "laptop", cor: "#3E4A59" },
        { icone: "presentation", cor: "#0A6E8C" },
        { icone: "calendar-check", cor: "#2E8B57" },
        { icone: "coffee", cor: "#8A5A3B" },
        { icone: "office-building", cor: "#2F6FA8" },
        { icone: "chart-line", cor: "#C6451A" },
        { icone: "wifi", cor: "#0A6E8C" },
        { icone: "tie", cor: "#8E2C48" },
        { icone: "file-sign", cor: "#3E4A59" },
    ],
    cidade: [
        { icone: "taxi", cor: "#D99A1E" },
        { icone: "bus-side", cor: "#0A6E8C" },
        { icone: "traffic-light", cor: "#3E4A59" },
        { icone: "airplane", cor: "#0A6E8C" },
        { icone: "silverware-fork-knife", cor: "#C8553D" },
        { icone: "glass-wine", cor: "#8E2C48" },
        { icone: "bed-king", cor: "#1F6F8B" },
        { icone: "helicopter", cor: "#C8553D" },
        { icone: "bike", cor: "#2E8B57" },
        { icone: "ice-cream", cor: "#D9708A" },
    ],
};

/** Malha do fundo (sininhos do Boraí na diagonal): [cor do fundo, cor dos sininhos], bem clarinhos. */
export const MALHA: Record<TemaEspera, [string, string]> = {
    praia: ["#FFF6DD", "#E9A23B"],
    serra: ["#E9F5EC", "#2E7D5B"],
    interior: ["#F1F6E3", "#7A8F2E"],
    negocios: ["#E8F1FA", "#2F6FA8"],
    cidade: ["#EFF1F3", "#6B7480"],
};

/** A sequência inteira do plop para um pedido. */
export function cicloDoPlop(tema: TemaEspera): IconePlop[] {
    return [...COMECO, ...TURMA_DO_PLOP[tema]];
}

export function DesenhoDoPlop({ i, tamanho }: { i: IconePlop; tamanho: number }) {
    switch (i.desenho) {
        case "sino":
            return <Sino size={tamanho} color={i.cor} strokeWidth={2.2} />;
        case "prancha":
            return <Prancha tamanho={tamanho * 1.1} cor={i.cor} />;
        case "coco":
            return <Coco tamanho={tamanho * 0.9} />;
        case "rede":
            return <Rede tamanho={tamanho * 1.2} />;
        case "urso":
            return <Urso tamanho={tamanho * 1.1} />;
        case "caranguejo":
            return <Caranguejo tamanho={tamanho} />;
        default:
            return <MaterialCommunityIcons name={i.icone ?? "bell"} size={tamanho} color={i.cor} />;
    }
}
