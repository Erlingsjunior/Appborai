/**
 * 🛎️ Enquanto o concierge procura (react-native-reanimated: tudo roda na thread de UI do aparelho, sem travar a tela).
 * Sem cenário: no fundo, só uma malha clarinha de sininhos do Boraí passando na diagonal, na cor do pedido
 * (amarelinho na praia, verdinho na serra, verde-oliva no interior, azulado em negócios, cinza na cidade).
 *
 *   ÍCONES, em ciclo (components/IconesEspera.tsx): sino → aperto de mãos → dinheiro → a turma do pedido
 *     (praia: prancha, bola, tubarão, guarda-sol, coco, rede, caranguejo…; serra: pinheiro, urso, fogueira…;
 *      interior: vaca, cavalo, trator, girassol…; cidade: táxi, ônibus, semáforo, avião…) → sino…
 *     Cada um (CICLO_ICONE_MS), sempre com calma:
 *       0,00–0,20  entra girando meia volta e cresce
 *       0,20–0,56  pulsa duas vezes; a cada pulso sai uma onda colorida em volta
 *       0,56–0,76  incha de leve e balança
 *       0,76–0,82  "plop": some
 *       0,76–1,00  estouro: anel, linhas finas que voam para fora e confetes
 *     e já vem o próximo.
 *   BARRA fina nas cores do Boraí (maré → ouro → laranja do "aí"): cresce depressa e depois devagar até 92%,
 *     com listras que andam e um brilho que corre; a ponta pisca. Nunca parece parada.
 *   FRASES leves, trocando a cada TROCA_FRASE_MS (pt, en, es): uma sai, a outra entra.
 * Quando a resposta chega (ativo = false): a barra completa, tudo some suave e chama onFim.
 * Modo calmo do aparelho (menos movimento): o sino parado, a barra cresce sem listras, as frases trocam.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, { Easing, Extrapolation, FadeIn, FadeOut, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import Svg, { Defs, G, Path, Pattern, Rect } from "react-native-svg";
import { CICLO_ICONE_MS, FRASES_ESPERA, TROCA_FRASE_MS, temaDaEspera, type TemaEspera } from "@/services/concierge/espera";
import { DesenhoDoPlop, MALHA, cicloDoPlop } from "@/components/IconesEspera";

const c = theme.colors;
const MARE = "#0A6E8C";
const OURO = "#F6BF4F";
const LARANJA = "#DC8F22";
const CORES_BARRA = [MARE, "#3C8FA0", OURO, "#EDA93A", LARANJA] as const;
const RAIOS = 12;
const CONFETES = 10;
const LISTRAS = 30;
const BOLA = 84;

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

/** Onda de um pulso: sai do ícone e se apaga (começa em "de"). */
function Onda({ t, de, cor }: { t: SharedValue<number>; de: number; cor: string }) {
    const st = useAnimatedStyle(() => ({
        opacity: interpolate(t.value, [de, de + 0.04, de + 0.22], [0, 0.4, 0], Extrapolation.CLAMP),
        transform: [{ scale: interpolate(t.value, [de, de + 0.22], [1, 1.55], Extrapolation.CLAMP) }],
    }));
    return <Animated.View pointerEvents="none" style={[styles.onda, { borderColor: cor }, st]} />;
}

/** Uma linha do estouro: nasce na borda do ícone, voa para fora, estica e apaga. */
function Raio({ k, t, cor }: { k: number; t: SharedValue<number>; cor: string }) {
    const ang = (k / RAIOS) * Math.PI * 2 + (k % 2 ? 0.12 : 0);
    const longe = k % 2 ? 62 : 72;
    const st = useAnimatedStyle(() => {
        const d = interpolate(t.value, [0.76, 0.98], [BOLA / 2 - 4, longe], Extrapolation.CLAMP);
        const o = interpolate(t.value, [0.76, 0.79, 0.92, 1], [0, 1, 0.9, 0], Extrapolation.CLAMP);
        const comp = interpolate(t.value, [0.76, 0.84, 1], [6, k % 2 ? 18 : 26, 4], Extrapolation.CLAMP);
        return {
            opacity: o,
            height: comp,
            transform: [{ translateX: Math.cos(ang) * d }, { translateY: Math.sin(ang) * d }, { rotate: `${(ang * 180) / Math.PI + 90}deg` }],
        };
    });
    return <Animated.View pointerEvents="none" style={[styles.raio, { backgroundColor: cor }, st]} />;
}

