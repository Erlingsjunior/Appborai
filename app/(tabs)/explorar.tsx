/** Explorar — todos os parceiros: busca, tipo de atividade e região. (O mapa entra depois.) */
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Chip, DemoBadge, FirstHere } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { catalogo } from "@/services/catalogo";
import { CATEGORIES, type Category, type Region } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";

const c = theme.colors;
const REGIONS: Region[] = ["litoral", "serra", "interior"];

const norm = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");

export default function Explorar() {
    const { t } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const params = useLocalSearchParams<{ categoria?: Category }>();
    const [cat, setCat] = useState<Category | "todos">(params.categoria ?? "todos");
    const [region, setRegion] = useState<Region | "todas">("todas");
    const [q, setQ] = useState("");
    useEffect(() => {
        if (params.categoria) setCat(params.categoria);
    }, [params.categoria]);

    const places = catalogo.places();
    const list = useMemo(() => {
        const words = norm(q).split(/\s+/).filter(Boolean);
        return places
            .filter((p) => cat === "todos" || p.category === cat)
            .filter((p) => region === "todas" || p.region === region)
            .filter((p) => {
                if (!words.length) return true;
                const hay = norm([p.name, p.city, t(`subtipos.${p.subtype}`), t(`categorias.${p.category}`), ...p.tags.map(tx), ...p.menu.map((m) => tx(m.name))].join(" "));
                return words.every((w) => hay.includes(w));
            })
            .sort((a, b) => b.rating - a.rating || b.visits - a.visits);
    }, [places, cat, region, q, t, tx]);

    const clear = () => {
        setQ("");
        setCat("todos");
        setRegion("todas");
    };

    return (
        <Screen>
            <View style={styles.head}>
                <Text style={styles.title}>{t("explorar.titulo")}</Text>
                <DemoBadge />
            </View>
            <Text style={styles.sub}>{places.length ? t("explorar.sub", { n: places.length }) : t("vazio.explorarSub")}</Text>

            <View style={styles.search}>
                <Ionicons name="search" size={18} color={c.text.secondary} />
                <TextInput
                    value={q}
                    onChangeText={setQ}
                    placeholder={t("explorar.buscar")}
                    placeholderTextColor={c.text.secondary}
                    style={styles.searchInput}
                    returnKeyType="search"
                    accessibilityLabel={t("explorar.buscar")}
                />
                {q ? (
                    <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("explorar.limpar")}>
                        <Ionicons name="close-circle" size={18} color={c.text.secondary} />
                    </Pressable>
                ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {(["todos", ...CATEGORIES] as const).map((k) => (
                    <Chip key={k} label={k === "todos" ? t("explorar.todos") : t(`categorias.${k}`)} selected={k === cat} onPress={() => setCat(k)} />
                ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingTop: 0 }]}>
                {(["todas", ...REGIONS] as const).map((k) => (
                    <Chip
                        key={k}
                        icon={k === "todas" ? "map-outline" : "location-outline"}
                        tone="mare"
                        label={k === "todas" ? t("regioes.todas") : t(`regioes.${k}`)}
                        selected={k === region}
                        onPress={() => setRegion(k)}
                    />
                ))}
            </ScrollView>

            {!places.length ? (
                <FirstHere
                    icon="storefront-outline"
                    title={t("vazio.lugaresTitulo")}
                    text={t("vazio.lugaresTexto")}
                    action={t("vazio.falarConcierge")}
                    onAction={() => router.push("/concierge")}
                />
            ) : list.length ? (
                <View style={{ gap: 14 }}>
                    <Text style={styles.count}>{t("explorar.achados", { n: list.length })}</Text>
                    {list.map((p) => (
                        <PlaceCard key={p.id} place={p} wide />
                    ))}
                </View>
            ) : (
                <FirstHere icon="search-outline" title={t("explorar.nadaTitulo")} text={t("explorar.nadaTexto")} action={t("explorar.verTudo")} onAction={clear} />
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    search: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: c.surface,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: c.border,
        paddingHorizontal: 16,
        height: 50,
        marginTop: 14,
    },
    searchInput: { flex: 1, fontSize: 15, color: c.text.primary, height: "100%" },
    chips: { gap: 8, paddingVertical: 12, paddingRight: 16 },
    count: { fontSize: 13, color: c.text.secondary, fontWeight: "600" },
});
