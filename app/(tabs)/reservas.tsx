/** 5 · Minhas reservas — Próximas / Feitas, com o QR Code de chegada. */
import React, { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Button, Card, DemoBadge, FirstHere, Photo, SegmentedTabs, Stars } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { Booking } from "@/types/borai";
import { useTx } from "@/hooks/useTx";
import { useI18n } from "@/hooks/useI18n";
import { useBookingsStore } from "@/stores/bookingsStore";
import { NextIdea } from "@/components/NextIdea";
import { rotuloDoDia } from "@/services/motor/formato";

const c = theme.colors;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function dayText(b: Booking, t: (k: string) => string) {
    if (b.dayLabelKey === "hoje") return cap(t("comum.hoje"));
    if (b.dayLabelKey === "amanha") return cap(t("comum.amanha"));
    return b.dateLabel ?? "";
}

/** Quando o lugar sugeriu outro dia ou horário ("amanhã às 16:00"). */
function quandoSugerido(b: Booking, t: (k: string) => string) {
    const s = b.sugestao ?? {};
    const dia = s.dia ? dayText({ ...b, ...rotuloDoDia(s.dia, new Date()) }, t) : "";
    return [dia, s.horario ? `${t("reservas.as")} ${s.horario}` : ""].filter(Boolean).join(" ");
}

function TicketCard({ b }: { b: Booking }) {
    const { t } = useI18n();
    const router = useRouter();
    const reenviar = useBookingsStore((s) => s.reenviar);
    const place = catalogo.place(b.placeId);
    const tx = useTx();
    if (!place) return null;
    return (
        <Card style={{ overflow: "hidden" }}>
            <View style={styles.ticketHead}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.place}>{place.name}</Text>
                    <Text style={styles.when}>
                        {dayText(b, t)} · {b.time} · {(b.people === 1 ? t("comum.pessoa") : t("comum.pessoas", { n: b.people }))}
                    </Text>
                </View>
                {b.naoEnviado ? (
                    <View style={[styles.okPill, { backgroundColor: "#FBE9E7" }]}>
                        <Ionicons name="cloud-offline-outline" size={14} color="#9A3B2C" />
                        <Text style={[styles.okText, { color: "#9A3B2C" }]}>{t("reservas.naoEnviado")}</Text>
                    </View>
                ) : b.status === "sugerida" || b.status === "recusada" ? (
                    <View style={[styles.okPill, { backgroundColor: c.sunSoft }]}>
                        <Ionicons name={b.status === "sugerida" ? "time-outline" : "close-circle-outline"} size={14} color="#7A4F0E" />
                        <Text style={[styles.okText, { color: "#7A4F0E" }]}>{t(`reservas.${b.status}`)}</Text>
                    </View>
                ) : b.status === "aguardando" ? (
                    <View style={[styles.okPill, { backgroundColor: c.sunSoft }]}>
                        <View style={styles.esperaDot} />
                        <Text style={[styles.okText, { color: "#7A4F0E" }]}>{t("reservas.aguardando")}</Text>
                    </View>
                ) : (
                    <View style={styles.okPill}>
                        <Ionicons name="checkmark-circle" size={14} color={c.success} />
                        <Text style={styles.okText}>{t("reservas.confirmada")}</Text>
                    </View>
                )}
            </View>
            {/* O QR Code só aparece depois que o lugar aceita o pedido. */}
            {b.naoEnviado ? (
                <View style={styles.qrWrap}>
                    <Ionicons name="cloud-offline-outline" size={28} color="#9A3B2C" />
                    <Text style={styles.qrHint}>{t("reservas.naoEnviadoTexto")}</Text>
                    <Button compact label={t("reservas.tentarDeNovo")} icon="refresh" onPress={() => reenviar(b.id)} />
                </View>
            ) : b.status === "sugerida" || b.status === "recusada" ? (
                <View style={styles.qrWrap}>
                    <Ionicons name={b.status === "sugerida" ? "time-outline" : "compass-outline"} size={28} color={c.sun} />
                    <Text style={styles.qrHint}>{b.status === "sugerida" ? t("reservas.sugeriuOutro", { quando: quandoSugerido(b, t) }) : t("reservas.recusadaTexto")}</Text>
                    <Button compact variant="suave" label={t("reservas.pedirConcierge")} icon="chatbubble-ellipses-outline" onPress={() => router.push("/concierge")} />
                </View>
            ) : b.status === "aguardando" ? (
                <View style={styles.qrWrap}>
                    <Ionicons name="hourglass-outline" size={28} color={c.sun} />
                    <Text style={styles.qrHint}>{t("reservas.qrDepois")}</Text>
                </View>
            ) : (
            <View style={styles.qrWrap}>
                <View style={styles.qrBox}>
                    {/* O QR leva só o código da reserva; quem confere é o atendente do lugar. */}
                    <QRCode value={b.qr ?? `borai:${b.code}`} size={176} color={c.text.primary} backgroundColor="#fff" />
                </View>
                <Text style={styles.qrHint}>{t("reservas.mostreNaChegada")}</Text>
            </View>
            )}
            <View style={styles.cut} />
            <View style={styles.facts}>
                <View style={styles.fact}>
                    <Text style={styles.factLabel}>{t("reservas.onde")}</Text>
                    <Text style={styles.factValue}>{tx(b.detail)}</Text>
                </View>
                <View style={styles.fact}>
                    <Text style={styles.factLabel}>{t("reservas.codigo")}</Text>
                    <Text style={[styles.factValue, b.code ? { letterSpacing: 1 } : { fontSize: 13, fontWeight: "600", color: c.text.secondary }]}>{b.code || t("reservas.codigoDepois")}</Text>
                </View>
                <View style={styles.fact}>
                    <Text style={styles.factLabel}>{t("reservas.pessoas")}</Text>
                    <Text style={styles.factValue}>{b.people}</Text>
                </View>
            </View>
            <Text style={styles.free}>{t("reservas.semCobranca")}</Text>
        </Card>
    );
}

