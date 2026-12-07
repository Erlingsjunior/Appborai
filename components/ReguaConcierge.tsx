/**
 * 📏 Régua do chat, logo abaixo de "Seu concierge":
 *   Região:  [Todas] [Litoral] [Serra] [Interior]
 *   Gasto por item:  ●━━━━○────────  até R$ 200
 * Tudo o que o concierge oferece fica dentro dela (o pedido leva region e budgetMax).
 * Com o teclado aberto, vira uma linha só ("Litoral · até R$ 200"), que abre ao tocar.
 */
import React, { useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { usePrefsStore } from "@/stores/prefsStore";
import { PARADAS_GASTO, REGIOES_REGUA, paradaNoPonto, type RegiaoRegua } from "@/services/concierge/foco";

const c = theme.colors;
const BOLA = 22;

function rotuloGasto(v: number, t: (k: string, p?: Record<string, string | number>) => string, language: string) {
    return v > 0 ? t("regua.ate", { v: v.toLocaleString(language) }) : t("regua.semLimite");
}

/** Controle deslizante com paradas (100, 200, 400, 800, sem limite): arrastar ou tocar no trilho. */
function GastoDeslizante({ valor, onMudar, rotulo }: { valor: number; onMudar: (v: number) => void; rotulo: string }) {
    const [largura, setLargura] = useState(0);
    const larguraRef = useRef(0);
    const iAtual = Math.max(0, PARADAS_GASTO.indexOf(valor));
    const ultimo = PARADAS_GASTO.length - 1;
    const onMudarRef = useRef(onMudar);
    onMudarRef.current = onMudar;
    const escolher = (x: number) => {
        const w = larguraRef.current - BOLA;
        if (w <= 0) return;
        onMudarRef.current(PARADAS_GASTO[paradaNoPonto((x - BOLA / 2) / w)]);
    };
    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (e) => escolher(e.nativeEvent.locationX),
            onPanResponderMove: (e) => escolher(e.nativeEvent.locationX),
        }),
    ).current;
    const pos = largura ? (iAtual / ultimo) * (largura - BOLA) : 0;
    return (
        <View
            style={styles.trilhoArea}
            onLayout={(e: LayoutChangeEvent) => {
                larguraRef.current = e.nativeEvent.layout.width;
                setLargura(e.nativeEvent.layout.width);
            }}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={rotulo}
            accessibilityValue={{ text: rotulo }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) => {
                const n = e.nativeEvent.actionName === "increment" ? Math.min(ultimo, iAtual + 1) : Math.max(0, iAtual - 1);
                onMudar(PARADAS_GASTO[n]);
            }}
            {...pan.panHandlers}
        >
            <View pointerEvents="none" style={styles.trilho} />
            <View pointerEvents="none" style={[styles.trilhoCheio, { width: pos }]} />
            {PARADAS_GASTO.map((_, i) => (
                <View key={i} pointerEvents="none" style={[styles.parada, { left: largura ? (i / ultimo) * (largura - BOLA) + BOLA / 2 - 2 : 0 }, i <= iAtual && { backgroundColor: "#fff" }]} />
            ))}
            <View pointerEvents="none" style={[styles.bola, { left: pos }]} />
        </View>
    );
}

export function ReguaConcierge({ compacta }: { compacta?: boolean }) {
    const { t, language } = useI18n();
    const regiao = usePrefsStore((s) => s.regiao);
    const gastoMax = usePrefsStore((s) => s.gastoMax);
    const setRegiao = usePrefsStore((s) => s.setRegiao);
    const setGastoMax = usePrefsStore((s) => s.setGastoMax);
    const [aberta, setAberta] = useState(false);
    const nomeRegiao = (r: RegiaoRegua) => (r ? t(`regioes.${r}`) : t("regua.todas"));
    const gasto = rotuloGasto(gastoMax, t, language);

    if (compacta && !aberta) {
        return (
            <Pressable onPress={() => setAberta(true)} style={styles.resumo} accessibilityRole="button" accessibilityLabel={t("regua.ajustar")}>
                <Ionicons name="options-outline" size={15} color={c.primaryDark} />
                <Text style={styles.resumoText} numberOfLines={1}>
                    {nomeRegiao(regiao)} · {gasto}
                </Text>
                <Ionicons name="chevron-down" size={14} color={c.primaryDark} />
            </Pressable>
        );
    }

    return (
        <View style={styles.regua}>
            <View style={styles.linha}>
                <Ionicons name="location-outline" size={15} color={c.primaryDark} accessibilityLabel={t("regua.regiao")} />
                {REGIOES_REGUA.map((r) => {
                    const on = regiao === r;
                    return (
                        <Pressable
                            key={r || "todas"}
                            onPress={() => setRegiao(r)}
                            style={[styles.seg, on && styles.segOn]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on }}
                            accessibilityLabel={`${t("regua.regiao")}: ${nomeRegiao(r)}`}
                        >
                            <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>
                                {nomeRegiao(r)}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
            <View style={styles.linha}>
                <Ionicons name="wallet-outline" size={15} color={c.primaryDark} />
                <Text style={styles.gastoRotulo}>{t("regua.gasto")}</Text>
                <GastoDeslizante valor={gastoMax} onMudar={setGastoMax} rotulo={`${t("regua.gasto")}: ${gasto}`} />
                <Text style={styles.gastoValor} numberOfLines={1}>
                    {gasto}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    regua: { paddingHorizontal: 12, paddingVertical: 8, gap: 6, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
    linha: { flexDirection: "row", alignItems: "center", gap: 6 },
    seg: { flex: 1, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: c.background, borderWidth: 1, borderColor: c.border, paddingHorizontal: 4 },
    segOn: { backgroundColor: c.primary, borderColor: c.primary },
    segText: { fontSize: 12.5, fontWeight: "600", color: c.text.primary },
    segTextOn: { color: "#fff" },
    gastoRotulo: { fontSize: 12.5, fontWeight: "600", color: c.text.primary },
    gastoValor: { fontSize: 12.5, fontWeight: "700", color: c.primaryDark, minWidth: 82, textAlign: "right" },
    trilhoArea: { flex: 1, height: 32, justifyContent: "center" },
    trilho: { position: "absolute", left: BOLA / 2, right: BOLA / 2, height: 4, borderRadius: 2, backgroundColor: "#C9D3D8" },
    trilhoCheio: { position: "absolute", left: BOLA / 2, height: 4, borderRadius: 2, backgroundColor: c.primary },
    parada: { position: "absolute", width: 4, height: 4, borderRadius: 2, backgroundColor: "#8A949C" },
    bola: {
        position: "absolute",
        width: BOLA,
        height: BOLA,
        borderRadius: BOLA / 2,
        backgroundColor: "#fff",
        borderWidth: 2,
        borderColor: c.primary,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    resumo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 7,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
    },
    resumoText: { flex: 1, fontSize: 12.5, fontWeight: "600", color: c.primaryDark },
});
