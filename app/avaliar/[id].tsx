/**
 * 6 · Avaliação depois da visita (só quem teve o QR Code lido).
 *   4–5 estrelas → celebração (etiquetas do que brilhou + confete discreto)
 *   3 estrelas   → o que foi bom e o que pode melhorar
 *   1–2 estrelas → convite para mandar um CONSELHO, só para o dono
 * As estrelas sempre contam na média; o que muda é o jeito de dizer.
 */
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Button, Chip, FirstHere, Photo, Stars } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { useBookingsStore } from "@/stores/bookingsStore";
import { NextIdea } from "@/components/NextIdea";

const c = theme.colors;

function Confetti() {
    const bits = useMemo(
        () =>
            // Só nas faixas laterais (como no protótipo): nunca por cima do texto.
            Array.from({ length: 16 }, (_, i) => ({
                left: `${i % 2 === 0 ? 1 + ((i * 7) % 6) : 92 + ((i * 5) % 6)}%` as const,
                top: 6 + ((i * 53) % 220),
                color: [c.sun, c.primary, "#F3C77A", "#7FB8C9"][i % 4],
                rot: `${(i * 47) % 180}deg`,
            })),
        [],
    );
    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {bits.map((b, i) => (
                <View key={i} style={{ position: "absolute", left: b.left, top: b.top, width: 6, height: 10, borderRadius: 2, backgroundColor: b.color, transform: [{ rotate: b.rot }] }} />
            ))}
        </View>
    );
}

