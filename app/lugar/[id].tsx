/**
 * 4 · Cartão do lugar — foto, nota de visitas comprovadas, cardápio com preço,
 * celebrações dos viajantes, conselhos atendidos e a reserva em três toques.
 */
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Avatar, Button, Card, Chip, DemoBadge, FirstHere, Photo, Stars } from "@/components/UI";
import { distanceLabel } from "@/components/PlaceCard";
import { MoreIdeas, NextIdea } from "@/components/NextIdea";
import { Gallery } from "@/components/Gallery";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { Booking, Place } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";
import { money, useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useBookingsStore } from "@/stores/bookingsStore";

const c = theme.colors;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function BookingSheet({ place, open, onClose }: { place: Place; open: boolean; onClose: () => void }) {
    const { t, language } = useI18n();
    const router = useRouter();
    const add = useBookingsStore((s) => s.add);
    const [day, setDay] = useState<Booking["dayLabelKey"]>("hoje");
    const [slot, setSlot] = useState(place.slots[0]);
    const [people, setPeople] = useState(2);
    const total = place.priceFrom * (place.category === "hospedagem" ? 1 : people);

    const confirm = () => {
        add({
            placeId: place.id,
            dayLabelKey: day,
            dateLabel: day === "data" ? "20/12" : undefined,
            time: slot,
            people,
        });
        onClose();
        router.push("/reservas");
    };

    return (
        <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalRoot}>
                <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t("comum.voltar")} />
                <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheet} bounces={false}>
                    <View style={styles.grip} />
                    <Text style={styles.sheetTitle}>{t("reservar.titulo", { lugar: place.name })}</Text>

                    <Text style={styles.sheetLabel}>{t("reservar.dia")}</Text>
                    <View style={styles.row}>
                        {(["hoje", "amanha", "data"] as const).map((d) => (
                            <Chip
                                key={d}
                                label={d === "data" ? "20/12" : cap(t(d === "hoje" ? "comum.hoje" : "comum.amanha"))}
                                selected={day === d}
                                onPress={() => setDay(d)}
                            />
                        ))}
                    </View>

                    <Text style={styles.sheetLabel}>{t("reservar.horario")}</Text>
                    <View style={styles.row}>
                        {place.slots.map((s) => (
                            <Chip key={s} label={s} selected={slot === s} onPress={() => setSlot(s)} />
                        ))}
                    </View>

                    <Text style={styles.sheetLabel}>{t("reservar.pessoas")}</Text>
                    <View style={styles.counter}>
                        <Pressable
                            onPress={() => setPeople((n) => Math.max(1, n - 1))}
                            style={styles.counterBtn}
                            accessibilityRole="button"
                            accessibilityLabel="-"
                        >
                            <Ionicons name="remove" size={20} color={c.primary} />
                        </Pressable>
                        <Text style={styles.counterNum}>{people}</Text>
                        <Pressable
                            onPress={() => setPeople((n) => Math.min(12, n + 1))}
                            style={styles.counterBtn}
                            accessibilityRole="button"
                            accessibilityLabel="+"
                        >
                            <Ionicons name="add" size={20} color={c.primary} />
                        </Pressable>
                    </View>

                    <View style={styles.estimate}>
                        <Text style={styles.estimateText}>
                            {t(place.category === "hospedagem" ? "reservar.estimativaNoite" : "reservar.estimativa", { valor: money(total, language) })}
                        </Text>
                        <Text style={styles.estimateFree}>{t("reservas.semCobranca")}</Text>
                    </View>

                    <Button label={t("reservar.confirmar")} icon="checkmark-circle" onPress={confirm} />
                </ScrollView>
            </View>
        </Modal>
    );
}

