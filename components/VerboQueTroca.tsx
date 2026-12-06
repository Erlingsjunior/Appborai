/**
 * ✨ "Já decidiu o que vai [conhecer] hoje?" — só o verbo vai se trocando (fica 1,6 s parado,
 * sobe e some em ~300 ms; a primeira troca vem 1,2 s depois de a tela abrir), na cor de destaque. A largura fica fixa na maior palavra, para nada pular.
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
    const [largura, setLargura] = useState(0);
    const [parado, setParado] = useState(true);
    const anim = useRef(new Animated.Value(1)).current;
    const medidas = useRef<Record<string, number>>({});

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
            if (parado || verbos.length < 2) return;
            let timer: ReturnType<typeof setTimeout>;
            const trocar = () => {
                Animated.timing(anim, { toValue: 0, duration: TROCA / 2, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
                    setI((x) => proximoVerbo(x, verbos.length));
                    anim.setValue(2);
                    Animated.timing(anim, { toValue: 1, duration: TROCA / 2, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
                });
                timer = setTimeout(trocar, TROCA + PARADA);
            };
            timer = setTimeout(trocar, PRIMEIRA);
            return () => {
                clearTimeout(timer);
                anim.setValue(1);
            };
        }, [parado, verbos.length, anim]),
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
                <View style={{ width: largura || undefined, overflow: "hidden" }}>
                    <Animated.Text style={[style, styles.verbo, { transform: [{ translateY }], opacity }]} numberOfLines={1}>
                        {verbo}
                    </Animated.Text>
                </View>
                <Text style={style}> {depois}</Text>
            </View>
            {/* Medidas escondidas: a largura do espaço do verbo é a da maior palavra. */}
            <View style={styles.medir} pointerEvents="none" importantForAccessibility="no-hide-descendants">
                {verbos.map((v) => (
                    <Text
                        key={v}
                        style={[style, styles.verbo]}
                        onLayout={(e) => {
                            medidas.current[v] = e.nativeEvent.layout.width;
                            if (Object.keys(medidas.current).length >= verbos.length) setLargura(Math.ceil(Math.max(...Object.values(medidas.current))) + 4);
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
    linha: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" },
    verbo: { color: theme.colors.primary, marginBottom: 0 },
    medir: { position: "absolute", opacity: 0, left: 0, top: 0, flexDirection: "column", alignItems: "flex-start" },
});