export default function Avaliar() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { t, tList } = useI18n();
    const booking = useBookingsStore((s) => s.bookings.find((b) => b.id === id));
    const rate = useBookingsStore((s) => s.rate);
    const jaAvaliada = useBookingsStore((s) => !!s.rated[id ?? ""]);
    const place = catalogo.place(booking?.placeId ?? "");
    const [stars, setStars] = useState(0);
    const [picked, setPicked] = useState<string[]>([]);
    const [text, setText] = useState("");
    const [sent, setSent] = useState(false);
    const [adviceOpen, setAdviceOpen] = useState(false);

    const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
    const mood = stars >= 4 ? "alta" : stars === 3 ? "meio" : stars > 0 ? "baixa" : null;

    // Só comenta quem teve o QR Code lido na chegada (reserva "feita"). Não há outro caminho para comentar no app.
    if (!place || !booking || booking.status !== "feita") {
        return (
            <Screen>
                <FirstHere icon="qr-code-outline" title={t("avaliar.soComQrTitulo")} text={t("avaliar.soComQrTexto")} action={t("avaliar.voltarReservas")} onAction={() => router.replace("/reservas")} />
            </Screen>
        );
    }
    if (jaAvaliada && !sent) {
        return (
            <Screen>
                <FirstHere icon="ticket-outline" title={t("vazio.avaliarTitulo")} text={t("vazio.avaliarTexto")} action={t("comentarios.titulo")} onAction={() => router.replace("/meus-comentarios")} />
            </Screen>
        );
    }

    const submit = () => {
        const texto = text.trim() || picked.join(", ");
        rate(booking.id, stars, { texto, conselhoAoDono: mood === "baixa" && adviceOpen });
        setSent(true);
    };

    if (sent) {
        const msg = mood === "alta" ? "celebracaoEnviada" : mood === "baixa" && adviceOpen ? "conselhoEnviado" : "obrigado";
        return (
            <Screen>
                <View style={[styles.result, mood === "alta" && { backgroundColor: c.sunSoft }]}>
                    {mood === "alta" ? <Confetti /> : null}
                    <Ionicons name={mood === "alta" ? "sparkles" : "heart"} size={34} color={mood === "alta" ? c.sun : c.primary} />
                    <Text style={styles.resultTitle}>{t(`avaliar.${msg}.titulo`)}</Text>
                    <Text style={styles.resultText}>{t(`avaliar.${msg}.texto`, { lugar: place.name })}</Text>
                </View>
                <Button label={t("comentarios.titulo")} icon="chatbubbles-outline" onPress={() => router.replace("/meus-comentarios")} style={{ marginTop: 16 }} />
                <Button label={t("avaliar.voltarReservas")} variant="contorno" onPress={() => router.replace("/reservas")} style={{ marginVertical: 10 }} />
                <NextIdea after={place} />
            </Screen>
        );
    }

    return (
        <Screen>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/reservas"))} style={styles.back} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>

            <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={120} />
            <View style={styles.verified}>
                <Ionicons name="shield-checkmark" size={14} color="#8A5A12" />
                <Text style={styles.verifiedText}>{t("avaliar.visitaComprovada")}</Text>
            </View>
            <Text style={styles.title}>{t("avaliar.comoFoi", { lugar: place.name })}</Text>
            <Text style={styles.sub}>{t("avaliar.ajuda")}</Text>

            <View style={{ alignItems: "center", marginVertical: 18 }}>
                <Stars value={stars} size={40} onChange={(v) => { setStars(v); setPicked([]); setAdviceOpen(false); }} />
                <Text style={styles.starHint}>{stars ? t(`avaliar.nota${stars}`) : t("avaliar.toque")}</Text>
            </View>

            {mood === "alta" ? (
                <View style={[styles.panel, { backgroundColor: c.sunSoft }]}>
                    <Confetti />
                    <Text style={styles.panelTitle}>{t("avaliar.alta.titulo")}</Text>
                    <Text style={styles.panelText}>{t("avaliar.alta.pergunta")}</Text>
                    <View style={styles.tags}>
                        {tList("avaliar.alta.etiquetas").map((s) => (
                            <Chip key={s} label={s} selected={picked.includes(s)} onPress={() => toggle(s)} />
                        ))}
                    </View>
                    <TextInput value={text} onChangeText={setText} placeholder={t("avaliar.alta.campo")} placeholderTextColor={c.text.secondary} style={styles.input} multiline />
                    <Button label={t("avaliar.alta.enviar")} icon="sparkles" onPress={submit} />
                </View>
            ) : null}

            {mood === "meio" ? (
                <View style={styles.panel}>
                    <Text style={styles.panelTitle}>{t("avaliar.meio.bom")}</Text>
                    <View style={styles.tags}>
                        {tList("avaliar.meio.etiquetasBom").map((s) => (
                            <Chip key={s} label={s} selected={picked.includes(s)} onPress={() => toggle(s)} />
                        ))}
                    </View>
                    <Text style={[styles.panelTitle, { marginTop: 6 }]}>{t("avaliar.meio.melhor")}</Text>
                    <View style={styles.tags}>
                        {tList("avaliar.meio.etiquetasMelhor").map((s) => (
                            <Chip key={s} label={s} selected={picked.includes(s)} onPress={() => toggle(s)} />
                        ))}
                    </View>
                    <Button label={t("avaliar.meio.enviar")} onPress={submit} />
                </View>
            ) : null}

            {mood === "baixa" ? (
                <View style={[styles.panel, { backgroundColor: c.primaryMist }]}>
                    <Text style={styles.panelTitle}>{t("avaliar.baixa.titulo")}</Text>
                    <Text style={styles.panelText}>{t("avaliar.baixa.texto")}</Text>
                    {!adviceOpen ? (
                        <View style={{ gap: 8 }}>
                            <Button label={t("avaliar.baixa.sim")} icon="chatbubble-ellipses" onPress={() => setAdviceOpen(true)} />
                            <Button label={t("avaliar.baixa.agoraNao")} variant="contorno" onPress={submit} />
                        </View>
                    ) : (
                        <>
                            <Text style={[styles.panelTitle, { fontSize: 15 }]}>{t("avaliar.baixa.diferenca")}</Text>
                            <View style={styles.tags}>
                                {tList("avaliar.baixa.etiquetas").map((s) => (
                                    <Chip key={s} label={s} selected={picked.includes(s)} onPress={() => toggle(s)} />
                                ))}
                            </View>
                            <TextInput value={text} onChangeText={setText} placeholder={t("avaliar.baixa.campo")} placeholderTextColor={c.text.secondary} style={styles.input} multiline />
                            <View style={styles.filter}>
                                <Ionicons name="leaf-outline" size={14} color={c.primaryDark} />
                                <Text style={styles.filterText}>{t("avaliar.baixa.filtro")}</Text>
                            </View>
                            <Button label={t("avaliar.baixa.enviar")} onPress={submit} />
                        </>
                    )}
                </View>
            ) : null}
        </Screen>
    );
}

const styles = StyleSheet.create({
    back: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    verified: { flexDirection: "row", alignSelf: "flex-start", alignItems: "center", gap: 6, backgroundColor: c.sunSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 14 },
    verifiedText: { color: "#8A5A12", fontWeight: "700", fontSize: 12 },
    title: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, letterSpacing: -0.3, marginTop: 10 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    starHint: { marginTop: 10, color: c.text.secondary, fontSize: 14, fontWeight: "600" },
    panel: { backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 16, gap: 12, overflow: "hidden" },
    panelTitle: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    panelText: { fontSize: 14, color: c.text.secondary, lineHeight: 20 },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    input: { minHeight: 80, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: theme.borderRadius.md, padding: 12, fontSize: 15, color: c.text.primary, textAlignVertical: "top" },
    filter: { flexDirection: "row", gap: 6, alignItems: "center" },
    filterText: { flex: 1, fontSize: 12, color: c.primaryDark },
    result: { alignItems: "center", gap: 10, padding: 28, borderRadius: theme.borderRadius.xl, backgroundColor: c.primaryMist, overflow: "hidden", marginTop: 40 },
    resultTitle: { fontFamily: theme.font.title, fontSize: 22, color: c.text.primary, textAlign: "center" },
    resultText: { fontSize: 15, color: c.text.secondary, textAlign: "center", lineHeight: 22 },
});