export default function Lugar() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const place = catalogo.place(id);
    const router = useRouter();
    const { t, language } = useI18n();
    const tx = useTx();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const [sheet, setSheet] = useState(false);
    const [allReviews, setAllReviews] = useState(false);

    const back = () => (router.canGoBack() ? router.back() : router.replace("/inicio"));

    if (!place) {
        return (
            <SafeAreaView style={[styles.safe, { padding: 16, gap: 16 }]}>
                <Pressable
                    onPress={back}
                    style={[styles.round, { borderWidth: 1, borderColor: c.border }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("comum.voltar")}
                >
                    <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                </Pressable>
                <FirstHere
                    icon="compass-outline"
                    title={t("vazio.lugarTitulo")}
                    text={t("vazio.lugarTexto")}
                    action={t("inicio.verTodos")}
                    onAction={() => router.replace("/explorar")}
                />
                <NextIdea />
            </SafeAreaView>
        );
    }

    const celebrations = place.reviews.filter((r) => r.kind === "celebracao");
    const advice = place.reviews.filter((r) => r.kind === "conselho");
    const answered = advice.filter((r) => r.ownerReplied).length;
    const ownerReply = catalogo.ownerReply(place);
    const shown = allReviews ? celebrations : celebrations.slice(0, 3);

    const askConcierge = () => {
        greet();
        send(t("lugar.pedidoConcierge", { lugar: place.name }));
        router.push("/concierge");
    };

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
                <Gallery sources={catalogo.gallery(place)} colors={place.colors} icon={CATEGORY_ICON[place.category]} height={280}>
                    <SafeAreaView edges={["top"]} style={styles.topBar}>
                        <Pressable onPress={back} style={styles.round} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                            <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                        </Pressable>
                        <View style={styles.round}>
                            <Ionicons name="heart-outline" size={20} color={c.text.primary} />
                        </View>
                    </SafeAreaView>
                </Gallery>

                <View style={styles.body}>
                    <DemoBadge style={{ marginBottom: 6 }} />
                    <Text style={styles.name}>{place.name}</Text>
                    <Text style={styles.kind}>
                        {t(`subtipos.${place.subtype}`)} · {place.city} · {distanceLabel(place.distanceKm, language)}
                    </Text>
                    <Text style={styles.desc}>{tx(place.description)}</Text>

                    <View style={styles.stats}>
                        <View style={styles.stat}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                                <Ionicons name="star" size={16} color={c.sun} />
                                <Text style={styles.statNum}>
                                    {place.rating.toLocaleString(language, {
                                        minimumFractionDigits: 1,
                                    })}
                                </Text>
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
                            <Text style={styles.statNum}>{money(place.priceFrom, language)}</Text>
                            <Text style={styles.statLabel}>{t(place.category === "hospedagem" ? "lugar.aPartirNoite" : "lugar.aPartir")}</Text>
                        </View>
                    </View>

                    <View style={styles.live}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>{tx(place.now)}</Text>
                    </View>

                    <View style={styles.tags}>
                        {place.tags.map((tag) => (
                            <Chip key={tag.pt} label={tx(tag)} />
                        ))}
                        {place.rating >= 4.7 ? <Chip label={t("lugar.elogiado")} tone="sol" icon="star" /> : null}
                    </View>

                    <View style={styles.open}>
                        <Ionicons name="time-outline" size={18} color={c.success} />
                        <Text style={styles.openText}>{t("lugar.abertoHoje", { de: place.opens, ate: place.closes })}</Text>
                    </View>

                    {place.menu.length ? (
                        <>
                            <Text style={styles.section}>
                                {t(place.category === "comer" || place.category === "beber" ? "lugar.cardapio" : "lugar.opcoes")}
                            </Text>
                            <Card style={{ paddingHorizontal: 14 }}>
                                {place.menu.map((m, i) => (
                                    <View key={m.name.pt} style={[styles.menuRow, i > 0 && styles.menuLine]}>
                                        <Text style={styles.menuName}>{tx(m.name)}</Text>
                                        <Text style={styles.menuPrice}>{money(m.price, language)}</Text>
                                    </View>
                                ))}
                            </Card>
                        </>
                    ) : null}

                    <View style={styles.verified}>
                        <Ionicons name="shield-checkmark" size={16} color="#8A5A12" />
                        <Text style={styles.verifiedText}>{t("lugar.soQuemVisitou")}</Text>
                    </View>

                    <Text style={styles.section}>{t("lugar.celebram")}</Text>
                    {shown.length ? (
                        <View style={{ gap: 10 }}>
                            {shown.map((r) => {
                                const a = catalogo.traveller(r.authorId);
                                return (
                                    <Card key={r.id} style={{ padding: 14, gap: 8 }}>
                                        <View style={styles.who}>
                                            <Avatar name={a?.name ?? "·"} colors={a?.avatar} size={34} />
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.whoName}>{a?.name}</Text>
                                                <Text style={styles.whoWhen}>
                                                    {r.monthsAgo === 0 ? t("lugar.esteMes") : t("lugar.mesesAtras", { n: r.monthsAgo })}
                                                </Text>
                                            </View>
                                            <Stars value={r.stars} size={13} />
                                        </View>
                                        <Text style={styles.quote}>“{tx(r.text)}”</Text>
                                    </Card>
                                );
                            })}
                            {celebrations.length > 3 && !allReviews ? (
                                <Button
                                    compact
                                    variant="contorno"
                                    label={t("lugar.verTodas", { n: celebrations.length })}
                                    onPress={() => setAllReviews(true)}
                                    style={{ alignSelf: "center", paddingHorizontal: 20 }}
                                />
                            ) : null}
                        </View>
                    ) : (
                        <FirstHere icon="sparkles-outline" title={t("vazio.celebracaoTitulo")} text={t("vazio.celebracaoTexto")} />
                    )}

                    {advice.length ? (
                        <Card
                            style={{
                                padding: 14,
                                gap: 6,
                                marginTop: 10,
                                backgroundColor: c.primaryMist,
                            }}
                        >
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                                <Ionicons name="chatbubble-ellipses" size={16} color={c.primary} />
                                <Text style={[styles.whoName, { color: c.primaryDark, flex: 1 }]}>
                                    {t("lugar.conselhos", { n: answered, total: advice.length })}
                                </Text>
                            </View>
                            {ownerReply ? (
                                <Text style={styles.quote}>
                                    “{tx(ownerReply)}” · {t("lugar.dono")}
                                </Text>
                            ) : null}
                        </Card>
                    ) : null}

                    <View style={styles.cta}>
                        <Sino size={24} color={c.primary} />
                        <Text style={styles.ctaTitle}>{t("lugar.ctaTitulo")}</Text>
                        <Button compact label={t("lugar.ctaBotao")} onPress={askConcierge} style={{ paddingHorizontal: 20 }} />
                        <Pressable onPress={() => setSheet(true)} accessibilityRole="button" style={styles.ctaLink} hitSlop={8}>
                            <Ionicons name="time-outline" size={16} color={c.primary} />
                            <Text style={styles.ctaLinkText}>{t("lugar.verHorarios")}</Text>
                        </Pressable>
                    </View>

                    <View style={{ marginTop: 26 }}>
                        <MoreIdeas after={place} />
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.footPrice}>{money(place.priceFrom, language)}</Text>
                    <Text style={styles.footLabel} numberOfLines={1}>
                        {t(place.category === "hospedagem" ? "lugar.aPartirNoite" : "lugar.aPartir")}
                    </Text>
                </View>
                <Pressable
                    onPress={askConcierge}
                    style={({ pressed }) => [styles.footRound, pressed && { backgroundColor: "#D6EAF0" }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("lugar.pedirConcierge")}
                >
                    <Sino size={20} color={c.primary} />
                </Pressable>
                <Button compact label={t("reservar.botao")} onPress={() => setSheet(true)} style={{ paddingHorizontal: 22 }} />
            </View>
            <BookingSheet place={place} open={sheet} onClose={() => setSheet(false)} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topBar: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        flexDirection: "row",
        justifyContent: "space-between",
        padding: 16,
    },
    round: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: "rgba(255,255,255,0.92)",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 8,
    },
    body: {
        padding: 16,
        marginTop: -18,
        backgroundColor: c.background,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
    },
    name: {
        fontFamily: theme.font.title,
        fontSize: theme.size.screenTitle,
        color: c.text.primary,
        letterSpacing: -0.3,
    },
    kind: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    desc: { fontSize: 15, color: c.text.primary, lineHeight: 22, marginTop: 10 },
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
    statNum: {
        fontFamily: theme.font.title,
        fontSize: 17,
        color: c.text.primary,
        textAlign: "center",
    },
    statLabel: { fontSize: 12, color: c.text.secondary, textAlign: "center" },
    statDiv: { width: 1, backgroundColor: c.border },
    live: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
    liveText: { color: c.success, fontWeight: "600", fontSize: 14, flex: 1 },
    verified: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: c.sunSoft,
        padding: 10,
        borderRadius: theme.borderRadius.md,
        marginTop: 18,
    },
    verifiedText: { color: "#7A4F0E", fontSize: 13, fontWeight: "600", flex: 1 },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    section: {
        fontFamily: theme.font.title,
        fontSize: 17,
        color: c.text.primary,
        marginTop: 22,
        marginBottom: 10,
    },
    cta: {
        marginTop: 22,
        backgroundColor: c.primaryMist,
        borderRadius: theme.borderRadius.xl,
        borderWidth: 1,
        borderColor: c.primarySoft,
        padding: 18,
        gap: 10,
        alignItems: "center",
    },
    ctaTitle: { fontFamily: theme.font.title, fontSize: 18, lineHeight: 24, color: c.text.primary, textAlign: "center", marginBottom: 4 },
    menuRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
    },
    menuLine: { borderTopWidth: 1, borderTopColor: c.border },
    menuName: { flex: 1, fontSize: 14, color: c.text.primary, lineHeight: 20 },
    menuPrice: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
    who: { flexDirection: "row", alignItems: "center", gap: 10 },
    whoName: { fontWeight: "700", fontSize: 14, color: c.text.primary },
    whoWhen: { fontSize: 13, color: c.text.secondary },
    quote: { fontSize: 14, lineHeight: 21, color: c.text.primary },
    open: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
    openText: { color: c.success, fontWeight: "600", fontSize: 14 },
    footer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.border,
    },
    footPrice: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    footLabel: { fontSize: 12, color: c.text.secondary },
    footRound: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    ctaLink: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6 },
    ctaLinkText: { color: c.primary, fontWeight: "600", fontSize: 14 },
    modalRoot: { flex: 1, justifyContent: "flex-end" },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(22,25,28,0.35)",
    },
    sheetScroll: {
        flexGrow: 0,
        maxHeight: "88%",
        width: "100%",
        maxWidth: 480,
        alignSelf: "center",
        backgroundColor: c.surface,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
    },
    sheet: { padding: 18, paddingBottom: 28, gap: 10 },
    grip: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: c.border,
        alignSelf: "center",
        marginBottom: 4,
    },
    sheetTitle: {
        fontFamily: theme.font.title,
        fontSize: 19,
        color: c.text.primary,
    },
    sheetLabel: {
        fontSize: 13,
        fontWeight: "700",
        color: c.text.secondary,
        marginTop: 6,
    },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    counter: { flexDirection: "row", alignItems: "center", gap: 18 },
    counterBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: c.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    counterNum: {
        fontFamily: theme.font.title,
        fontSize: 20,
        color: c.text.primary,
        minWidth: 24,
        textAlign: "center",
    },
    estimate: {
        backgroundColor: c.primaryMist,
        borderRadius: theme.borderRadius.md,
        padding: 12,
        gap: 4,
        marginVertical: 6,
    },
    estimateText: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
    estimateFree: { fontSize: 12, color: c.text.secondary },
});
