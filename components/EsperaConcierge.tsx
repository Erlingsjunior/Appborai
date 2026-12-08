/**
 * 🛎️ Enquanto o concierge procura: uma cena ilustrada, em looping (~6 s), no jeito dos apps de viagem.
 *   1. o sino dourado toca · 2. ele vai para o canto e a lupa entra
 *   3. a lupa passeia pela rua, que corre por baixo · 4. os achados aparecem, um por um
 * O cenário muda com o pedido: cidade, praia, serra ou interior (services/concierge/espera.ts).
 * Um só relógio animado no aparelho (Animated com native driver); a frase troca junto com a cena.
 * Modo calmo do aparelho (menos movimento): a cena parada, com a frase.
 */
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { CENAS_ESPERA, CICLO_ESPERA_MS, cenaNoCiclo, temaDaEspera, type TemaEspera } from "@/services/concierge/espera";

const c = theme.colors;
const ALTURA = 176;
const CENA_W = 360;
const CENA_H = 112;

const CEU: Record<TemaEspera, [string, string]> = {
    cidade: ["#D7ECF4", "#F4FAFC"],
    praia: ["#FFE7B8", "#FFF8EA"],
    serra: ["#D9E6F2", "#F3F7FB"],
    interior: ["#DDF1E1", "#F5FBF6"],
};

const ACHADOS: Record<TemaEspera, { icon: keyof typeof Ionicons.glyphMap; cor: string }[]> = {
    cidade: [
        { icon: "restaurant", cor: "#D64550" },
        { icon: "wine", cor: "#7A3E9D" },
        { icon: "bed", cor: "#1F6F8B" },
    ],
    praia: [
        { icon: "umbrella", cor: "#D64550" },
        { icon: "boat", cor: "#1F6F8B" },
        { icon: "fish", cor: "#DC8F22" },
    ],
    serra: [
        { icon: "cafe", cor: "#8A5A3B" },
        { icon: "bonfire", cor: "#DC5A22" },
        { icon: "bed", cor: "#1F6F8B" },
    ],
    interior: [
        { icon: "water", cor: "#1F8FB0" },
        { icon: "leaf", cor: "#2E8B57" },
        { icon: "home", cor: "#C8553D" },
    ],
};

/* ───────────── Cenários (360 × 112, desenhados para emendar um no outro) ───────────── */