/** Confete do estouro: bolinha que voa e cai um pouco. */
function Confete({ k, t, cor }: { k: number; t: SharedValue<number>; cor: string }) {
    const ang = (k / CONFETES) * Math.PI * 2 + 0.3;
    const longe = 52 + ((k * 13) % 30);
    const st = useAnimatedStyle(() => {
        const d = interpolate(t.value, [0.77, 1], [BOLA / 2 - 8, longe], Extrapolation.CLAMP);
        const cai = interpolate(t.value, [0.77, 1], [0, 12], Extrapolation.CLAMP);
        return {
            opacity: interpolate(t.value, [0.77, 0.8, 0.94, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
            transform: [{ translateX: Math.cos(ang) * d }, { translateY: Math.sin(ang) * d + cai }, { scale: interpolate(t.value, [0.77, 0.85, 1], [0.4, 1.2, 0.6], Extrapolation.CLAMP) }],
        };
    });
    return <Animated.View pointerEvents="none" style={[styles.confete, { backgroundColor: cor }, st]} />;
}


/** Lado do ladrilho da malha e o passo dele depois de girar −30° (para o loop emendar). */
const LADRILHO = 34;
const PASSO_X = LADRILHO * Math.cos(Math.PI / 6);
const PASSO_Y = -LADRILHO * Math.sin(Math.PI / 6);

/** Fundo: malha bem clarinha de sininhos do Boraí, passando devagar na diagonal, na cor do pedido. */
function Malha({ tema, calmo }: { tema: TemaEspera; calmo: boolean }) {
    const [fundo, traco] = MALHA[tema];
    const m = useSharedValue(0);
    useEffect(() => {
        if (calmo) return;
        m.value = 0;
        m.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
        return () => cancelAnimation(m);
    }, [calmo, m]);
    const st = useAnimatedStyle(() => ({ transform: [{ translateX: m.value * PASSO_X }, { translateY: m.value * PASSO_Y }] }));
    const id = `malha-${tema}`;
    return (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fundo }]}>
            <Animated.View style={[styles.malha, st]}>
                <Svg width={620} height={320}>
                    <Defs>
                        <Pattern id={id} patternUnits="userSpaceOnUse" width={LADRILHO} height={LADRILHO} patternTransform="rotate(-30)">
                            <G transform="translate(9 9) scale(0.68)" opacity={0.22}>
                                <Path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M10 6h4M3 20h18" fill="none" stroke={traco} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                            </G>
                        </Pattern>
                    </Defs>
                    <Rect x={0} y={0} width={620} height={320} fill={`url(#${id})`} />
                </Svg>
            </Animated.View>
        </View>
    );
}