function Row({ b, done }: { b: Booking; done?: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const rated = useBookingsStore((s) => s.rated[b.id]);
    const place = catalogo.place(b.placeId);
    const tx = useTx();
    if (!place) return null;
    return (
        <Card style={styles.row}>
            <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={52} radius={14} style={styles.rowThumb} />
            <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.rowName}>{place.name}</Text>
                <Text style={styles.when}>
                    {tx(b.detail)} · {b.time}
                </Text>
                {done ? (
                    <View style={styles.visited}>
                        <Ionicons name="shield-checkmark" size={13} color="#8A5A12" />
                        <Text style={styles.visitedText}>{t("reservas.visitaComprovada")}</Text>
                    </View>
                ) : null}
            </View>
            {done ? (
                rated ? (
                    <Stars value={rated} size={13} />
                ) : (
                    <Button compact label={t("reservas.avaliar")} variant="suave" onPress={() => router.push(`/avaliar/${b.id}`)} />
                )
            ) : (
                <View style={styles.date}>
                    <Text style={styles.dateText}>{dayText(b, t)}</Text>
                </View>
            )}
        </Card>
    );
}

export default function Reservas() {
    const { t } = useI18n();
    const router = useRouter();
    const [tab, setTab] = useState<"proximas" | "feitas">("proximas");
    const bookings = useBookingsStore((s) => s.bookings);
    const sincronizar = useBookingsStore((s) => s.sincronizar);
    // Com parceiros de verdade: lê o estado dos pedidos ao abrir a tela e a cada 30 s com ela aberta.
    useFocusEffect(
        useCallback(() => {
            sincronizar();
            const id = setInterval(sincronizar, 30_000);
            return () => clearInterval(id);
        }, [sincronizar]),
    );
    const next = bookings.filter((b) => b.status !== "feita");
    const done = bookings.filter((b) => b.status === "feita");

    return (
        <Screen>
            <View style={styles.head}>
                <Text style={styles.title}>{t("reservas.titulo")}</Text>
                <DemoBadge />
            </View>
            <View style={{ marginVertical: 14 }}>
                <SegmentedTabs
                    tabs={[
                        { key: "proximas", label: t("reservas.proximas", { n: next.length }) },
                        { key: "feitas", label: t("reservas.feitas", { n: done.length }) },
                    ]}
                    value={tab}
                    onChange={setTab}
                />
            </View>
            {tab === "proximas" ? (
                <View style={{ gap: 12 }}>
                    {next[0] ? (
                        <TicketCard b={next[0]} />
                    ) : (
                        <FirstHere
                            icon="ticket-outline"
                            title={t("vazio.reservasTitulo")}
                            text={t("vazio.reservasTexto")}
                            action={t("vazio.falarConcierge")}
                            onAction={() => router.push("/concierge")}
                        />
                    )}
                    {next.slice(1).map((b) => (
                        <Row key={b.id} b={b} />
                    ))}
                </View>
            ) : (
                <View style={{ gap: 12 }}>
                    <Text style={styles.doneIntro}>{done.length ? t("reservas.feitasIntro") : t("vazio.feitasTexto")}</Text>
                    {done.map((b) => (
                        <Row key={b.id} b={b} done />
                    ))}
                    <NextIdea after={catalogo.place(done[0]?.placeId ?? "")} />
                </View>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    esperaDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: c.text.primary, letterSpacing: -0.3 },
    ticketHead: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16, paddingBottom: 6 },
    place: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    when: { fontSize: 13, color: c.text.secondary },
    okPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E8F4EC", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
    okText: { color: c.success, fontWeight: "700", fontSize: 12 },
    qrWrap: { alignItems: "center", padding: 16, gap: 12 },
    qrBox: { padding: 14, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: c.border },
    qrHint: { textAlign: "center", fontSize: 14, lineHeight: 20, color: c.text.secondary, paddingHorizontal: 8 },
    cut: { borderTopWidth: 1.5, borderStyle: "dashed", borderColor: c.border, marginHorizontal: 16 },
    facts: { flexDirection: "row", padding: 16, gap: 8 },
    fact: { flex: 1, gap: 2 },
    factLabel: { fontSize: 12, color: c.text.secondary },
    factValue: { fontSize: 15, fontWeight: "700", color: c.text.primary },
    free: { fontSize: 12, color: c.text.secondary, paddingHorizontal: 16, paddingBottom: 16 },
    row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
    rowThumb: { width: 52, height: 52, borderRadius: 14 },
    rowName: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    date: { backgroundColor: c.primarySoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
    dateText: { color: c.primaryDark, fontWeight: "700", fontSize: 13 },
    visited: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
    visitedText: { fontSize: 12, color: "#8A5A12", fontWeight: "600" },
    doneIntro: { fontSize: 14, color: c.text.secondary, lineHeight: 20 },
});
