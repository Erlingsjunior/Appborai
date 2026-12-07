/**
 * 3 · Conversa com o concierge.
 * A tela fala só com stores/conciergeStore → services/concierge (interface
 * isolada). Hoje responde o concierge simulado; amanhã, o motor do BotAí.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Button, Chip, DemoBadge, Photo } from "@/components/UI";
import { useI18n } from "@/hooks/useI18n";
import { useTeclado } from "@/hooks/useTeclado";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useBookingsStore } from "@/stores/bookingsStore";
import { TAB_BAR_SPACE } from "@/stores/tabBarStore";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { ConciergeMessage, ConciergePlan } from "@/services/concierge";
import { OpcoesConcierge } from "@/components/OpcoesConcierge";
import { escolhas } from "@/services/concierge/opcoes";
import { fraseEscolha } from "@/services/concierge/mockConcierge";
import { ReguaConcierge } from "@/components/ReguaConcierge";

const c = theme.colors;

function PlanCard({ plan }: { plan: ConciergePlan }) {
    const { t } = useI18n();
    const router = useRouter();
    const bookPlan = useBookingsStore((s) => s.bookPlan);
    const send = useConciergeStore((s) => s.send);
    const [done, setDone] = useState(false);
    const bookLabel = t(plan.items.length > 1 ? "concierge.plano.reservarOsDois" : "concierge.plano.reservar");
    return (
        <View style={styles.plan}>
            <View style={styles.planHead}>
                <Text style={styles.planTitle}>{plan.title}</Text>
                <View style={styles.people}>
                    <Ionicons name="people" size={13} color={c.primaryDark} />
                    <Text style={styles.peopleText}>{(plan.people === 1 ? t("comum.pessoa") : t("comum.pessoas", { n: plan.people }))}</Text>
                </View>
            </View>
            {plan.items.map((it) => {
                const place = catalogo.place(it.placeId);
                return (
                    <Pressable key={it.placeId} style={styles.planItem} onPress={() => router.push(`/lugar/${it.placeId}`)}>
                        <Photo colors={place?.colors ?? [c.primarySoft, c.primary, c.primaryDark]} foto={catalogo.photo(place?.photoKey)} icon={place ? CATEGORY_ICON[place.category] : undefined} height={44} radius={12} style={styles.planThumb} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.planName}>{place?.name}</Text>
                            <Text style={styles.planLabel}>{it.label}</Text>
                        </View>
                        <View style={{ alignItems: "flex-end" }}>
                            <Text style={styles.planTime}>{it.time}</Text>
                            <Text style={styles.planDay}>{it.dayLabel}</Text>
                        </View>
                    </Pressable>
                );
            })}
            {done ? (
                <Button label={t("concierge.plano.verReservas")} icon="ticket" onPress={() => router.push("/reservas")} />
            ) : (
                <View style={{ gap: 8 }}>
                    <Button
                        label={bookLabel}
                        icon="checkmark-circle"
                        onPress={() => {
                            bookPlan(plan);
                            setDone(true);
                            send(bookLabel);
                        }}
                    />
                    {plan.items.length > 1 ? (
                        <Button label={t("concierge.plano.trocar")} variant="contorno" onPress={() => send(t("concierge.plano.trocarPedido"))} />
                    ) : null}
                </View>
            )}
        </View>
    );
}

function Bubble({ m, escolhidas }: { m: ConciergeMessage; escolhidas?: Record<string, string> }) {
    const mine = m.role === "viajante";
    const send = useConciergeStore((s) => s.send);
    return (
        <View style={{ alignItems: mine ? "flex-end" : "flex-start", gap: 8 }}>
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.bubbleText, mine && { color: "#fff" }]}>{m.text}</Text>
            </View>
            {m.options?.length ? <OpcoesConcierge options={m.options} escolhas={escolhidas ?? {}} onEscolher={(o) => send(fraseEscolha(o))} /> : null}
            {m.plan ? <PlanCard plan={m.plan} /> : null}
        </View>
    );
}

/** Três pontinhos pulando enquanto o concierge pensa. */
function Typing() {
    const { t } = useI18n();
    const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
    useEffect(() => {
        const loops = dots.map((v, i) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 160),
                    Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
                    Animated.timing(v, { toValue: 0, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
                    Animated.delay((2 - i) * 160),
                ]),
            ),
        );
        loops.forEach((l) => l.start());
        return () => loops.forEach((l) => l.stop());
    }, [dots]);
    return (
        <View style={[styles.bubble, styles.theirs, styles.typing]} accessibilityLabel={t("concierge.digitando")} accessibilityLiveRegion="polite">
            {dots.map((v, i) => (
                <Animated.View
                    key={i}
                    style={[styles.dot, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }]}
                />
            ))}
        </View>
    );
}