export function EsperaConcierge({ ativo = true, onFim, calmoForcado, pedido, regiao }: { ativo?: boolean; onFim?: () => void; calmoForcado?: boolean; pedido?: string; regiao?: string }) {
    const { t } = useI18n();
    const calmoDoAparelho = useMovimentoReduzido();
    const calmo = calmoForcado ?? calmoDoAparelho;
    const tema = temaDaEspera(pedido, regiao);
    const ciclo = useMemo(() => cicloDoPlop(tema), [tema]);

    const [icone, setIcone] = useState(0);
    const [frase, setFrase] = useState(() => Math.floor(Math.random() * FRASES_ESPERA));
    const [trilho, setTrilho] = useState(0);
    const fimChamado = useRef(false);

    const tempoIcone = useSharedValue(0);
    const progresso = useSharedValue(0.04);
    const brilho = useSharedValue(0);
    const listras = useSharedValue(0);
    const sumir = useSharedValue(1);

    // Ícones: um ciclo cada; o próximo entra quando o anterior estourou.
    useEffect(() => {
        if (calmo || !ativo) return;
        tempoIcone.value = 0;
        tempoIcone.value = withTiming(1, { duration: CICLO_ICONE_MS, easing: Easing.linear });
        const id = setTimeout(() => setIcone((i) => (i + 1) % ciclo.length), CICLO_ICONE_MS);
        return () => clearTimeout(id);
    }, [icone, calmo, ativo, tempoIcone, ciclo.length]);

    // Frases: trocam sempre, mesmo no modo calmo.
    useEffect(() => {
        if (!ativo) return;
        const id = setInterval(() => setFrase((f) => (f + 1) % FRASES_ESPERA), TROCA_FRASE_MS);
        return () => clearInterval(id);
    }, [ativo]);

    // Barra: cresce depressa no começo e vai devagar perto do fim (nunca para de andar até 92%).
    useEffect(() => {
        if (!ativo) return;
        // uma busca nova (mesmo se a anterior ainda estava sumindo) começa do zero
        fimChamado.current = false;
        sumir.value = 1;
        progresso.value = 0.04;
        progresso.value = withTiming(0.92, { duration: 16000, easing: Easing.out(Easing.cubic) });
        if (!calmo) {
            brilho.value = 0;
            brilho.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, false);
            listras.value = 0;
            listras.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), -1, false);
        }
        return () => {
            cancelAnimation(brilho);
            cancelAnimation(listras);
        };
    }, [ativo, calmo, progresso, brilho, listras, sumir]);

    // Chegou a resposta: completa a barra, some suave e avisa.
    useEffect(() => {
        if (ativo || fimChamado.current) return;
        fimChamado.current = true;
        progresso.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) });
        sumir.value = withTiming(0, { duration: 620, easing: Easing.in(Easing.quad) });
        const id = setTimeout(() => onFim?.(), 660);
        return () => clearTimeout(id);
    }, [ativo, onFim, progresso, sumir]);

    const estBola = useAnimatedStyle(() => {
        if (calmo) return { opacity: 1, transform: [{ scale: 1 }, { rotate: "0deg" }] };
        const v = tempoIcone.value;
        const escala = interpolate(v, [0, 0.16, 0.2, 0.28, 0.36, 0.44, 0.52, 0.56, 0.76, 0.79, 0.82], [0, 1.06, 1, 1.08, 1, 1.08, 1, 1, 1.22, 1.26, 0], Extrapolation.CLAMP);
        const giro = interpolate(v, [0, 0.2, 0.56, 0.61, 0.66, 0.71, 0.76], [-180, 0, 0, -5, 5, -4, 0], Extrapolation.CLAMP);
        const opac = interpolate(v, [0, 0.05, 0.79, 0.82], [0, 1, 1, 0], Extrapolation.CLAMP);
        return { opacity: opac, transform: [{ scale: escala }, { rotate: `${giro}deg` }] };
    });
    const estChoque = useAnimatedStyle(() => ({
        opacity: interpolate(tempoIcone.value, [0.76, 0.79, 1], [0, 0.7, 0], Extrapolation.CLAMP),
        transform: [{ scale: interpolate(tempoIcone.value, [0.76, 1], [0.95, 1.9], Extrapolation.CLAMP) }],
        borderWidth: interpolate(tempoIcone.value, [0.76, 1], [4, 0.5], Extrapolation.CLAMP),
    }));
    const estCheio = useAnimatedStyle(() => ({ width: trilho * progresso.value }));
    const estBrilho = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(brilho.value, [0, 1], [-80, Math.max(80, trilho)]) }] }));
    const estListras = useAnimatedStyle(() => ({ transform: [{ translateX: -20 * listras.value }] }));
    const estPonta = useAnimatedStyle(() => ({
        left: trilho * progresso.value - 5,
        transform: [{ scale: calmo ? 1 : interpolate(listras.value, [0, 0.5, 1], [0.92, 1.1, 0.92]) }],
    }));
    const estTudo = useAnimatedStyle(() => ({ opacity: sumir.value }));

    const atual = ciclo[calmo ? 0 : icone % ciclo.length];
    const cor = atual.cor;
    const coresEstouro = [cor, OURO, LARANJA, MARE];

    return (
        <Animated.View style={[styles.box, estTudo]} accessible accessibilityRole="progressbar" accessibilityLabel={t(`concierge.espera.frases.f${frase + 1}`)}>
            <View style={styles.palco} importantForAccessibility="no-hide-descendants">
                <Malha tema={tema} calmo={calmo} />
                {calmo ? null : (
                    <>
                        <Onda t={tempoIcone} de={0.2} cor={cor} />
                        <Onda t={tempoIcone} de={0.36} cor={OURO} />
                        <Animated.View pointerEvents="none" style={[styles.choque, { borderColor: OURO }, estChoque]} />
                        {Array.from({ length: RAIOS }, (_, k) => (
                            <Raio key={`r${k}`} k={k} t={tempoIcone} cor={coresEstouro[k % coresEstouro.length]} />
                        ))}
                        {Array.from({ length: CONFETES }, (_, k) => (
                            <Confete key={`c${k}`} k={k} t={tempoIcone} cor={coresEstouro[(k + 1) % coresEstouro.length]} />
                        ))}
                    </>
                )}
                {/* fundo da bolinha: a cor do ícone bem clarinha */}
                <Animated.View style={[styles.bola, { backgroundColor: `${cor}1F`, borderColor: cor }, estBola]}>
                    <View style={styles.bolaBranca} />
                    <DesenhoDoPlop i={atual} tamanho={44} />
                </Animated.View>
            </View>

            <View style={styles.trilhoArea}>
                <View style={styles.trilho} onLayout={(e) => setTrilho(e.nativeEvent.layout.width)}>
                    <Animated.View style={[styles.cheio, estCheio]}>
                        <LinearGradient colors={CORES_BARRA} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.degrade, { width: trilho || 1 }]} />
                        {calmo ? null : (
                            <>
                                <Animated.View style={[styles.listras, estListras]}>
                                    {Array.from({ length: LISTRAS }, (_, k) => (
                                        <View key={k} style={styles.listra} />
                                    ))}
                                </Animated.View>
                                <Animated.View style={[styles.brilho, estBrilho]} />
                            </>
                        )}
                    </Animated.View>
                </View>
                <Animated.View pointerEvents="none" style={[styles.ponta, estPonta]} />
            </View>

            <View style={styles.fraseArea}>
                <Animated.Text key={frase} entering={calmo ? undefined : FadeIn.duration(420).delay(220)} exiting={calmo ? undefined : FadeOut.duration(220)} style={[styles.frase, styles.fraseSolta]} numberOfLines={2}>
                    {t(`concierge.espera.frases.f${frase + 1}`)}
                </Animated.Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    box: { alignSelf: "stretch", backgroundColor: c.surface, borderRadius: 22, borderWidth: 1, borderColor: c.primarySoft, padding: 10, paddingBottom: 14, gap: 14 },
    palco: { height: 190, borderRadius: 16, overflow: "hidden", alignItems: "center", justifyContent: "center" },
    bola: {
        width: BOLA,
        height: BOLA,
        borderRadius: BOLA / 2,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#08566E",
        shadowOpacity: 0.18,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 5,
    },
    bolaBranca: { ...StyleSheet.absoluteFillObject, borderRadius: BOLA / 2, backgroundColor: "rgba(255,255,255,0.75)" },
    onda: { position: "absolute", width: BOLA, height: BOLA, borderRadius: BOLA / 2, borderWidth: 2 },
    malha: { position: "absolute", left: -60, top: -60 },
    choque: { position: "absolute", width: BOLA, height: BOLA, borderRadius: BOLA / 2 },
    raio: { position: "absolute", width: 2.5, borderRadius: 2 },
    confete: { position: "absolute", width: 6, height: 6, borderRadius: 3 },
    trilhoArea: { marginHorizontal: 10, height: 12, justifyContent: "center" },
    trilho: { height: 5, borderRadius: 3, backgroundColor: c.primarySoft, overflow: "hidden" },
    cheio: { height: 5, borderRadius: 3, overflow: "hidden" },
    degrade: { position: "absolute", left: 0, top: 0, bottom: 0 },
    listras: { position: "absolute", top: -4, bottom: -4, left: 0, flexDirection: "row" },
    listra: { width: 8, marginRight: 12, backgroundColor: "rgba(255,255,255,0.22)", transform: [{ skewX: "-30deg" }] },
    brilho: { position: "absolute", top: 0, bottom: 0, width: 60, backgroundColor: "rgba(255,255,255,0.5)", borderRadius: 3 },
    ponta: { position: "absolute", top: 1, width: 10, height: 10, borderRadius: 5, backgroundColor: OURO, borderWidth: 2, borderColor: "#FFFFFF", shadowColor: LARANJA, shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
    fraseArea: { height: 44, justifyContent: "center", paddingHorizontal: 8 },
    // as duas frases (a que sai e a que entra) ficam no mesmo lugar, uma depois da outra
    fraseSolta: { position: "absolute", left: 8, right: 8 },
    frase: { fontSize: 15.5, fontWeight: "700", color: c.primaryDark, textAlign: "center" },
});
