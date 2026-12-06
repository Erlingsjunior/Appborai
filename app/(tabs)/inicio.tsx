/** 2 · Início — "Já decidiu o que vai conhecer hoje?" + parceiros perto. */
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Avatar, Chip, SectionTitle } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { PLACES, TRAVELLER, type Category } from "@/data/sample";
import { useI18n } from "@/hooks/useI18n";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useAuthStore } from "@/stores/authStore";

const c = theme.colors;

const SHORTCUTS: { key: Category; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: "comer", icon: "restaurant-outline" },
    { key: "beber", icon: "wine-outline" },
    { key: "aulas", icon: "school-outline" },
    { key: "passeios", icon: "boat-outline" },
];

export default function Inicio() {
    const { t } = useI18n();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const send = useConciergeStore((s) => s.send);
    const greet = useConciergeStore((s) => s.greet);
    const [text, setText] = useState("");
    const first = (user?.name ?? TRAVELLER.name).split(" ")[0];

    const ask = (q: string) => {
        greet();
        send(q);
        setText("");
        router.push("/concierge");
    };

    return (
        <Screen>
            <View style={styles.top}>
                <View style={{ flex: 1 }}>
                    <View style={styles.city}>
                        <Ionicons name="location" size={14} color={c.primary} />
                        <Text style={styles.cityText}>{TRAVELLER.city}</Text>
                    </View>
                    <Text style={styles.hello}>{t("inicio.bomDia", { nome: first })}</Text>
                </View>
                <Avatar name={user?.name ?? TRAVELLER.name} size={42} />
            </View>

            <Text style={styles.title}>{t("inicio.pergunta")}</Text>

            <View style={styles.askBox}>
                <Ionicons name="sparkles" size={18} color={c.primary} />
                <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={t("inicio.campo")}
                    placeholderTextColor={c.text.secondary}
                    style={styles.askInput}
                    onSubmitEditing={() => text.trim() && ask(text)}
                    returnKeyType="send"
                />
                <Pressable
                    onPress={() => (text.trim() ? ask(text) : ask(t("concierge.exemploPedido")))}
                    style={styles.send}
                    accessibilityRole="button"
                    accessibilityLabel={t("concierge.enviar")}
                >
                    <Ionicons name="arrow-up" size={18} color="#fff" />
                </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                <Chip label={t("inicio.sugestoes.jantar")} tone="mare" onPress={() => ask(t("inicio.sugestoes.jantar"))} />
                <Chip label={t("inicio.sugestoes.surf")} tone="mare" onPress={() => ask(t("inicio.sugestoes.surf"))} />
                <Chip label={t("inicio.sugestoes.bar")} tone="mare" onPress={() => ask(t("inicio.sugestoes.bar"))} />
                <Chip label={t("inicio.sugestoes.barco")} tone="mare" onPress={() => ask(t("inicio.sugestoes.barco"))} />
            </ScrollView>

            <View style={styles.shortcuts}>
                {SHORTCUTS.map((s) => (
                    <Pressable
                        key={s.key}
                        style={({ pressed }) => [styles.shortcut, pressed && { backgroundColor: c.primarySoft }]}
                        onPress={() => router.push({ pathname: "/explorar", params: { categoria: s.key } })}
                        accessibilityRole="button"
                    >
                        <View style={styles.shortcutIcon}>
                            <Ionicons name={s.icon} size={22} color={c.primary} />
                        </View>
                        <Text style={styles.shortcutText}>{t(`categorias.${s.key}`)}</Text>
                    </Pressable>
                ))}
            </View>

            <View style={styles.pulse}>
                <View style={styles.pulseDot} />
                <Text style={styles.pulseText}>{t("inicio.agora")}</Text>
            </View>

            <SectionTitle title={t("inicio.perto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                {PLACES.slice(0, 4).map((p) => (
                    <PlaceCard key={p.id} place={p} />
                ))}
            </ScrollView>

            <View style={{ height: 24 }} />
            <SectionTitle title={t("inicio.amanhecer")} />
            <PlaceCard place={PLACES[4]} wide />
        </Screen>
    );
}

const styles = StyleSheet.create({
    top: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
    city: { flexDirection: "row", alignItems: "center", gap: 4 },
    cityText: { color: c.primary, fontWeight: "600", fontSize: 13 },
    hello: { fontSize: 15, color: c.text.secondary, marginTop: 2 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, lineHeight: 34, color: c.text.primary, letterSpacing: -0.3, marginBottom: 16 },
    askBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: c.surface,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: c.border,
        paddingLeft: 16,
        paddingRight: 6,
        height: 56,
    },
    askInput: { flex: 1, fontSize: 15, color: c.text.primary, height: "100%" },
    send: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
    chips: { gap: 8, paddingVertical: 14, paddingRight: 16 },
    shortcuts: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
    shortcut: { alignItems: "center", gap: 6, padding: 6, borderRadius: theme.borderRadius.md, width: "24%" },
    shortcutIcon: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: "center",
        justifyContent: "center",
    },
    shortcutText: { fontSize: 13, color: c.text.primary, fontWeight: "500", textAlign: "center" },
    pulse: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.sunSoft, padding: 12, borderRadius: theme.borderRadius.md, marginBottom: 20 },
    pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun },
    pulseText: { flex: 1, fontSize: 13, color: "#7A4F0E", lineHeight: 18 },
});
