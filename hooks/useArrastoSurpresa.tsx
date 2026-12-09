/**
 * Arrastar da esquerda para a direita, começando no corpo da tela, abre a saída surpresa.
 * - A beirada (32 dp) fica para o "voltar" do Android.
 * - Os carrosséis ganham: eles pegam o arrasto horizontal antes (o gesto aqui só vale se ninguém por baixo quis).
 * - Só movimento claramente horizontal; rolar a tela continua igual.
 * Enquanto arrasta, o sininho dourado entra pela esquerda acompanhando o dedo.
 */
import React, { useRef } from "react";
import { Animated, PanResponder, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";

const BEIRADA = 32;
const MARINHO = "#0D2B3E";

export function useArrastoSurpresa() {
    const router = useRouter();
    const { t } = useI18n();
    const { width } = useWindowDimensions();
    const prog = useRef(new Animated.Value(0)).current;
    const largura = useRef(width);
    largura.current = width;
    const LIMIAR = 0.28;

    const pan = useRef(
        PanResponder.create({
            // não é "Capture": quem está por baixo (carrossel, lista) decide primeiro
            onMoveShouldSetPanResponder: (_e, g) => {
                const x0 = g.moveX - g.dx; // x0 só existe depois que o gesto é aceito
                if (x0 < BEIRADA || x0 > largura.current - BEIRADA) return false;
                return g.dx > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 2;
            },
            onPanResponderMove: (_e, g) => prog.setValue(Math.max(0, Math.min(1, g.dx / (largura.current * LIMIAR * 1.6)))),
            onPanResponderRelease: (_e, g) => {
                const abre = g.dx > largura.current * LIMIAR || g.vx > 0.6;
                Animated.timing(prog, { toValue: 0, duration: 180, useNativeDriver: true }).start();
                if (abre) router.push("/surpresa");
            },
            onPanResponderTerminate: () => Animated.timing(prog, { toValue: 0, duration: 180, useNativeDriver: true }).start(),
        }),
    ).current;

    const dica = (
        <Animated.View
            pointerEvents="none"
            style={[
                styles.dica,
                {
                    opacity: prog.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 1] }),
                    transform: [{ translateX: prog.interpolate({ inputRange: [0, 1], outputRange: [-90, 18] }) }],
                },
            ]}
        >
            <View style={styles.bola}>
                <Sino size={30} color={MARINHO} strokeWidth={2.2} />
            </View>
            <Animated.Text style={[styles.texto, { opacity: prog.interpolate({ inputRange: [0, 0.6, 0.62], outputRange: [0, 0, 1] }) }]}>{t("surpresa.arraste")}</Animated.Text>
        </Animated.View>
    );

    return { panHandlers: pan.panHandlers, dica };
}

const styles = StyleSheet.create({
    dica: { position: "absolute", left: 0, top: "42%", flexDirection: "row", alignItems: "center", gap: 10, zIndex: 50, elevation: 12 },
    bola: { width: 62, height: 62, borderRadius: 31, backgroundColor: theme.colors.sun, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, elevation: 8 },
    texto: { backgroundColor: MARINHO, color: "#fff", fontWeight: "700", fontSize: 14, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, overflow: "hidden" },
});