export default function Concierge() {
    const { t, language } = useI18n();
    const { messages, typing, send, greet, nova, foco, tirarFoco, rascunho, limparRascunho } = useConciergeStore();
    const router = useRouter();
    const [text, setText] = useState("");
    const scroll = useRef<ScrollView>(null);
    /** onde começa cada mensagem na lista (para rolar até os cartões quando chegam) */
    const ys = useRef<Record<string, number>>({});
    // Teclado aberto: o campo e a última mensagem sobem junto, e a barra de abas sai da frente.
    const irAoFim = useCallback(() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60), []);
    const teclado = useTeclado(irAoFim);

    useEffect(() => {
        greet();
    }, [greet]);

    // Pedido pronto do Início: chega no campo, sem enviar.
    useEffect(() => {
        if (!rascunho) return;
        setText(rascunho);
        limparRascunho();
    }, [rascunho, limparRascunho]);

    // Chegaram cartões: fecha o teclado para dar espaço e rola até o começo deles.
    // Nas outras mensagens, rola até o fim.
    useEffect(() => {
        const ultima = messages[messages.length - 1];
        if (!typing && ultima?.options?.length) {
            Keyboard.dismiss();
            const id = ultima.id;
            setTimeout(() => {
                const y = ys.current[id];
                if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
                else scroll.current?.scrollToEnd({ animated: true });
            }, 250);
            return;
        }
        setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }, [messages, typing]);

    const last = messages[messages.length - 1];
    const quick = !typing && last?.role === "concierge" ? last.quickReplies : undefined;
    const now = new Date().toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });

    const submit = (v: string) => {
        if (!v.trim()) return;
        send(v);
        setText("");
    };

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <View style={styles.header}>
                <View style={styles.avatar}>
                    <Sino size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.hTitle} numberOfLines={1}>
                        {t("concierge.titulo")}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <View style={styles.online} />
                        <Text style={styles.hSub}>{t("concierge.disponivel")}</Text>
                    </View>
                </View>
                <Pressable onPress={() => router.push("/conversas")} style={styles.hBtn} accessibilityRole="button" accessibilityLabel={t("conversas.titulo")} hitSlop={6}>
                    <Ionicons name="list" size={20} color={c.primaryDark} />
                </Pressable>
                <Pressable onPress={nova} style={styles.hBtn} accessibilityRole="button" accessibilityLabel={t("conversas.nova")} hitSlop={6}>
                    <Ionicons name="create-outline" size={20} color={c.primaryDark} />
                </Pressable>
            </View>

            {foco ? (
                <View style={styles.focoLinha}>
                    <Pressable onPress={tirarFoco} style={styles.foco} accessibilityRole="button" accessibilityLabel={`${t("foco.selo", { foco: t(`foco.rotulos.${foco}`) })}. ${t("foco.tirar")}`} hitSlop={6}>
                        <Ionicons name="locate-outline" size={14} color={c.primaryDark} />
                        <Text style={styles.focoText}>{t("foco.selo", { foco: t(`foco.rotulos.${foco}`) })}</Text>
                        <Ionicons name="close" size={15} color={c.primaryDark} />
                    </Pressable>
                </View>
            ) : null}
            <ReguaConcierge compacta={teclado > 0} />

            <View style={{ flex: 1, paddingBottom: teclado > 0 ? teclado : TAB_BAR_SPACE - 16 }}>
                <ScrollView ref={scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
                    <View style={styles.whenRow}>
                        <Text style={styles.when}>{t("concierge.hoje", { hora: now })}</Text>
                        {/* O selo some quando quem respondeu foi o concierge de verdade (motor do BotAí). */}
                        {messages.some((m) => m.source === "motor") ? null : <DemoBadge />}
                    </View>
                    {messages.map((m, i) => (
                        <View key={m.id} onLayout={(e) => (ys.current[m.id] = e.nativeEvent.layout.y)}>
                            <Bubble m={m} escolhidas={m.options?.length ? escolhas(messages, i, fraseEscolha) : undefined} />
                        </View>
                    ))}
                    {typing ? <Typing /> : null}
                    {quick?.length ? (
                        <View style={styles.quick}>
                            {quick.map((q) => (
                                <Chip key={q} label={q} tone="resposta" icon="chatbubble-ellipses-outline" onPress={() => submit(q)} />
                            ))}
                        </View>
                    ) : null}
                </ScrollView>

                <View style={styles.inputBar}>
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder={t("concierge.escreva")}
                        placeholderTextColor={c.text.secondary}
                        style={styles.input}
                        onSubmitEditing={() => submit(text)}
                        returnKeyType="send"
                        multiline={false}
                    />
                    <Pressable onPress={() => submit(text)} style={styles.send} accessibilityRole="button" accessibilityLabel={t("concierge.enviar")}>
                        <Ionicons name="arrow-up" size={20} color="#fff" />
                    </Pressable>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    focoLinha: { flexDirection: "row", paddingHorizontal: 12, paddingTop: 8, paddingBottom: 2, backgroundColor: c.surface },
    foco: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.primarySoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(10,110,140,0.25)" },
    focoText: { fontSize: 13, fontWeight: "700", color: c.primaryDark },
    typing: { flexDirection: "row", gap: 5, alignItems: "center", paddingVertical: 14 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary },
    safe: { flex: 1, backgroundColor: c.background },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
    },
    hBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
    hTitle: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    hSub: { fontSize: 13, color: c.success, fontWeight: "600" },
    online: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.success },
    list: { padding: 16, gap: 12, paddingBottom: 24 },
    whenRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 4 },
    when: { fontSize: 12, color: c.text.secondary },
    bubble: { maxWidth: "84%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
    mine: { backgroundColor: c.primary, borderBottomRightRadius: 6 },
    theirs: { backgroundColor: c.primarySoft, borderBottomLeftRadius: 6 },
    bubbleText: { fontSize: 15, lineHeight: 21, color: c.text.primary },
    quick: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    plan: {
        width: "92%",
        backgroundColor: c.surface,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 1,
        borderColor: c.border,
        padding: 14,
        gap: 12,
    },
    planHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 },
    planTitle: { fontFamily: theme.font.title, fontSize: 16, color: c.text.primary, flexShrink: 1 },
    people: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.primarySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    peopleText: { fontSize: 12, color: c.primaryDark, fontWeight: "600" },
    planItem: { flexDirection: "row", alignItems: "center", gap: 12 },
    planThumb: { width: 44, height: 44, borderRadius: 12 },
    planName: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    planLabel: { fontSize: 13, color: c.text.secondary },
    planTime: { fontFamily: theme.font.title, fontSize: 16, color: c.primary },
    planDay: { fontSize: 12, color: c.text.secondary },
    inputBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        padding: 10,
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.border,
    },
    input: {
        flex: 1,
        height: 46,
        borderRadius: 23,
        backgroundColor: c.background,
        paddingHorizontal: 16,
        fontSize: 15,
        color: c.text.primary,
        borderWidth: 1,
        borderColor: c.border,
    },
    send: { width: 46, height: 46, borderRadius: 23, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
});
