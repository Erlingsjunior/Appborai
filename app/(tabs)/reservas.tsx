/** 5 · Minhas reservas — duas abas: Agenda (a semana e o que fazer) e Tickets QR (Próximas / Feitas, com o QR Code de chegada). */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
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
import { useDescontosStore } from "@/stores/descontosStore";
import { cupomDoLugar } from "@/services/qr";
import { situacaoHoje } from "@/services/descontos";
import { Agenda } from "@/components/Agenda";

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

/** Cartão da reserva: fechado mostra foto, lugar, dia e situação; tocado, abre e mostra o QR em destaque. */
function TicketCard({ b, aberto, onToggle }: { b: Booking; aberto: boolean; onToggle: () => void }) {
    const { t } = useI18n();
    const router = useRouter();
    const reenviar = useBookingsStore((s) => s.reenviar);
    const place = catalogo.place(b.placeId);
    const tx = useTx();
    const cupons = useDescontosStore((s) => s.cupons);
    const cupom = cupomDoLugar(cupons.map((x) => ({ ...x, situacao: situacaoHoje(x, new Date()) })), b.placeId);
    if (!place) return null;
    return (
        <Card style={[{ overflow: "hidden" }, aberto && styles.cardAberto]}>
            <Pressable onPress={onToggle} style={({ pressed }) => [styles.ticketHead, pressed && { backgroundColor: c.primarySoft }]} accessibilityRole="button" accessibilityState={{ expanded: aberto }} accessibilityLabel={`${place.name}, ${dayText(b, t)} ${b.time}`}>
                <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={56} radius={14} style={styles.ticketThumb} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.place} numberOfLines={2}>{place.name}</Text>
                    <Text style={styles.when}>
                        {dayText(b, t)} · {b.time} · {(b.people === 1 ? t("comum.pessoa") : t("comum.pessoas", { n: b.people }))}
                    </Text>
                </View>
                {b.naoEnviado ? (
                    <View style={[styles.okPill, { backgroundColor: "#FBE9E7" }]}>
                        <Ionicons name="cloud-offline-outline" size={14} color="#9A3B2C" />
                        <Text style={[styles.okText, { color: "#9A3B2C" }]}>{t("reservas.naoEnviado")}</Text>
                    </View>
                ) : b.status === "sugerida" || b.status === "recusada" || b.status === "faltou" ? (
                    <View style={[styles.okPill, { backgroundColor: c.sunSoft }]}>
                        <Ionicons name={b.status === "sugerida" ? "time-outline" : b.status === "faltou" ? "alert-circle-outline" : "close-circle-outline"} size={14} color="#7A4F0E" />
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
            </Pressable>
            {!aberto ? (
                <View style={styles.dicaAbrir}>
                    <Ionicons name={b.status === "confirmada" ? "qr-code-outline" : "chevron-down"} size={15} color={c.primary} />
                    <Text style={styles.dicaAbrirTexto}>{b.status === "confirmada" ? t("reservas.tocarParaQr") : tx(b.detail)}</Text>
                </View>
            ) : (
            <>
            {/* O QR Code só aparece depois que o lugar aceita o pedido. */}
            {b.naoEnviado ? (
                <View style={styles.qrWrap}>
                    <Ionicons name="cloud-offline-outline" size={28} color="#9A3B2C" />
                    <Text style={styles.qrHint}>{t("reservas.naoEnviadoTexto")}</Text>
                    <Button compact label={t("reservas.tentarDeNovo")} icon="refresh" onPress={() => reenviar(b.id)} />
                </View>
            ) : b.status === "sugerida" || b.status === "recusada" || b.status === "faltou" ? (
                <View style={styles.qrWrap}>
                    <Ionicons name={b.status === "sugerida" ? "time-outline" : b.status === "faltou" ? "alert-circle-outline" : "compass-outline"} size={28} color={c.sun} />
                    <Text style={styles.qrHint}>{b.status === "sugerida" ? t("reservas.sugeriuOutro", { quando: quandoSugerido(b, t) }) : b.status === "faltou" ? t("reservas.faltouTexto") : b.motivo === "nota_baixa" ? t("reservas.recusadaNotaBaixa") : b.motivo === "exemplo" ? t("lugar.exemploSemReserva") : t("reservas.recusadaTexto")}</Text>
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
                    <QRCode value={b.qr ?? `borai:${b.code}`} size={220} color={c.text.primary} backgroundColor="#fff" />
                </View>
                <Text style={styles.qrHint}>{t("reservas.mostreNaChegada")}</Text>
                {/* cupom valendo deste lugar: quem aplica é o parceiro, quando lê este QR */}
                {cupom ? (
                    <View style={styles.cupomAviso}>
                        <Ionicons name="pricetag" size={16} color={c.primaryDark} />
                        <Text style={styles.cupomTexto}>{t("qr.naReserva", { titulo: cupom.desconto.titulo })}</Text>
                    </View>
                ) : null}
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
            </>
            )}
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
    const atualizar = useAtualizarStore((s) => s.atualizar);
    const { t } = useI18n();
    const router = useRouter();
    // veio de um aviso ("reserva") ou de outro lugar pedindo uma aba ("aba=qr")
    const params = useLocalSearchParams<{ aba?: string; reserva?: string }>();
    const [aba, setAba] = useState<"agenda" | "qr">(params.aba === "qr" ? "qr" : "agenda");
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
    // Abre sozinho o primeiro com QR pronto (senão o primeiro da lista); depois, a pessoa escolhe.
    const [aberto, setAberto] = useState<string | null>(null);
    const abertoId = aberto ?? (next.find((b) => b.status === "confirmada") ?? next[0])?.id ?? "";
    const done = bookings.filter((b) => b.status === "feita");

    // ── troca de aba arrastando na horizontal ──
    // Vale só com movimento claramente horizontal, longe das beiradas (a volta do Android) e fora da faixa da semana.
    const { width: larguraTela } = useWindowDimensions();
    const progresso = useRef(new Animated.Value(aba === "qr" ? 1 : 0)).current; // 0 = Agenda, 1 = Tickets QR
    const [posAbas, setPosAbas] = useState<Record<string, { x: number; w: number }>>({});
    const faixa = useRef<{ y: number; h: number } | null>(null);
    const abaAtual = useRef(aba);
    abaAtual.current = aba;
    useEffect(() => {
        Animated.spring(progresso, { toValue: aba === "qr" ? 1 : 0, useNativeDriver: false, friction: 9, tension: 80 }).start();
    }, [aba, progresso]);
    const BEIRADA = 32;
    const arrasto = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponderCapture: (_e, g) => {
                // x0/y0 só são preenchidos depois que o gesto é aceito: o ponto de partida é a posição atual menos o deslocamento
                const x0 = g.moveX - g.dx;
                const y0 = g.moveY - g.dy;
                if (x0 < BEIRADA || x0 > larguraTela - BEIRADA) return false;
                const f = faixa.current;
                if (abaAtual.current === "agenda" && f && y0 >= f.y && y0 <= f.y + f.h) return false;
                if (Math.abs(g.dx) < 18 || Math.abs(g.dx) < Math.abs(g.dy) * 2) return false;
                // só para o lado que tem aba: na Agenda, puxar para a esquerda; nos Tickets, para a direita
                return abaAtual.current === "agenda" ? g.dx < 0 : g.dx > 0;
            },
            onPanResponderMove: (_e, g) => {
                const base = abaAtual.current === "qr" ? 1 : 0;
                progresso.setValue(Math.min(1, Math.max(0, base - g.dx / larguraTela)));
            },
            onPanResponderRelease: (_e, g) => {
                const passou = Math.abs(g.dx) > larguraTela * 0.25 || Math.abs(g.vx) > 0.5;
                const destino = passou ? (abaAtual.current === "agenda" ? "qr" : "agenda") : abaAtual.current;
                Animated.spring(progresso, { toValue: destino === "qr" ? 1 : 0, useNativeDriver: false, friction: 9, tension: 80 }).start();
                if (destino !== abaAtual.current) setAba(destino);
            },
            onPanResponderTerminate: () => {
                Animated.spring(progresso, { toValue: abaAtual.current === "qr" ? 1 : 0, useNativeDriver: false }).start();
            },
            onPanResponderTerminationRequest: () => false,
        }),
    ).current;
    const a0 = posAbas.agenda;
    const a1 = posAbas.qr;

    const verQr = (id: string) => {
        setAba("qr");
        setTab("proximas");
        setAberto(id);
    };
    const cabeca = (
        <>
            <View style={styles.head}>
                <Text style={styles.title}>{t("reservas.titulo")}</Text>
                <DemoBadge />
            </View>
            <View style={styles.abas}>
                {(["agenda", "qr"] as const).map((k) => (
                    <Pressable key={k} onPress={() => setAba(k)} onLayout={(e) => { const { x, width } = e.nativeEvent.layout; setPosAbas((p) => (p[k]?.x === x && p[k]?.w === width ? p : { ...p, [k]: { x, w: width } })); }} style={styles.aba} accessibilityRole="tab" accessibilityState={{ selected: aba === k }}>
                        <Ionicons name={k === "agenda" ? "calendar-outline" : "qr-code-outline"} size={16} color={aba === k ? c.primary : c.text.secondary} />
                        <Text style={[styles.abaTexto, aba === k && styles.abaTextoSel]}>{t(k === "agenda" ? "agenda.aba" : "agenda.abaQr")}</Text>
                    </Pressable>
                ))}
                {/* o sublinhado acompanha o dedo durante o arrasto */}
                {a0 && a1 ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.sublinhado,
                            {
                                left: progresso.interpolate({ inputRange: [0, 1], outputRange: [a0.x, a1.x] }),
                                width: progresso.interpolate({ inputRange: [0, 1], outputRange: [a0.w, a1.w] }),
                            },
                        ]}
                    />
                ) : null}
            </View>
        </>
    );

    if (aba === "agenda") {
        return (
            <Screen scroll={false}>
                <View style={{ flex: 1 }} {...arrasto.panHandlers}>
                    {cabeca}
                    <Agenda destaque={params.reserva} onVerQr={verQr} onFaixa={(r) => (faixa.current = r)} />
                </View>
            </Screen>
        );
    }

    return (
        <Screen onRefresh={atualizar}>
            <View {...arrasto.panHandlers}>
            {cabeca}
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
                    {next.length ? (
                        next.map((b) => <TicketCard key={b.id} b={b} aberto={b.id === abertoId} onToggle={() => setAberto((a) => (a === b.id ? "" : b.id))} />)
                    ) : (
                        <FirstHere
                            icon="ticket-outline"
                            title={t("vazio.reservasTitulo")}
                            text={t("vazio.reservasTexto")}
                            action={t("vazio.falarConcierge")}
                            onAction={() => router.push("/concierge")}
                        />
                    )}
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
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    esperaDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    abas: { flexDirection: "row", justifyContent: "center", gap: 36, borderBottomWidth: 1, borderBottomColor: c.border, marginTop: 10, marginBottom: 10 },
    aba: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, borderBottomWidth: 2.5, borderBottomColor: "transparent", marginBottom: -1 },
    sublinhado: { position: "absolute", bottom: -1, height: 2.5, borderRadius: 2, backgroundColor: c.primary },
    abaTexto: { fontSize: 15, fontWeight: "600", color: c.text.secondary },
    abaTextoSel: { color: c.primary },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: c.text.primary, letterSpacing: -0.3 },
    cardAberto: { borderColor: c.primary, borderWidth: 1.5 },
    ticketThumb: { width: 56, height: 56, borderRadius: 14 },
    dicaAbrir: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingBottom: 14, marginTop: -2 },
    dicaAbrirTexto: { fontSize: 13, fontWeight: "600", color: c.primary },
    ticketHead: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
    place: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    when: { fontSize: 13, color: c.text.secondary },
    okPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E8F4EC", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
    okText: { color: c.success, fontWeight: "700", fontSize: 12 },
    qrWrap: { alignItems: "center", padding: 16, gap: 12 },
    qrBox: { padding: 14, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: c.border },
    qrHint: { textAlign: "center", fontSize: 14, lineHeight: 20, color: c.text.secondary, paddingHorizontal: 8 },
    cupomAviso: { flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: c.primaryMist, borderRadius: 12, padding: 12, marginHorizontal: 4 },
    cupomTexto: { flex: 1, fontSize: 14, lineHeight: 20, color: c.text.primary, fontWeight: "600" },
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
