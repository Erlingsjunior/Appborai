/**
 * 🛎️ Enquanto o concierge busca: a viagem dele, em traço azul fino, em looping de ~8 s.
 *   1. o sino toca · 2. sai de mala · 3. táxi · 4. avião · 5. balões nos lugares · 6. volta à sala
 * Só desenho vetorial (react-native-svg), sem vídeo. Some quando a resposta chega (quem chama tira da tela).
 * Modo calmo do aparelho (menos movimento): só o quadro 6, parado, com a frase.
 * O relógio é um setInterval (como na apresentação), que roda mesmo com a aba escondida no navegador.
 */
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { QUADROS_ESPERA, quadroNoTempo, type QuadroEspera } from "@/services/concierge/panorama";

const c = theme.colors;
const AZUL = c.primary;
const W = 240;
const H = 112;
const TRACO = { stroke: AZUL, strokeWidth: 1.6, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Pessoinha de traço, com mala; `passo` mexe as pernas. */
function Concierge({ x, y, passo = 0, mala = true }: { x: number; y: number; passo?: number; mala?: boolean }) {
    const perna = Math.sin(passo * Math.PI * 2) * 5;
    return (
        <G>
            <Circle cx={x} cy={y - 30} r={5} {...TRACO} />
            {/* quepe do concierge */}
            <Line x1={x - 5} y1={y - 35} x2={x + 6} y2={y - 35} {...TRACO} />
            <Line x1={x} y1={y - 25} x2={x} y2={y - 10} {...TRACO} />
            <Line x1={x} y1={y - 10} x2={x - perna} y2={y} {...TRACO} />
            <Line x1={x} y1={y - 10} x2={x + perna} y2={y} {...TRACO} />
            <Line x1={x} y1={y - 21} x2={x + 8} y2={y - 14} {...TRACO} />
            {mala ? <Rect x={x + 6} y={y - 14} width={10} height={8} rx={1.5} {...TRACO} /> : null}
        </G>
    );
}

function Balao({ x, y, texto, visivel }: { x: number; y: number; texto: string; visivel: boolean }) {
    if (!visivel) return null;
    const w = Math.max(30, texto.length * 5.6 + 10);
    return (
        <G>
            <Rect x={x - w / 2} y={y - 14} width={w} height={14} rx={7} {...TRACO} fill="#fff" />
            <Path d={`M${x - 3} ${y} L${x} ${y + 4} L${x + 3} ${y}`} {...TRACO} fill="#fff" />
            <SvgText x={x} y={y - 4} fontSize={8.5} fill={c.primaryDark} textAnchor="middle" fontWeight="600">
                {texto}
            </SvgText>
        </G>
    );
}

/** Balcão da sala de atendimento com o sino em cima. */
function Balcao({ sino = true }: { sino?: boolean }) {
    return (
        <G>
            <Line x1={20} y1={92} x2={220} y2={92} {...TRACO} />
            <Rect x={84} y={70} width={72} height={22} rx={2} {...TRACO} />
            {sino ? (
                <G>
                    <Path d="M108 70 Q108 58 120 57 Q132 58 132 70 Z" {...TRACO} />
                    <Circle cx={120} cy={55} r={1.8} {...TRACO} />
                </G>
            ) : null}
        </G>
    );
}

function Quadro({ q, p, falas }: { q: QuadroEspera; p: number; falas: { vaga: string; livre: string; valor: string; taxi: string } }) {
    switch (q) {
        case "sino": {
            const onda = p < 0.6;
            return (
                <G>
                    <Balcao />
                    {onda ? (
                        <G opacity={1 - p}>
                            <Path d="M100 52 Q96 46 100 40" {...TRACO} />
                            <Path d="M140 52 Q144 46 140 40" {...TRACO} />
                            <Path d="M94 54 Q88 44 94 34" {...TRACO} />
                            <Path d="M146 54 Q152 44 146 34" {...TRACO} />
                        </G>
                    ) : null}
                    <SvgText x={160} y={40} fontSize={11} fill={AZUL} fontWeight="700" opacity={onda ? 1 : 0.4}>
                        plim!
                    </SvgText>
                </G>
            );
        }
        case "sai":
            return (
                <G>
                    <Line x1={20} y1={92} x2={220} y2={92} {...TRACO} />
                    {/* porta da sala */}
                    <Rect x={40} y={44} width={30} height={48} rx={2} {...TRACO} />
                    <Circle cx={64} cy={70} r={1.5} {...TRACO} />
                    <Concierge x={82 + p * 90} y={92} passo={p * 3} />
                </G>
            );
        case "taxi": {
            const x = 20 + p * 150;
            return (
                <G>
                    <Line x1={10} y1={92} x2={230} y2={92} {...TRACO} />
                    <Line x1={20} y1={100} x2={40} y2={100} {...TRACO} strokeDasharray="4 6" />
                    <Line x1={120} y1={100} x2={160} y2={100} {...TRACO} strokeDasharray="4 6" />
                    <G>
                        <Path d={`M${x} 84 L${x + 6} 72 L${x + 40} 72 L${x + 50} 80 L${x + 58} 82 L${x + 58} 88 L${x} 88 Z`} {...TRACO} />
                        <Line x1={x + 24} y1={72} x2={x + 24} y2={84} {...TRACO} />
                        <Rect x={x + 16} y={64} width={18} height={8} rx={2} {...TRACO} />
                        <SvgText x={x + 25} y={70.5} fontSize={5.5} fill={AZUL} textAnchor="middle" fontWeight="700">
                            {falas.taxi}
                        </SvgText>
                        <Circle cx={x + 12} cy={89} r={5} {...TRACO} fill="#fff" />
                        <Circle cx={x + 46} cy={89} r={5} {...TRACO} fill="#fff" />
                    </G>
                </G>
            );
        }
        case "aviao": {
            const x = 10 + p * 180;
            const y = 78 - p * 40;
            return (
                <G>
                    <Path d="M30 40 Q36 32 44 36 Q50 28 58 34 Q66 34 64 40 Z" {...TRACO} />
                    <Path d="M170 70 Q176 62 184 66 Q190 58 198 64 Q206 64 204 70 Z" {...TRACO} />
                    <Line x1={x - 50} y1={y + 16} x2={x - 6} y2={y + 4} {...TRACO} strokeDasharray="3 5" />
                    <G>
                        <Path d={`M${x} ${y} L${x + 34} ${y - 8} Q${x + 42} ${y - 9} ${x + 40} ${y - 4} L${x + 6} ${y + 6} Z`} {...TRACO} />
                        <Path d={`M${x + 16} ${y - 3} L${x + 10} ${y - 16} L${x + 16} ${y - 17} L${x + 26} ${y - 5}`} {...TRACO} />
                        <Path d={`M${x + 4} ${y + 1} L${x - 2} ${y - 8} L${x + 2} ${y - 9} L${x + 9} ${y - 1}`} {...TRACO} />
                    </G>
                </G>
            );
        }
        case "baloes":
            return (
                <G>
                    <Line x1={10} y1={92} x2={230} y2={92} {...TRACO} />
                    {/* três lugares: pousada, restaurante, barco */}
                    <Path d="M30 92 L30 70 L48 58 L66 70 L66 92" {...TRACO} />
                    <Rect x={43} y={78} width={10} height={14} {...TRACO} />
                    <Path d="M100 92 L100 66 L140 66 L140 92 M96 66 L120 54 L144 66" {...TRACO} />
                    <Path d="M176 88 L216 88 L208 96 L184 96 Z M196 88 L196 62 L212 82 L196 82" {...TRACO} />
                    <Concierge x={86} y={92} mala={false} />
                    <Balao x={48} y={50} texto={falas.vaga} visivel={p > 0.1} />
                    <Balao x={120} y={46} texto={falas.livre} visivel={p > 0.4} />
                    <Balao x={196} y={54} texto={falas.valor} visivel={p > 0.7} />
                </G>
            );
        case "volta":
        default:
            return (
                <G>
                    <Balcao sino={false} />
                    <Concierge x={120} y={70} mala={false} />
                    {/* o panorama na mão, com as linhas das etapas */}
                    <Rect x={134} y={36} width={34} height={26} rx={3} {...TRACO} fill="#fff" />
                    <Line x1={139} y1={44} x2={162} y2={44} {...TRACO} />
                    <Line x1={139} y1={50} x2={158} y2={50} {...TRACO} />
                    <Line x1={139} y1={56} x2={160} y2={56} {...TRACO} />
                    <Path d="M98 70 Q98 60 106 59 Q114 60 114 70 Z" {...TRACO} />
                </G>
            );
    }
}

/** Lê o "menos movimento" do aparelho e acompanha a troca. */
export function useMovimentoReduzido(): boolean {
    const [calmo, setCalmo] = useState(false);
    useEffect(() => {
        let vivo = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((r) => vivo && setCalmo(!!r))
            .catch(() => {});
        const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (r) => setCalmo(!!r));
        return () => {
            vivo = false;
            sub?.remove?.();
        };
    }, []);
    return calmo;
}

