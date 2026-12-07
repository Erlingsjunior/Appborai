/**
 * ✨ "Já decidiu o que vai [conhecer] hoje?" — só o verbo vai se trocando (fica 1,6 s parado,
 * sobe e some; a primeira troca vem 1,2 s depois de a tela abrir), na cor de destaque.
 * Sem largura fixa: o espaço do verbo anima (~300 ms) até o tamanho da palavra nova e o "hoje?"
 * desliza junto, colado. Nunca sobra vão.
 * Com "reduzir movimento" ligado, fica parado no primeiro verbo. O leitor de tela lê a frase com ele.
 * A troca para quando a tela sai de foco.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type TextStyle } from "react-native";
import { useFocusEffect } from "expo-router";
import { theme } from "@/constants/Theme";
import { proximoVerbo } from "@/services/verbos";

/** primeira troca depois de a tela abrir */
const PRIMEIRA = 1200;
/** quanto cada palavra fica parada */
const PARADA = 1600;
const TROCA = 300;

export function VerboQueTroca({ antes, depois, verbos, style }: { antes: string; depois: string; verbos: string[]; style: TextStyle }) {
    const [i, setI] = useState(0);
    const [medido, setMedido] = useState(false);
    const [altura, setAltura] = useState(0);
    const largura = useRef(new Animated.Value(0)).current;
    const [parado, setParado] = useState(true);
    const anim = useRef(new Animated.Value(1)).current;
    const medidas = useRef<Record<string, number>>({});
    // tList devolve uma lista nova a cada render: a troca depende só do conteúdo.
    const verbosRef = useRef(verbos);
    verbosRef.current = verbos;
    const chave = verbos.join("|");

    useEffect(() => {
        let vivo = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((r) => vivo && setParado(r))
            .catch(() => vivo && setParado(false));
        const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (r) => {
            setParado(r);
            if (r) setI(0);
        });
        return () => {
            vivo = false;
            sub.remove();
        };
    }, []);

    useFocusEffect(
        useCallback(() => {
            const verbos = verbosRef.current;
            if (parado || verbos.length < 2) return;
            let timer: ReturnType<typeof setTimeout>;
            let atual = 0;
            const trocar = () => {
                const prox = proximoVerbo(atual, verbos.length);
                Animated.timing(anim, { toValue: 0, duration: TROCA / 2, easing: Easing.in(Easing.quad), useNativeDriver: false }).start(() => {
                    atual = prox;
                    setI(prox);
                    anim.setValue(2);
                    Animated.parallel([
                        // o espaço vai até o tamanho da palavra nova, e o "hoje?" vem junto
                        Animated.timing(largura, { toValue: medidas.current[verbos[prox]] ?? 0, duration: TROCA, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
                        Animated.timing(anim, { toValue: 1, duration: TROCA, easing: Easing.out(Easing.quad), useNativeDriver: false }),
                    ]).start();
                });
                timer = setTimeout(trocar, TROCA / 2 + TROCA + PARADA);
            };
            timer = setTimeout(trocar, PRIMEIRA);
            return () => {
                clearTimeout(timer);
                anim.stopAnimation();
                largura.stopAnimation();
                anim.setValue(1);
                setI(0);
                largura.setValue(medidas.current[verbos[0]] ?? 0);
            };
        }, [parado, chave, anim, largura]),
    );

    const verbo = verbos[parado ? 0 : i] ?? verbos[0] ?? "";
    const frase = `${antes} ${verbos[0] ?? ""} ${depois}`.replace(/\s+/g, " ").trim();
    // 1 → 0: sobe e some. Depois 2 → 1: a nova palavra entra de baixo.
    const translateY = anim.interpolate({ inputRange: [0, 1, 2], outputRange: [-10, 0, 10] });
    const opacity = anim.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] });

    return (
        <View accessible accessibilityRole="header" accessibilityLabel={frase}>
            <Text style={style} importantForAccessibility="no-hide-descendants">
                {antes}
            </Text>
            <View style={styles.linha} importantForAccessibility="no-hide-descendants">
                {/* Até medir, a palavra fica no fluxo normal (sem caixa nenhuma). Depois, a caixa acompanha a palavra. */}
                <Animated.View style={medido ? { width: largura, height: altura, overflow: "hidden" } : undefined}>
                    <Animated.Text style={[style, styles.verbo, medido && styles.solto, { transform: [{ translateY }], opacity }]} numberOfLines={1}>
                        {verbo}
                    </Animated.Text>
                </Animated.View>
                <Text style={style}> {depois}</Text>
            </View>
            {/* Medidas escondidas: a largura de cada palavra, para a caixa ir até ela. */}
            <View style={styles.medir} pointerEvents="none" importantForAccessibility="no-hide-descendants">
                {verbos.map((v) => (
                    <Text
                        key={v}
                        style={[style, styles.verbo]}
                        onLayout={(e) => {
                            medidas.current[v] = Math.ceil(e.nativeEvent.layout.width) + 1;
                            if (v === verbos[0]) setAltura(Math.ceil(e.nativeEvent.layout.height));
                            if (Object.keys(medidas.current).length >= verbos.length && !medido) {
                                largura.setValue(medidas.current[verbos[parado ? 0 : i]] ?? 0);
                                setMedido(true);
                            }
                        }}
                    >
                        {v}
                    </Text>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    linha: { flexDirection: "row", alignItems: "flex-end", flexWrap: "nowrap" },
    solto: { position: "absolute", left: 0, top: 0, width: 400 },
    verbo: { color: theme.colors.primary, marginBottom: 0 },
    medir: { position: "absolute", opacity: 0, left: 0, top: 0, flexDirection: "column", alignItems: "flex-start" },
});
