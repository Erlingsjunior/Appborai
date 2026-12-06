/**
 * 💬 Conversas com o concierge: título curto e data. Deslizar para o lado mostra
 * Arquivar e Apagar (Apagar pede confirmação). As arquivadas ficam numa seção à parte.
 * Segurar o dedo na conversa também abre as ações, para quem não desliza.
 */
import React, { useRef, useState } from "react";
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Button } from "@/components/UI";
import { useI18n } from "@/hooks/useI18n";
import { useConciergeStore } from "@/stores/conciergeStore";
import { separarConversas, type Conversa } from "@/services/concierge/conversas";

const c = theme.colors;
const ACOES = 176;

function Linha({ conversa, onAbrir }: { conversa: Conversa; onAbrir: () => void }) {
    const { t, language } = useI18n();
    const arquivar = useConciergeStore((s) => s.arquivar);
    const apagar = useConciergeStore((s) => s.apagar);
    const x = useRef(new Animated.Value(0)).current;
    const aberta = useRef(false);
    const [confirmar, setConfirmar] = useState(false);

    const mover = (abrir: boolean) => {
        aberta.current = abrir;
        Animated.spring(x, { toValue: abrir ? -ACOES : 0, useNativeDriver: true, bounciness: 4 }).start();
    };

    const pan = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
            onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
            onPanResponderMove: (_, g) => x.setValue(Math.min(0, Math.max(-ACOES - 20, (aberta.current ? -ACOES : 0) + g.dx))),
            onPanResponderRelease: (_, g) => mover((aberta.current ? -ACOES : 0) + g.dx < -ACOES / 2),
            onPanResponderTerminate: () => mover(aberta.current),
        }),
    ).current;

    const data = new Date(conversa.updatedAt).toLocaleDateString(language, { day: "2-digit", month: "short" });
    const hora = new Date(conversa.updatedAt).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });

    if (confirmar) {
        return (
            <View style={[styles.row, styles.confirm]}>
                <Text style={styles.confirmText}>{t("conversas.apagarPergunta")}</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button label={t("conversas.cancelar")} variant="contorno" compact style={{ flex: 1 }} onPress={() => setConfirmar(false)} />
                    <Pressable onPress={() => apagar(conversa.id)} style={styles.btnApagar} accessibilityRole="button">
                        <Ionicons name="trash" size={16} color="#fff" />
                        <Text style={styles.btnApagarText}>{t("conversas.apagar")}</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.wrap}>
            <Animated.View style={[styles.acoes, { opacity: x.interpolate({ inputRange: [-24, 0], outputRange: [1, 0], extrapolate: "clamp" }) }]}>
                <Pressable
                    style={[styles.acao, { backgroundColor: c.primary }]}
                    onPress={() => {
                        mover(false);
                        arquivar(conversa.id, !conversa.archived);
                    }}
                    accessibilityRole="button"
                >
                    <Ionicons name={conversa.archived ? "arrow-undo" : "archive"} size={20} color="#fff" />
                    <Text style={styles.acaoText} numberOfLines={2}>
                        {conversa.archived ? t("conversas.desarquivar") : t("conversas.arquivar")}
                    </Text>
                </Pressable>
                <Pressable style={[styles.acao, { backgroundColor: c.error }]} onPress={() => setConfirmar(true)} accessibilityRole="button">
                    <Ionicons name="trash" size={20} color="#fff" />
                    <Text style={styles.acaoText}>{t("conversas.apagar")}</Text>
                </Pressable>
            </Animated.View>
            <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
                <Pressable
                    style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.primarySoft }]}
                    onPress={() => (aberta.current ? mover(false) : onAbrir())}
                    onLongPress={() => mover(!aberta.current)}
                    accessibilityRole="button"
                    accessibilityHint={t("conversas.dica")}
                >
                    <View style={styles.icone}>
                        <Ionicons name="chatbubble-ellipses" size={18} color={c.primaryDark} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.titulo} numberOfLines={1}>
                            {conversa.title}
                        </Text>
                        <Text style={styles.data}>
                            {data} · {hora}
                        </Text>
                    </View>
                    <Pressable onPress={() => mover(!aberta.current)} style={styles.mais} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${t("conversas.arquivar")} / ${t("conversas.apagar")}`}>
                        <Ionicons name="ellipsis-horizontal" size={20} color={c.text.secondary} />
                    </Pressable>
                </Pressable>
            </Animated.View>
        </View>
    );
}

export default function Conversas() {
    const { t } = useI18n();
    const router = useRouter();
    const conversas = useConciergeStore((s) => s.conversas);
    const abrir = useConciergeStore((s) => s.abrir);
    const nova = useConciergeStore((s) => s.nova);
    const { ativas, arquivadas } = separarConversas(conversas);
    const [verArquivadas, setVerArquivadas] = useState(false);

    const ir = (id: string) => {
        abrir(id);
        router.replace("/concierge");
    };

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <View style={styles.header}>
                <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/concierge"))} style={styles.voltar} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={8}>
                    <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                </Pressable>
                <Text style={styles.hTitle}>{t("conversas.titulo")}</Text>
            </View>
            <ScrollView contentContainerStyle={styles.list}>
                <Button
                    label={t("conversas.nova")}
                    icon="create-outline"
                    onPress={() => {
                        nova();
                        router.replace("/concierge");
                    }}
                />
                {ativas.length ? <Text style={styles.dica}>{t("conversas.dica")}</Text> : <Text style={styles.vazia}>{t("conversas.vazia")}</Text>}
                {ativas.map((cv) => (
                    <Linha key={cv.id} conversa={cv} onAbrir={() => ir(cv.id)} />
                ))}
                {arquivadas.length ? (
                    <View style={{ gap: 10, marginTop: 8 }}>
                        <Pressable onPress={() => setVerArquivadas(!verArquivadas)} style={styles.secao} accessibilityRole="button">
                            <Ionicons name="archive-outline" size={18} color={c.text.secondary} />
                            <Text style={styles.secaoText}>
                                {t("conversas.arquivadas")} ({arquivadas.length})
                            </Text>
                            <Ionicons name={verArquivadas ? "chevron-up" : "chevron-down"} size={18} color={c.text.secondary} />
                        </Pressable>
                        {verArquivadas ? arquivadas.map((cv) => <Linha key={cv.id} conversa={cv} onAbrir={() => ir(cv.id)} />) : null}
                    </View>
                ) : null}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
    voltar: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
    hTitle: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    list: { padding: 16, gap: 10, paddingBottom: 40 },
    dica: { fontSize: 13, color: c.text.secondary, marginTop: 4 },
    vazia: { fontSize: 15, lineHeight: 22, color: c.text.secondary, textAlign: "center", marginTop: 24, paddingHorizontal: 12 },
    wrap: { borderRadius: theme.borderRadius.lg, overflow: "hidden", backgroundColor: c.surface },
    acoes: { position: "absolute", right: 0, top: 0, bottom: 0, width: ACOES, flexDirection: "row" },
    acao: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4 },
    acaoText: { color: "#fff", fontSize: 13, fontWeight: "700", textAlign: "center" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border },
    icone: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    mais: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    titulo: { fontSize: 15, fontWeight: "700", color: c.text.primary },
    data: { fontSize: 13, color: c.text.secondary },
    confirm: { flexDirection: "column", alignItems: "stretch", gap: 10, borderColor: c.error },
    confirmText: { fontSize: 15, color: c.text.primary, fontWeight: "600" },
    btnApagar: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: c.error, borderRadius: 999, minHeight: 44 },
    btnApagarText: { color: "#fff", fontSize: 14, fontWeight: "700" },
    secao: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
    secaoText: { flex: 1, fontSize: 15, fontWeight: "700", color: c.text.secondary },
});
