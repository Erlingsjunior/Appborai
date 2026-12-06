/** 4 · Cartão do lugar — fotos, nota de visitas comprovadas, etiquetas, conselhos e elogios. */
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Button, Card, Chip, Photo, Stars } from "@/components/UI";
import { distanceLabel } from "@/components/PlaceCard";
import { PLACES, placeById } from "@/data/sample";
import { useI18n } from "@/hooks/useI18n";
import { useConciergeStore } from "@/stores/conciergeStore";

const c = theme.colors;

export default function Lugar() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const place = placeById(id) ?? PLACES[0];
    const router = useRouter();
    const { t, language } = useI18n();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const k = `lugares.${place.id}`;

    const askConcierge = () => {
        greet();
        send(t("lugar.pedidoConcierge", { lugar: place.name }));
        router.push("/concierge");
    };

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
                <Photo colors={place.photo} height={280} radius={0}>
                    <SafeAreaView edges={["top"]} style={styles.topBar}>
                        <Pressable
                            onPress={() => (router.canGoBack() ? router.back() : router.replace("/inicio"))}
                            style={styles.round}
                            accessibilityRole="button"
                            accessibilityLabel={t("comum.voltar")}
                        >
                            <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                        </Pressable>
                        <View style={styles.round}>
                            <Ionicons name="heart-outline" size={20} color={c.text.primary} />
                        </View>
                    </SafeAreaView>
                    <View style={styles.dots}>
                        {[0, 1, 2, 3].map((i) => (
                            <View key={i} style={[styles.dot, i === 0 && { backgroundColor: "#fff", width: 18 }]} />
                        ))}
                    </View>
                </Photo>

                <View style={styles.body}>
                    <Text style={styles.name}>{place.name}</Text>
                    <Text style={styles.kind}>
                        {t(`${k}.tipo`)} · {t(`${k}.bairro`)} · {distanceLabel(place.distanceKm, language)}
                    </Text>

                    <View style={styles.stats}>
                        <View style={styles.stat}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                                <Ionicons name="star" size={16} color={c.sun} />
                                <Text style={styles.statNum}>{place.rating.toLocaleString(language, { minimumFractionDigits: 1 })}</Text>
                            </View>
                            <Text style={styles.statLabel}>{t("lugar.nota")}</Text>
                        </View>
                        <View style={styles.statDiv} />
                        <View style={styles.stat}>
                            <Text style={styles.statNum}>{place.visits}</Text>
                            <Text style={styles.statLabel}>{t("lugar.visitasComprovadas")}</Text>
                        </View>
                        <View style={styles.statDiv} />
                        <View style={styles.stat}>
                            <Text style={styles.statNum}>{"$".repeat(place.price)}</Text>
                            <Text style={styles.statLabel}>{t("lugar.faixaPreco")}</Text>
                        </View>
                    </View>

                    <View style={styles.verified}>
                        <Ionicons name="shield-checkmark" size={16} color="#8A5A12" />
                        <Text style={styles.verifiedText}>{t("lugar.soQuemVisitou")}</Text>
                    </View>

                    <View style={styles.tags}>
                        {place.tagKeys.map((tag) => (
                            <Chip key={tag} label={t(`etiquetas.${tag}`)} />
                        ))}
                        <Chip label={t("lugar.elogiado")} tone="sol" icon="star" />
                    </View>

                    <Text style={styles.section}>{t("lugar.celebram")}</Text>
                    <Card style={{ padding: 14, gap: 8 }}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                            <Text style={styles.who}>{t(`${k}.elogioAutor`)}</Text>
                            <Stars value={5} size={13} />
                        </View>
                        <Text style={styles.quote}>“{t(`${k}.elogio`)}”</Text>
                    </Card>

                    <Card style={{ padding: 14, gap: 6, marginTop: 10, backgroundColor: c.primaryMist }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                            <Ionicons name="chatbubble-ellipses" size={16} color={c.primary} />
                            <Text style={[styles.who, { color: c.primaryDark }]}>{t("lugar.conselhoAtendido")}</Text>
                        </View>
                        <Text style={styles.quote}>{t(`${k}.conselho`)}</Text>
                    </Card>

                    <View style={styles.open}>
                        <Ionicons name="time-outline" size={18} color={c.success} />
                        <Text style={styles.openText}>{t("lugar.abertoHoje", { de: place.opens, ate: place.closes })}</Text>
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <Button label={t("lugar.pedirConcierge")} icon="sparkles" onPress={askConcierge} />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topBar: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", padding: 16 },
    round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center", marginTop: 8 },
    dots: { flexDirection: "row", gap: 6, alignSelf: "center", marginBottom: 14 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.6)" },
    body: { padding: 16, marginTop: -18, backgroundColor: c.background, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
    name: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: c.text.primary, letterSpacing: -0.3 },
    kind: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    stats: {
        flexDirection: "row",
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: theme.borderRadius.lg,
        paddingVertical: 14,
        marginTop: 16,
    },
    stat: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 4 },
    statNum: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    statLabel: { fontSize: 12, color: c.text.secondary, textAlign: "center" },
    statDiv: { width: 1, backgroundColor: c.border },
    verified: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.sunSoft, padding: 10, borderRadius: theme.borderRadius.md, marginTop: 12 },
    verifiedText: { color: "#7A4F0E", fontSize: 13, fontWeight: "600", flex: 1 },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    section: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary, marginTop: 22, marginBottom: 10 },
    who: { fontWeight: "700", fontSize: 14, color: c.text.primary },
    quote: { fontSize: 14, lineHeight: 21, color: c.text.primary },
    open: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 18 },
    openText: { color: c.success, fontWeight: "600", fontSize: 14 },
    footer: { padding: 16, paddingTop: 10, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border },
});