export function EsperaConcierge({ calmoForcado }: { calmoForcado?: boolean }) {
    const { t } = useI18n();
    const calmoDoAparelho = useMovimentoReduzido();
    const calmo = calmoForcado ?? calmoDoAparelho;
    const [ms, setMs] = useState(0);

    useEffect(() => {
        if (calmo) return;
        const inicio = Date.now();
        const id = setInterval(() => setMs(Date.now() - inicio), 50);
        return () => clearInterval(id);
    }, [calmo]);

    const agora = calmo ? { i: QUADROS_ESPERA.length - 1, quadro: "volta" as const, p: 1 } : quadroNoTempo(ms);
    const frase = calmo ? t("concierge.espera.calmo") : t(`concierge.espera.q${agora.i}`);
    const falas = { vaga: t("concierge.espera.vaga"), livre: t("concierge.espera.livre"), valor: t("concierge.espera.valor"), taxi: t("concierge.espera.taxi") };

    return (
        <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={t("concierge.espera.calmo")}>
            <View accessible={false} importantForAccessibility="no-hide-descendants">
                <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
                    <Quadro q={agora.quadro} p={agora.p} falas={falas} />
                </Svg>
            </View>
            <Text style={styles.frase}>{frase}</Text>
            {calmo ? null : (
                <View style={styles.pontos}>
                    {QUADROS_ESPERA.map((q, i) => (
                        <View key={q} style={[styles.ponto, i === agora.i && styles.pontoOn]} />
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    box: { alignSelf: "stretch", backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.primarySoft, paddingVertical: 12, paddingHorizontal: 12, gap: 6, alignItems: "center" },
    frase: { fontSize: 14, fontWeight: "600", color: c.primaryDark, textAlign: "center" },
    pontos: { flexDirection: "row", gap: 5 },
    ponto: { width: 5, height: 5, borderRadius: 3, backgroundColor: c.primarySoft },
    pontoOn: { backgroundColor: AZUL, width: 14 },
});
