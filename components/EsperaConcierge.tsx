/**
 * 🛎️ Enquanto o concierge procura (feito com react-native-reanimated, que roda na thread de UI do aparelho):
 *   · em cima, ícones em ciclo: cada um entra girando, pulsa, cresce e some num "plop" com linhas
 *     que estouram para fora; e já vem o próximo (sino → chave → aperto de mãos → prato → mala → dinheiro → sino…).
 *   · no meio, a barra nas cores do Boraí (maré, ouro, laranja do "aí") que vai crescendo e colorindo,
 *     com um brilho que corre por cima (nunca parece parada).
 *   · embaixo, frases leves que trocam a cada 2,6 s (pt, en, es).
 * Quando a resposta chega (ativo = false), a barra completa, tudo some suave e chama onFim.
 * Modo calmo do aparelho (menos movimento): o sino parado, a barra cresce sem brilho, as frases trocam.
 */
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming, Extrapolation, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { Sino } from "@/components/Brand/Sino";
import { CICLO_ICONE_MS, FRASES_ESPERA, ICONES_ESPERA, TROCA_FRASE_MS, type IconeEspera } from "@/services/concierge/espera";

const c = theme.colors;
const CORES_BARRA = ["#0A6E8C", "#F6BF4F", "#EDA93A", "#DC8F22"] as const;
const RAIOS = 8;

const COR_DO_ICONE: Record<IconeEspera, string> = {
    sino: "#0A6E8C",
    chave: "#DC8F22",
    acordo: "#0A6E8C",
    prato: "#C8553D",
    mala: "#7A3E9D",
    dinheiro: "#2E8B57",
};
const DESENHO: Record<Exclude<IconeEspera, "sino">, keyof typeof MaterialCommunityIcons.glyphMap> = {
    chave: "key-variant",
    acordo: "handshake",
    prato: "silverware-fork-knife",
    mala: "bag-suitcase",
    dinheiro: "cash-multiple",
};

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

function Icone({ nome, tamanho }: { nome: IconeEspera; tamanho: number }) {
    if (nome === "sino") return <Sino size={tamanho} color={COR_DO_ICONE.sino} strokeWidth={2} />;
    return <MaterialCommunityIcons name={DESENHO[nome]} size={tamanho} color={COR_DO_ICONE[nome]} />;
}

/** Uma das linhas do estouro: sai do meio para fora e apaga. */
function Raio({ k, t, cor }: { k: number; t: SharedValue<number>; cor: string }) {
    const ang = (k / RAIOS) * Math.PI * 2;
    const st = useAnimatedStyle(() => {
        const d = interpolate(t.value, [0.8, 1], [30, 54], Extrapolation.CLAMP);
        const o = interpolate(t.value, [0.79, 0.83, 1], [0, 1, 0], Extrapolation.CLAMP);
        const comp = interpolate(t.value, [0.8, 0.88, 1], [4, 14, 4], Extrapolation.CLAMP);
        return {
            opacity: o,
            height: comp,
            transform: [{ translateX: Math.cos(ang) * d }, { translateY: Math.sin(ang) * d }, { rotate: `${(ang * 180) / Math.PI + 90}deg` }],
        };
    });
    return <Animated.View pointerEvents="none" style={[styles.raio, { backgroundColor: cor }, st]} />;
}

