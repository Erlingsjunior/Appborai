/**
 * 🛎️ Enquanto o concierge procura (react-native-reanimated: tudo roda na thread de UI do aparelho, sem travar a tela).
 *
 *   ÍCONES, em ciclo: sino → aperto de mãos → dinheiro → chave → prato → mala → sino…
 *     Cada um (CICLO_ICONE_MS):
 *       0,00–0,20  entra girando uma volta inteira e cresce, passando um tiquinho do ponto
 *       0,20–0,56  pulsa duas vezes; a cada pulso sai uma onda colorida em volta
 *       0,56–0,76  incha e balança, prestes a estourar
 *       0,76–0,82  "plop": some de uma vez
 *       0,76–1,00  estouro: anel de choque, linhas que voam para fora e confetes
 *     e já vem o próximo.
 *   BARRA nas cores do Boraí (maré → ouro → laranja do "aí"): cresce depressa e depois devagar até 92%,
 *     com listras que andam e um brilho que corre; a ponta pisca. Nunca parece parada.
 *   FRASES leves, trocando a cada TROCA_FRASE_MS (pt, en, es): uma sai, a outra entra.
 * Quando a resposta chega (ativo = false): a barra completa, tudo some suave e chama onFim.
 * Modo calmo do aparelho (menos movimento): o sino parado, a barra cresce sem listras, as frases trocam.
 */
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, { Easing, Extrapolation, FadeIn, FadeOut, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { Sino } from "@/components/Brand/Sino";
import { CICLO_ICONE_MS, FRASES_ESPERA, ICONES_ESPERA, TROCA_FRASE_MS, temaDaEspera, type IconeEspera } from "@/services/concierge/espera";
import Svg from "react-native-svg";
import { Asa, CENA_H, CENA_W, CENARIO, CEU, DesenhoDaFigurinha, Nuvem, RaiosDoSol, TURMA, type Figurinha } from "@/components/CenariosEspera";

const c = theme.colors;
const MARE = "#0A6E8C";
const OURO = "#F6BF4F";
const LARANJA = "#DC8F22";
const CORES_BARRA = [MARE, "#3C8FA0", OURO, "#EDA93A", LARANJA] as const;
const RAIOS = 12;
const CONFETES = 10;
const LISTRAS = 30;
const BOLA = 84;
const PALCO_H = 210;

const COR_DO_ICONE: Record<IconeEspera, string> = {
    sino: MARE,
    acordo: "#0B7A5A",
    dinheiro: "#2E8B57",
    chave: LARANJA,
    prato: "#C8553D",
    mala: "#7A3E9D",
    cama: "#1F6F8B",
    taca: "#8E2C48",
    aviao: "#0A6E8C",
    barco: "#1F8FB0",
    cafe: "#8A5A3B",
    camera: "#3E4A59",
    ingresso: "#C6451A",
};
const FUNDO_DO_ICONE: Record<IconeEspera, string> = {
    sino: "#E6F2F6",
    acordo: "#E3F4EC",
    dinheiro: "#E6F5EA",
    chave: "#FDF0DC",
    prato: "#FBE8E3",
    mala: "#F1E7F7",
    cama: "#E3F0F5",
    taca: "#F7E4EA",
    aviao: "#E6F2F6",
    barco: "#E2F4F8",
    cafe: "#F4EAE2",
    camera: "#E9ECEF",
    ingresso: "#FDE9E0",
};
const DESENHO: Record<Exclude<IconeEspera, "sino">, keyof typeof MaterialCommunityIcons.glyphMap> = {
    acordo: "handshake",
    dinheiro: "cash-multiple",
    chave: "key-variant",
    prato: "silverware-fork-knife",
    mala: "bag-suitcase",
    cama: "bed-king",
    taca: "glass-wine",
    aviao: "airplane",
    barco: "sail-boat",
    cafe: "coffee",
    camera: "camera",
    ingresso: "ticket-confirmation",
};

/** Uma figurinha da turma do cenário, com o seu jeito de se mexer (sempre devagar). */
function FigurinhaViva({ f, w, relogio, calmo }: { f: Figurinha; w: number; relogio: SharedValue<number>; calmo: boolean }) {
    const v = f.vel ?? 1;
    const fase = f.fase ?? 0;
    const viaja = f.mov === "anda" || f.mov === "volta" || f.mov === "voa";
    const st = useAnimatedStyle(() => {
        const s = calmo ? 0 : relogio.value * 30; // segundos
        const giro = f.gira ?? 0;
        switch (f.mov) {
            case "boia":
                return { transform: [{ translateY: Math.sin((s * 2 * Math.PI * v) / 3.2 + fase) * 4 }, { rotate: `${giro}deg` }] };
            case "balanca":
                return { transform: [{ rotate: `${giro + Math.sin((s * 2 * Math.PI * v) / 4 + fase) * 7}deg` }] };
            case "nada": {
                const a = (s * 2 * Math.PI * v) / 12 + fase;
                return { transform: [{ translateX: Math.sin(a) * 34 }, { translateY: Math.sin(a * 3) * 2 }, { scaleX: Math.cos(a) >= 0 ? 1 : -1 }] };
            }
            case "pula":
                return { transform: [{ translateY: -Math.abs(Math.sin((s * Math.PI * v) / 1.4 + fase)) * 12 }, { rotate: `${f.icone === "volleyball" ? s * 80 : 0}deg` }] };
            case "brilha":
                return { transform: [{ scale: 1 + Math.sin((s * 2 * Math.PI * v) / 1.8 + fase) * 0.08 }] };
            case "cai": {
                const p = (s / (8 / v) + fase / 3) % 1;
                return {
                    opacity: interpolate(p, [0, 0.1, 0.8, 1], [0, 1, 1, 0]),
                    transform: [{ translateX: Math.sin(s + fase) * 8 }, { translateY: p * (PALCO_H - 20) }, { rotate: `${s * 40}deg` }],
                };
            }
            default: {
                // anda, volta e voa: atravessam a cena
                const p = (s / (26 / v) + fase + f.x) % 1;
                const x = (f.mov === "volta" ? 1 - p : p) * (w + 80) - 40;
                const y = f.mov === "voa" ? Math.sin(p * Math.PI * 4) * 10 : Math.abs(Math.sin(s * 6 * v)) * -1.5;
                return { transform: [{ translateX: x }, { translateY: y }, { rotate: `${giro}deg` }] };
            }
        }
    });
    const lugar = viaja ? { left: 0, top: f.y } : f.mov === "cai" ? { left: f.x * w, top: 0 } : { left: f.x * w - f.tam / 2, top: f.y - f.tam / 2 };
    const pe = f.mov === "balanca" ? { transformOrigin: "bottom" as const } : null;
    return (
        <Animated.View pointerEvents="none" style={[styles.solto, lugar, pe, st]}>
            {f.desenho ? <DesenhoDaFigurinha f={f} /> : <MaterialCommunityIcons name={f.icone as keyof typeof MaterialCommunityIcons.glyphMap} size={f.tam} color={f.cor} />}
        </Animated.View>
    );
}

/** Nuvem que passeia devagar da esquerda para a direita e volta a entrar. */
function NuvemViva({ k, w, relogio, calmo }: { k: number; w: number; relogio: SharedValue<number>; calmo: boolean }) {
    const tam = [70, 50, 60][k];
    const alto = [10, 40, 22][k];
    const vel = [1, 1.5, 1.2][k];
    const st = useAnimatedStyle(() => {
        const p = calmo ? 0.2 + k * 0.3 : (relogio.value * vel + k * 0.37) % 1;
        return { transform: [{ translateX: p * (w + tam) - tam }, { translateY: alto }] };
    });
    return (
        <Animated.View pointerEvents="none" style={[styles.solto, st]}>
            <Nuvem largura={tam} />
        </Animated.View>
    );
}

/** Passarinho que atravessa o céu batendo asa. */
function Passaro({ k, w, relogio, asa, calmo }: { k: number; w: number; relogio: SharedValue<number>; asa: SharedValue<number>; calmo: boolean }) {
    const st = useAnimatedStyle(() => {
        const p = (relogio.value * (2 + k * 0.5) + k * 0.5) % 1;
        return { opacity: calmo ? 0 : 1, transform: [{ translateX: p * (w + 40) - 20 }, { translateY: 34 + k * 18 + Math.sin(p * Math.PI * 4) * 4 }] };
    });
    const esq = useAnimatedStyle(() => ({ transform: [{ rotate: `${interpolate(asa.value, [0, 1], [-24, 16])}deg` }] }));
    const dir = useAnimatedStyle(() => ({ transform: [{ rotate: `${interpolate(asa.value, [0, 1], [24, -16])}deg` }] }));
    return (
        <Animated.View pointerEvents="none" style={[styles.solto, styles.passaro, st]}>
            <Animated.View style={esq}>
                <Asa lado="esq" />
            </Animated.View>
            <Animated.View style={dir}>
                <Asa lado="dir" />
            </Animated.View>
        </Animated.View>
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

function Icone({ nome, tamanho }: { nome: IconeEspera; tamanho: number }) {
    if (nome === "sino") return <Sino size={tamanho} color={COR_DO_ICONE.sino} strokeWidth={2.2} />;
    return <MaterialCommunityIcons name={DESENHO[nome]} size={tamanho} color={COR_DO_ICONE[nome]} />;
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

export function EsperaConcierge({ ativo = true, onFim, calmoForcado, pedido, regiao }: { ativo?: boolean; onFim?: () => void; calmoForcado?: boolean; pedido?: string; regiao?: string }) {
    const { t } = useI18n();
    const calmoDoAparelho = useMovimentoReduzido();
    const calmo = calmoForcado ?? calmoDoAparelho;

    const [icone, setIcone] = useState(0);
    const [frase, setFrase] = useState(() => Math.floor(Math.random() * FRASES_ESPERA));
    const [trilho, setTrilho] = useState(0);
    const [palco, setPalco] = useState(0);
    const tema = temaDaEspera(pedido, regiao);
    const Cenario = CENARIO[tema];
    const fimChamado = useRef(false);
    // relógio do cenário (uma volta inteira em 30 s) e a batida de asa
    const relogio = useSharedValue(0);
    const asa = useSharedValue(0);
    useEffect(() => {
        if (calmo) return;
        relogio.value = withRepeat(withTiming(1, { duration: 30000, easing: Easing.linear }), -1, false);
        asa.value = withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }), -1, true);
        return () => {
            cancelAnimation(relogio);
            cancelAnimation(asa);
        };
    }, [calmo, relogio, asa]);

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
        borderWidth: interpolate(tempoIcone.value, [0.76, 1], [8, 1], Extrapolation.CLAMP),
    }));
    const estCheio = useAnimatedStyle(() => ({ width: trilho * progresso.value }));
    const estBrilho = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(brilho.value, [0, 1], [-80, Math.max(80, trilho)]) }] }));
    const estListras = useAnimatedStyle(() => ({ transform: [{ translateX: -20 * listras.value }] }));
    const estPonta = useAnimatedStyle(() => ({
        left: trilho * progresso.value - 5,
        transform: [{ scale: calmo ? 1 : interpolate(listras.value, [0, 0.5, 1], [0.92, 1.1, 0.92]) }],
    }));
    const estTudo = useAnimatedStyle(() => ({ opacity: sumir.value }));
    const estSol = useAnimatedStyle(() => ({ transform: [{ rotate: `${relogio.value * 360}deg` }] }));

    const nome = ICONES_ESPERA[calmo ? 0 : icone];
    const cor = COR_DO_ICONE[nome];
    const coresEstouro = [cor, OURO, LARANJA, MARE];

    return (
        <Animated.View style={[styles.box, estTudo]} accessible accessibilityRole="progressbar" accessibilityLabel={t(`concierge.espera.frases.f${frase + 1}`)}>
            <View style={styles.palco} importantForAccessibility="no-hide-descendants" onLayout={(e) => setPalco(Math.round(e.nativeEvent.layout.width))}>
                <LinearGradient colors={CEU[tema]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
                {palco ? (
                    <>
                        {/* sol que gira devagar */}
                        <View style={styles.sol}>
                            <Animated.View style={estSol}>
                                <RaiosDoSol tamanho={56} />
                            </Animated.View>
                            <View style={styles.solMiolo} />
                        </View>
                        {[0, 1, 2].map((k) => (
                            <NuvemViva key={`n${k}`} k={k} w={palco} relogio={relogio} calmo={calmo} />
                        ))}
                        {[0, 1].map((k) => (
                            <Passaro key={`p${k}`} k={k} w={palco} relogio={relogio} asa={asa} calmo={calmo} />
                        ))}
                        {/* paisagem parada; quem se mexe é a turma do cenário */}
                        <View pointerEvents="none" style={styles.rua}>
                            <Svg width={palco} height={CENA_H} viewBox={"0 0 " + CENA_W + " " + CENA_H} preserveAspectRatio="xMidYMax slice">
                                <Cenario />
                            </Svg>
                        </View>
                        {TURMA[tema].map((f, k) => (
                            <FigurinhaViva key={tema + "-" + k} f={f} w={palco} relogio={relogio} calmo={calmo} />
                        ))}
                    </>
                ) : null}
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
                <Animated.View style={[styles.bola, { backgroundColor: FUNDO_DO_ICONE[nome], borderColor: cor }, estBola]}>
                    <Icone nome={nome} tamanho={44} />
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
    palco: { height: PALCO_H, borderRadius: 16, overflow: "hidden", alignItems: "center", justifyContent: "center" },
    solto: { position: "absolute", left: 0, top: 0 },
    passaro: { flexDirection: "row" },
    sol: { position: "absolute", right: 12, top: 6, width: 56, height: 56, alignItems: "center", justifyContent: "center" },
    solMiolo: { position: "absolute", width: 26, height: 26, borderRadius: 13, backgroundColor: "#F6BF4F" },
    rua: { position: "absolute", left: 0, right: 0, bottom: 0, height: CENA_H },
    bola: {
        width: BOLA,
        height: BOLA,
        borderRadius: BOLA / 2,
        borderWidth: 3,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#08566E",
        shadowOpacity: 0.22,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    onda: { position: "absolute", width: BOLA, height: BOLA, borderRadius: BOLA / 2, borderWidth: 4 },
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