function Cidade() {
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

function Praia() {
    return (
        <G>
            <Circle cx={300} cy={26} r={16} fill="#F6C86B" />
            <Circle cx={300} cy={26} r={22} fill="#F6C86B" opacity={0.25} />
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

function Serra() {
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

function Interior() {
    return (
        <G>
            <Circle cx={40} cy={24} r={13} fill="#F6C86B" />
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

const CENARIO: Record<TemaEspera, () => React.JSX.Element> = { cidade: Cidade, praia: Praia, serra: Serra, interior: Interior };

/* ───────────── Personagens: o sino e a lupa ───────────── */

function Sino({ tamanho = 64 }: { tamanho?: number }) {
    return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 64 64">
            <Defs>
                <LinearGradient id="ouro" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#FBD98A" />
                    <Stop offset="1" stopColor="#D8891C" />
                </LinearGradient>
            </Defs>
            <Circle cx={32} cy={32} r={31} fill="#FFFFFF" />
            <Circle cx={32} cy={13.5} r={3.2} fill="#B9792A" />
            <Path d="M14 42 Q14 18 32 17 Q50 18 50 42 Z" fill="url(#ouro)" />
            <Path d="M20 36 Q21 24 30 22" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.75} />
            <Rect x={9} y={42} width={46} height={7} rx={3.5} fill="#B9792A" />
        </Svg>
    );
}

function Lupa() {
    return (
        <Svg width={66} height={66} viewBox="0 0 66 66">
            <Line x1={40} y1={40} x2={58} y2={58} stroke="#1F4E63" strokeWidth={9} strokeLinecap="round" />
            <Circle cx={27} cy={27} r={20} fill="#FFFFFF" fillOpacity={0.45} stroke={c.primary} strokeWidth={6} />
            <Path d="M15 22 Q18 14 26 12" fill="none" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
    );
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

export function EsperaConcierge({ pedido, regiao, calmoForcado }: { pedido?: string; regiao?: string; calmoForcado?: boolean }) {
    const { t } = useI18n();
    const calmoDoAparelho = useMovimentoReduzido();
    const calmo = calmoForcado ?? calmoDoAparelho;
    const tema = temaDaEspera(pedido, regiao);
    const Cenario = CENARIO[tema];
    const [w, setW] = useState(0);
    const [cena, setCena] = useState(0);
    const tempo = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (calmo || !w) return;
        tempo.setValue(0);
        const anim = Animated.loop(Animated.timing(tempo, { toValue: 1, duration: CICLO_ESPERA_MS, easing: Easing.linear, useNativeDriver: true }));
        anim.start();
        const inicio = Date.now();
        const id = setInterval(() => setCena(cenaNoCiclo(((Date.now() - inicio) % CICLO_ESPERA_MS) / CICLO_ESPERA_MS)), 150);
        return () => {
            anim.stop();
            clearInterval(id);
        };
    }, [calmo, w, tempo]);

    const ate = CENAS_ESPERA.map((x) => x.ate); // [0.2, 0.3, 0.7, 1]
    const meio = w / 2;
    const canto = -(meio - 38);
    const i = (input: number[], output: number[] | string[]) => tempo.interpolate({ inputRange: input, outputRange: output as number[], extrapolate: "clamp" });

    // Sino: balança, vai para o canto e encolhe; volta ao centro no fim do ciclo.
    const sinoGira = i([0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18, ate[0]], ["0deg", "-18deg", "16deg", "-13deg", "10deg", "-6deg", "3deg", "0deg"] as unknown as number[]);
    const sinoX = i([0, ate[0], ate[1], 0.93, 1], [0, 0, canto, canto, 0]);
    const sinoY = i([0, ate[0], ate[1], 0.93, 1], [0, 0, -14, -14, 0]);
    const sinoEscala = i([0, ate[0], ate[1], 0.93, 1], [1, 1, 0.6, 0.6, 1]);
    const ondaOpac = i([0, 0.02, 0.16, ate[0]], [0, 1, 0.8, 0]);
    const ondaEscala = i([0, ate[0]], [0.85, 1.5]);
    // Rua: parada no começo, corre por baixo enquanto a lupa procura.
    const ruaX = i([0, ate[1], ate[2], 1], [0, 0, -CENA_W, -CENA_W]);
    // Lupa: entra pela direita, vai e vem pela rua, para no meio e sai.
    // Lupa: entra pela direita, vai e vem pela rua e sai pela direita quando os achados aparecem.
    const lupaX = i([0, ate[0], ate[1], 0.4, 0.5, 0.6, ate[2], ate[2] + 0.08, 1], [w + 10, w + 10, w * 0.62, w * 0.22, w * 0.58, w * 0.28, w * 0.5, w + 10, w + 10]);
    const lupaY = i([ate[1], 0.36, 0.44, 0.52, 0.6, ate[2]], [0, -8, 4, -6, 6, 0]);
    const lupaGira = i([ate[1], 0.4, 0.5, 0.6, ate[2]], ["0deg", "-10deg", "8deg", "-8deg", "0deg"] as unknown as number[]);
    // Achados: um de cada vez, com um pulinho; somem no fim.
    const achados = ACHADOS[tema].map((_, k) => {
        const a = ate[2] + 0.02 + k * 0.05;
        return { escala: i([0, a, a + 0.03, a + 0.05, 0.95, 1], [0, 0, 1.25, 1, 1, 0]) };
    });

    const frase = calmo ? t("concierge.espera.calmo") : t(`concierge.espera.${tema}.${CENAS_ESPERA[cena]?.chave ?? "sino"}`);

    return (
        <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={t("concierge.espera.calmo")}>
            <View style={[styles.palco, { backgroundColor: CEU[tema][1] }]} onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} accessible={false} importantForAccessibility="no-hide-descendants">
                <View style={[styles.ceu, { backgroundColor: CEU[tema][0] }]} />
                {w ? (
                    <>
                        {/* rua (três cópias, para emendar quando corre) */}
                        <Animated.View style={[styles.rua, { transform: [{ translateX: calmo ? 0 : ruaX }] }]}>
                            <Svg width={CENA_W * 3} height={CENA_H} viewBox={`0 0 ${CENA_W * 3} ${CENA_H}`}>
                                {[0, 1, 2].map((k) => (
                                    <G key={k} x={k * CENA_W}>
                                        <Cenario />
                                    </G>
                                ))}
                            </Svg>
                        </Animated.View>

                        {/* achados */}
                        {ACHADOS[tema].map((a, k) => (
                            <Animated.View key={a.icon} style={[styles.achado, { left: w * (0.2 + k * 0.3) - 22, transform: [{ scale: calmo ? 1 : achados[k].escala }] }]}>
                                <Ionicons name={a.icon} size={20} color={a.cor} />
                                <View style={styles.check}>
                                    <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                                </View>
                            </Animated.View>
                        ))}

                        {/* sino */}
                        <Animated.View
                            style={[
                                styles.sino,
                                { left: meio - 32 },
                                calmo ? { transform: [{ translateX: canto }, { translateY: -14 }, { scale: 0.6 }] } : { transform: [{ translateX: sinoX }, { translateY: sinoY }, { scale: sinoEscala }, { rotate: sinoGira as unknown as string }] },
                            ]}
                        >
                            {calmo ? null : <Animated.View style={[styles.onda, { opacity: ondaOpac, transform: [{ scale: ondaEscala }] }]} />}
                            <Sino />
                        </Animated.View>

                        {/* lupa */}
                        <Animated.View
                            style={[
                                styles.lupa,
                                calmo ? { transform: [{ translateX: meio - 33 }] } : { transform: [{ translateX: lupaX }, { translateY: lupaY }, { rotate: lupaGira as unknown as string }] },
                            ]}
                        >
                            <Lupa />
                        </Animated.View>
                    </>
                ) : null}
            </View>
            <Text style={styles.frase}>{frase}</Text>
            {calmo ? null : (
                <View style={styles.pontos}>
                    {CENAS_ESPERA.map((x, k) => (
                        <View key={x.chave} style={[styles.ponto, k === cena && styles.pontoOn]} />
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    box: { alignSelf: "stretch", backgroundColor: c.surface, borderRadius: 22, borderWidth: 1, borderColor: c.primarySoft, padding: 10, gap: 8, alignItems: "stretch" },
    palco: { height: ALTURA, borderRadius: 16, overflow: "hidden" },
    ceu: { position: "absolute", left: 0, right: 0, top: 0, height: ALTURA * 0.45 },
    rua: { position: "absolute", left: 0, bottom: 0, width: CENA_W * 3, height: CENA_H },
    sino: { position: "absolute", top: 14, width: 64, height: 64, alignItems: "center", justifyContent: "center", shadowColor: "#1F4E63", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4, borderRadius: 32 },
    onda: { position: "absolute", width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: "#F6C86B" },
    lupa: { position: "absolute", left: 0, top: 36, width: 66, height: 66 },
    achado: { position: "absolute", top: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#1F4E63", shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 5 },
    check: { position: "absolute", right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: c.success, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
    frase: { fontSize: 15, fontWeight: "700", color: c.primaryDark, textAlign: "center" },
    pontos: { flexDirection: "row", gap: 5, alignSelf: "center" },
    ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.primarySoft },
    pontoOn: { backgroundColor: c.primary, width: 18 },
});
