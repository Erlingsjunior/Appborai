/** 2 · Início — "Já decidiu o que vai conhecer hoje?" + parceiros perto. */
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Chip, DemoBadge, FirstHere, SectionTitle } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { Wordmark } from "@/components/Brand/Wordmark";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { Category, Region } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useAuthStore } from "@/stores/authStore";
import { CHAMADAS } from "@/services/chamadas";
import { VerboQueTroca } from "@/components/VerboQueTroca";
import { dividirPergunta } from "@/services/verbos";
import { tocarSino } from "@/services/sinoSom";
import { usePrefsStore } from "@/stores/prefsStore";

const c = theme.colors;

/** Atalhos: categorias abrem o Explorar filtrado; "Negócios" (ainda sem lugares próprios) pede ao concierge. */
const SHORTCUTS: { key: Category | "negocios"; icon: keyof typeof Ionicons.glyphMap }[] = [
    ...(["comer", "experiencias", "passeios", "hospedagem", "cultura"] as const).map((key) => ({ key, icon: CATEGORY_ICON[key] })),
    { key: "negocios", icon: "briefcase-outline" },
];

export default function Inicio() {
    const { t, tList } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const send = useConciergeStore((s) => s.send);
    const nova = useConciergeStore((s) => s.nova);
    const chamar = useConciergeStore((s) => s.chamar);
    const [text, setText] = useState("");
    const [regioes, setRegioes] = useState(false);
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null);
    const first = me.name.split(" ")[0];

    const places = catalogo.places();
    const near = useMemo(() => [...places].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6), [places]);
    const early = useMemo(
        () => places.filter((p) => p.category === "experiencias" || p.category === "passeios").sort((a, b) => b.rating - a.rating)[0],
        [places],
    );
    const ready = catalogo.conversations();
    const comVaga = useMemo(() => places.filter(CHAMADAS[0].filtro).length, [places]);

    const ask = (q: string) => {
        nova();
        send(q);
        setText("");
        router.push("/concierge");
    };

    return (
        <Screen>
            {/* Topo: tudo aqui faz algo ao toque. Marca à esquerda, conversa com o concierge à direita. */}
            <View style={styles.top}>
                <Wordmark size={26} />
                <Pressable
                    onPress={() => {
                        tocarSino(usePrefsStore.getState().somDoSino);
                        chamar();
                        router.push("/concierge");
                    }}
                    style={({ pressed }) => [styles.chatBtn, pressed && { backgroundColor: c.primarySoft }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("inicio.abrirConcierge")}
                    hitSlop={6}
                >
                    <Sino size={26} color={c.primary} />
                </Pressable>
            </View>
            <View style={styles.subTop}>
                <Pressable
                    onPress={() => setRegioes((v) => !v)}
                    style={({ pressed }) => [styles.city, pressed && { backgroundColor: c.primarySoft }]}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: regioes }}
                >
                    <Ionicons name="location" size={14} color={c.primary} />
                    <Text style={styles.cityText}>{t("inicio.regiao")}</Text>
                    <Ionicons name={regioes ? "chevron-up" : "chevron-down"} size={14} color={c.primary} />
                </Pressable>
                <DemoBadge />
            </View>
            {regioes ? (
                <View style={styles.regionRow}>
                    {(["litoral", "serra", "interior"] as Region[]).map((r) => (
                        <Chip
                            key={r}
                            label={t(`regioes.${r}`)}
                            icon="location-outline"
                            tone="mare"
                            onPress={() => {
                                setRegioes(false);
                                router.push({ pathname: "/explorar", params: { regiao: r } });
                            }}
                        />
                    ))}
                </View>
            ) : null}

            <View style={styles.titleBox}>
                <Text style={[styles.title, styles.hello]}>{(first ? t("inicio.bomDia", { nome: first }) : t("inicio.bomDiaSemNome")).replace(/[!.]?$/, ".")}</Text>
                <VerboQueTroca {...dividirPergunta(t("inicio.pergunta"))} verbos={tList("inicio.verbos")} style={styles.title} />
            </View>

            <View style={styles.askBox}>
                <Sino size={20} color={c.primary} />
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
                    onPress={() => (text.trim() ? ask(text) : ask(ready[0] ? tx(ready[0].ask) : t("concierge.exemploPedido")))}
                    style={styles.send}
                    accessibilityRole="button"
                    accessibilityLabel={t("concierge.enviar")}
                >
                    <Ionicons name="arrow-up" size={18} color="#fff" />
                </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {ready.length
                    ? ready.map((r) => <Chip key={r.id} label={tx(r.title)} tone="resposta" icon="chatbubble-ellipses-outline" onPress={() => ask(tx(r.ask))} />)
                    : [<Chip key="ex" label={t("inicio.sugestoes.jantar")} tone="resposta" icon="chatbubble-ellipses-outline" onPress={() => ask(t("concierge.exemploPedido"))} />]}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.shortcutsScroll} contentContainerStyle={styles.shortcuts}>
                {SHORTCUTS.map((s) => (
                    <Pressable
                        key={s.key}
                        style={({ pressed }) => [styles.shortcut, pressed && { backgroundColor: c.primarySoft }]}
                        onPress={() => (s.key === "negocios" ? ask(t("inicio.negociosPedido")) : router.push({ pathname: "/explorar", params: { categoria: s.key } }))}
                        accessibilityRole="button"
                    >
                        <View style={styles.shortcutIcon}>
                            <Ionicons name={s.icon} size={22} color={c.primary} />
                        </View>
                        <Text style={styles.shortcutText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                            {s.key === "negocios" ? t("inicio.negocios") : t(`categorias.${s.key}`)}
                        </Text>
                    </Pressable>
                ))}
            </ScrollView>

            {comVaga ? (
                <Pressable
                    style={({ pressed }) => [styles.pulse, pressed && styles.pulsePressed]}
                    onPress={() => router.push({ pathname: "/explorar", params: { chamada: "vagaAgora" } })}
                    accessibilityRole="button"
                >
                    <View style={styles.pulseDot} />
                    <Text style={styles.pulseText}>{t("inicio.agora", { n: comVaga })}</Text>
                    <Text style={styles.pulseVer}>{t("inicio.ver")}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#7A4F0E" />
                </Pressable>
            ) : (
                <View style={styles.pulse}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.pulseText}>{t("vazio.inicioPulso")}</Text>
                </View>
            )}

            {places.length ? (
                <>
                    <SectionTitle title={t("inicio.perto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                        {near.map((p) => (
                            <PlaceCard key={p.id} place={p} />
                        ))}
                    </ScrollView>
                    {early ? (
                        <>
                            <View style={{ height: 24 }} />
                            <SectionTitle title={t("inicio.amanhecer")} />
                            <PlaceCard place={early} wide />
                        </>
                    ) : null}
                </>
            ) : (
                <FirstHere
                    icon="compass-outline"
                    title={t("vazio.lugaresTitulo")}
                    text={t("vazio.lugaresTexto")}
                    action={t("vazio.falarConcierge")}
                    onAction={() => router.push("/concierge")}
                />
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    chatBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    subTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2, marginBottom: 14 },
    city: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 8, marginLeft: -8, borderRadius: theme.borderRadius.full },
    cityText: { color: c.primary, fontWeight: "600", fontSize: 13 },
    regionRow: { flexDirection: "row", gap: 8, marginTop: -6, marginBottom: 14 },
    hello: { fontFamily: theme.font.medium, fontSize: 16, lineHeight: 26, color: c.text.secondary, letterSpacing: 0 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, lineHeight: 34, color: c.text.primary, letterSpacing: -0.3 },
    titleBox: { marginBottom: 16 },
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
    shortcutsScroll: { marginHorizontal: -16, marginBottom: 18, flexGrow: 0 },
    shortcuts: { flexDirection: "row", gap: 4, paddingHorizontal: 12 },
    shortcut: { alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 0, borderRadius: theme.borderRadius.md, width: 80 },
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
    shortcutText: { fontSize: 12, color: c.text.primary, fontWeight: "500", textAlign: "center" },
    pulse: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.sunSoft, padding: 12, borderRadius: theme.borderRadius.md, marginBottom: 20 },
    pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun },
    pulsePressed: { backgroundColor: "#F8E2BC", transform: [{ scale: 0.99 }] },
    pulseText: { flex: 1, fontSize: 13, color: "#7A4F0E", lineHeight: 18 },
    pulseVer: { fontSize: 13, color: "#7A4F0E", fontWeight: "700" },
});
