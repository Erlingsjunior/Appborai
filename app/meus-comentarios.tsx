/**
 * 💬 Perfil > Meus comentários: o que a pessoa contou dos lugares que visitou.
 * Só existe comentário de visita com o QR Code lido (reserva "feita").
 * Nota 4–5 aparece na página do lugar; nota baixa fica só para o dono (conselho).
 * "Respondido" só aparece quando o dono puder responder (o motor ainda não tem essa rota).
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Button, Card, FirstHere, Photo, Stars } from "@/components/UI";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { catalogo } from "@/services/catalogo";
import { useI18n } from "@/hooks/useI18n";
import { useBookingsStore } from "@/stores/bookingsStore";

const c = theme.colors;

export default function MeusComentarios() {
    const { t, language } = useI18n();
    const router = useRouter();
    const bookings = useBookingsStore((s) => s.bookings);
    const rated = useBookingsStore((s) => s.rated);
    const comentarios = useBookingsStore((s) => s.comentarios);
    const feitas = bookings.filter((b) => b.status === "feita");
    const avaliadas = feitas.filter((b) => rated[b.id]);
    const paraAvaliar = feitas.filter((b) => !rated[b.id]);

    return (
        <Screen>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/perfil"))} style={styles.back} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>
            <Text style={styles.title}>{t("comentarios.titulo")}</Text>
            <Text style={styles.sub}>{t("comentarios.dica")}</Text>

            {paraAvaliar.length ? (
                <Card style={styles.pendente}>
                    <Ionicons name="sparkles-outline" size={18} color="#8A5A12" />
                    <Text style={styles.pendenteText}>{t("comentarios.paraAvaliar", { n: paraAvaliar.length })}</Text>
                    <Button compact variant="suave" label={t("comentarios.avaliarAgora")} onPress={() => router.push(`/avaliar/${paraAvaliar[0].id}`)} />
                </Card>
            ) : null}

            {!avaliadas.length ? (
                <View style={{ marginTop: 16 }}>
                    <FirstHere icon="qr-code-outline" title={t("comentarios.vazioTitulo")} text={t("comentarios.vazioTexto")} action={t("reservas.titulo")} onAction={() => router.push("/reservas")} />
                </View>
            ) : (
                <View style={{ gap: 10, marginTop: 16 }}>
                    {avaliadas.map((b) => {
                        const place = catalogo.place(b.placeId);
                        if (!place) return null;
                        const meu = comentarios[b.id];
                        const nota = meu?.nota ?? rated[b.id];
                        const publico = meu ? meu.publico : nota >= 4;
                        return (
                            <Card key={b.id} style={{ padding: 12, gap: 8 }}>
                                <Pressable onPress={() => router.push(`/lugar/${place.id}`)} style={styles.head} accessibilityRole="link" accessibilityLabel={place.name}>
                                    <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={44} radius={12} style={styles.thumb} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.nome}>{place.name}</Text>
                                        <Text style={styles.quando}>
                                            {place.city}
                                            {meu ? ` · ${new Date(meu.em).toLocaleDateString(language, { day: "2-digit", month: "short" })}` : b.dateLabel ? ` · ${b.dateLabel}` : ""}
                                        </Text>
                                    </View>
                                    <Stars value={nota} size={13} />
                                </Pressable>
                                <Text style={styles.texto}>{meu?.texto ? `“${meu.texto}”` : t("comentarios.soNota")}</Text>
                                <View style={[styles.onde, publico ? { backgroundColor: c.sunSoft } : { backgroundColor: c.primaryMist }]}>
                                    <Ionicons name={publico ? "earth-outline" : "lock-closed-outline"} size={13} color={publico ? "#8A5A12" : c.primaryDark} />
                                    <Text style={[styles.ondeText, { color: publico ? "#7A4F0E" : c.primaryDark }]}>
                                        {publico ? t("comentarios.publico") : meu?.conselhoAoDono ? t("comentarios.conselho") : t("comentarios.soDono")}
                                    </Text>
                                </View>
                            </Card>
                        );
                    })}
                </View>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    back: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    title: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    pendente: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, marginTop: 16, backgroundColor: c.sunSoft },
    pendenteText: { flex: 1, fontSize: 13.5, fontWeight: "600", color: "#5C3A06" },
    head: { flexDirection: "row", alignItems: "center", gap: 10 },
    thumb: { width: 44, height: 44 },
    nome: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    quando: { fontSize: 13, color: c.text.secondary },
    texto: { fontSize: 14, lineHeight: 20, color: c.text.primary },
    onde: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
    ondeText: { fontSize: 12, fontWeight: "700" },
});
