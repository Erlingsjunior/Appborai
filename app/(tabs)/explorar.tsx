/**
 * Explorar — todos os parceiros: chamadas por assunto, busca, tipo de atividade e região. (O mapa entra depois.)
 * ?chamada=vagaAgora (vinda do Início) abre já filtrado; o número de cada chamada é contado do catálogo.
 */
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
import { chamada as acharChamada, chamadasComLugares, type ChamadaKey } from "@/services/chamadas";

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
    const params = useLocalSearchParams<{ categoria?: Category; chamada?: ChamadaKey; regiao?: Region }>();
    const [cat, setCat] = useState<Category | "todos">(params.categoria ?? "todos");
    const [chamadaKey, setChamadaKey] = useState<ChamadaKey | undefined>(acharChamada(params.chamada)?.key);
    useEffect(() => {
        const ch = acharChamada(params.chamada);
        if (ch) {
            setChamadaKey(ch.key);
            setCat("todos");
            setRegion("todas");
            setQ("");
        }
    }, [params.chamada]);
    const [region, setRegion] = useState<Region | "todas">("todas");
    const [q, setQ] = useState("");
    useEffect(() => {
        if (params.regiao && REGIONS.includes(params.regiao)) setRegion(params.regiao);
    }, [params.regiao]);
    useEffect(() => {
        if (params.categoria) setCat(params.categoria);
    }, [params.categoria]);

    const places = catalogo.places();
    const chamadas = useMemo(() => chamadasComLugares(places), [places]);
    const ativa = acharChamada(chamadaKey);
    const list = useMemo(() => {
        const words = norm(q).split(/\s+/).filter(Boolean);
        return places
            .filter((p) => !ativa || ativa.filtro(p))
            .filter((p) => cat === "todos" || p.category === cat)
            .filter((p) => region === "todas" || p.region === region)
            .filter((p) => {
                if (!words.length) return true;
                const hay = norm([p.name, p.city, t(`subtipos.${p.subtype}`), t(`categorias.${p.category}`), ...p.tags.map(tx), ...p.menu.map((m) => tx(m.name))].join(" "));
                return words.every((w) => hay.includes(w));
            })
            .sort((a, b) => b.rating - a.rating || b.visits - a.visits);
    }, [places, ativa, cat, region, q, t, tx]);

    const clear = () => {
        setQ("");
        setCat("todos");
        setRegion("todas");
        setChamadaKey(undefined);
    };

    return (
        <Screen>
            <View style={styles.head}>
                <Text style={styles.title}>{t("explorar.titulo")}</Text>
                <DemoBadge />
            </View>
            <Text style={styles.sub}>{places.length ? t("explorar.sub", { n: places.length }) : t("vazio.explorarSub")}</Text>

            {chamadas.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.callRow}>
                    {chamadas.map(({ chamada: ch, n }) => {
                        const on = ch.key === chamadaKey;
                        return (
                            <Pressable
                                key={ch.key}
                                onPress={() => setChamadaKey(on ? undefined : ch.key)}
                                style={({ pressed }) => [styles.call, on && styles.callOn, pressed && styles.callPressed]}
                                accessibilityRole="button"
                                accessibilityState={{ selected: on }}
                            >
                                <View style={[styles.callIcon, on && { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                                    <Ionicons name={ch.icon as keyof typeof Ionicons.glyphMap} size={18} color={on ? "#fff" : c.primary} />
                                </View>
                                <Text style={[styles.callText, on && { color: "#fff" }]} numberOfLines={2}>
                                    {t(`chamadas.${ch.key}`)}
                                </Text>
                                <View style={styles.callFoot}>
                                    <Text style={[styles.callN, on && { color: "#fff" }]}>{t("explorar.lugaresN", { n })}</Text>
                                    <Ionicons name={on ? "close" : "chevron-forward"} size={16} color={on ? "#fff" : c.primary} />
                                </View>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            ) : null}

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
                    <View style={styles.countRow}>
                        <Text style={styles.count}>{t("explorar.achados", { n: list.length })}</Text>
                        {ativa ? (
                            <Chip label={t(`chamadas.${ativa.key}`)} icon="close" selected onPress={() => setChamadaKey(undefined)} />
                        ) : null}
                    </View>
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
    countRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" },
    callRow: { gap: 10, paddingTop: 14, paddingRight: 16 },
    call: { width: 156, minHeight: 118, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 12, gap: 8 },
    callOn: { backgroundColor: c.primary, borderColor: c.primary },
    callPressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
    callIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    callText: { fontSize: 14, lineHeight: 19, fontWeight: "600", color: c.text.primary, flex: 1 },
    callFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    callN: { fontSize: 13, color: c.primary, fontWeight: "700" },
});