export function EsperaConcierge({ ativo = true, onFim, calmoForcado }: { ativo?: boolean; onFim?: () => void; calmoForcado?: boolean; pedido?: string; regiao?: string }) {
    const { t } = useI18n();
    const calmoDoAparelho = useMovimentoReduzido();
    const calmo = calmoForcado ?? calmoDoAparelho;

    const [icone, setIcone] = useState(0);
    const [frase, setFrase] = useState(() => Math.floor(Math.random() * FRASES_ESPERA));
    const [trilho, setTrilho] = useState(0);
    const fimChamado = useRef(false);

    const tempoIcone = useSharedValue(0);
    const progresso = useSharedValue(0.04);
    const brilho = useSharedValue(0);
    const sumir = useSharedValue(1);

    // Ícones: um ciclo de ~1,7 s cada; o próximo entra quando o anterior estourou.
    useEffect(() => {
        if (calmo || !ativo) return;
        tempoIcone.value = 0;
        tempoIcone.value = withTiming(1, { duration: CICLO_ICONE_MS, easing: Easing.linear });
        const id = setTimeout(() => setIcone((i) => (i + 1) % ICONES_ESPERA.length), CICLO_ICONE_MS);
        return () => clearTimeout(id);
    }, [icone, calmo, ativo, tempoIcone]);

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
        if (!calmo) brilho.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
        return () => {
            cancelAnimation(brilho);
        };
    }, [ativo, calmo, progresso, brilho, sumir]);

    // Chegou a resposta: completa a barra, some suave e avisa.
    useEffect(() => {
        if (ativo || fimChamado.current) return;
        fimChamado.current = true;
        cancelAnimation(tempoIcone);
        progresso.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) });
        sumir.value = withTiming(0, { duration: 600, easing: Easing.in(Easing.quad) });
        const id = setTimeout(() => onFim?.(), 650);
        return () => clearTimeout(id);
    }, [ativo, onFim, progresso, sumir, tempoIcone]);

    const estIcone = useAnimatedStyle(() => {
        if (calmo) return { opacity: 1, transform: [{ scale: 1 }, { rotate: "0deg" }] };
        const v = tempoIcone.value;
        const escala = interpolate(v, [0, 0.22, 0.32, 0.42, 0.52, 0.62, 0.74, 0.8, 0.86], [0.1, 1, 1.16, 1, 1.16, 1, 1.06, 1.32, 0], Extrapolation.CLAMP);
        const giro = interpolate(v, [0, 0.24], [-240, 0], Extrapolation.CLAMP);
        const opac = interpolate(v, [0, 0.08, 0.8, 0.86], [0, 1, 1, 0], Extrapolation.CLAMP);
        return { opacity: opac, transform: [{ scale: escala }, { rotate: `${giro}deg` }] };
    });
    const estHalo = useAnimatedStyle(() => {
        if (calmo) return { opacity: 0.5, transform: [{ scale: 1 }] };
        const v = tempoIcone.value;
        return {
            opacity: interpolate(v, [0, 0.2, 0.62, 0.86], [0, 0.55, 0.35, 0], Extrapolation.CLAMP),
            transform: [{ scale: interpolate(v, [0, 0.22, 0.42, 0.62, 0.86], [0.3, 1, 1.1, 1.18, 1.4], Extrapolation.CLAMP) }],
        };
    });
    const estCheio = useAnimatedStyle(() => ({ width: trilho * progresso.value }));
    const estBrilho = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(brilho.value, [0, 1], [-60, Math.max(60, trilho)]) }] }));
    const estTudo = useAnimatedStyle(() => ({ opacity: sumir.value }));

    const nome = ICONES_ESPERA[calmo ? 0 : icone];

    return (
        <Animated.View style={[styles.box, estTudo]} accessible accessibilityRole="progressbar" accessibilityLabel={t(`concierge.espera.frases.f${frase + 1}`)}>
            <View style={styles.palco} importantForAccessibility="no-hide-descendants">
                <Animated.View style={[styles.halo, { backgroundColor: COR_DO_ICONE[nome] }, estHalo]} />
                {calmo ? null : Array.from({ length: RAIOS }, (_, k) => <Raio key={k} k={k} t={tempoIcone} cor={k % 2 ? "#EDA93A" : COR_DO_ICONE[nome]} />)}
                <Animated.View style={[styles.icone, estIcone]}>
                    <Icone nome={nome} tamanho={34} />
                </Animated.View>
            </View>

            <View style={styles.trilho} onLayout={(e) => setTrilho(e.nativeEvent.layout.width)}>
                <Animated.View style={[styles.cheio, estCheio]}>
                    <LinearGradient colors={CORES_BARRA} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.degrade, { width: trilho || 1 }]} />
                    {calmo ? null : <Animated.View style={[styles.brilho, estBrilho]} />}
                </Animated.View>
            </View>

            <View style={styles.fraseArea}>
                <Animated.Text key={frase} entering={calmo ? undefined : FadeIn.duration(260).delay(160)} exiting={calmo ? undefined : FadeOut.duration(150)} style={[styles.frase, styles.fraseSolta]} numberOfLines={2}>
                    {t(`concierge.espera.frases.f${frase + 1}`)}
                </Animated.Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    box: { alignSelf: "stretch", backgroundColor: c.surface, borderRadius: 22, borderWidth: 1, borderColor: c.primarySoft, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, gap: 12 },
    palco: { height: 112, alignItems: "center", justifyContent: "center" },
    halo: { position: "absolute", width: 74, height: 74, borderRadius: 37 },
    icone: {
        width: 66,
        height: 66,
        borderRadius: 33,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#08566E",
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 5,
    },
    raio: { position: "absolute", width: 4, borderRadius: 2 },
    trilho: { height: 12, borderRadius: 6, backgroundColor: c.primarySoft, overflow: "hidden" },
    cheio: { height: 12, borderRadius: 6, overflow: "hidden" },
    degrade: { position: "absolute", left: 0, top: 0, bottom: 0 },
    brilho: { position: "absolute", top: 0, bottom: 0, width: 46, backgroundColor: "rgba(255,255,255,0.45)", borderRadius: 6 },
    fraseArea: { height: 42, justifyContent: "center" },
    // as duas frases (a que sai e a que entra) ficam no mesmo lugar, uma depois da outra
    fraseSolta: { position: "absolute", left: 0, right: 0 },
    frase: { fontSize: 15, fontWeight: "700", color: c.primaryDark, textAlign: "center" },
});
