/**
 * 📷 Minhas fotos: todas as fotos das visitas comprovadas. Tocar abre em tela cheia,
 * com a estrela para marcar como favorita (as favoritas aparecem primeiro no Perfil).
 */
import React, { useState } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { FirstHere, Photo } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { fotosDoViajante } from "@/services/fotos";
import { useI18n } from "@/hooks/useI18n";
import { useBookingsStore } from "@/stores/bookingsStore";
import { useFavoritosStore } from "@/stores/favoritosStore";

const c = theme.colors;

export default function Fotos() {
    const { t } = useI18n();
    const router = useRouter();
    const bookings = useBookingsStore((s) => s.bookings);
    const favoritas = useFavoritosStore((s) => s.fotos);
    const alternarFoto = useFavoritosStore((s) => s.alternarFoto);
    const fotos = fotosDoViajante(bookings);
    const [aberta, setAberta] = useState<number | null>(null);
    const atual = aberta != null ? fotos[aberta] : null;
    const ref = atual ? catalogo.photo(atual.chave) : undefined;

    return (
        <Screen>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/perfil"))} style={styles.back} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>
            <Text style={styles.title}>{t("fotos.titulo")}</Text>
            <Text style={styles.sub}>{fotos.length ? t("fotos.sub", { n: fotos.length }) : t("fotos.vazioSub")}</Text>

            {fotos.length ? (
                <View style={styles.grid}>
                    {fotos.map((f, i) => {
                        const p = catalogo.place(f.lugarId);
                        const fav = favoritas.includes(f.chave);
                        return (
                            <Pressable key={f.chave} onPress={() => setAberta(i)} style={styles.cell} accessibilityRole="imagebutton" accessibilityLabel={`${f.lugarNome}, ${f.cidade}`}>
                                <Photo colors={p?.colors ?? [c.primarySoft, c.primary, c.primaryDark]} foto={catalogo.photo(f.chave)} height={120} radius={12}>
                                    {fav ? (
                                        <View style={styles.estrela}>
                                            <Ionicons name="star" size={13} color={c.sun} />
                                        </View>
                                    ) : null}
                                </Photo>
                            </Pressable>
                        );
                    })}
                </View>
            ) : (
                <FirstHere icon="camera-outline" title={t("vazio.perfilTitulo")} text={t("vazio.perfilTexto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
            )}

            <Modal visible={!!atual} animationType="fade" onRequestClose={() => setAberta(null)} transparent={false}>
                <SafeAreaView style={styles.cheia}>
                    <View style={styles.topo}>
                        <Pressable onPress={() => setAberta(null)} style={styles.redondo} accessibilityRole="button" accessibilityLabel={t("espalhar.fechar")}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </Pressable>
                        {atual ? (
                            <Pressable onPress={() => alternarFoto(atual.chave)} style={styles.favBtn} accessibilityRole="button" accessibilityState={{ selected: favoritas.includes(atual.chave) }}>
                                <Ionicons name={favoritas.includes(atual.chave) ? "star" : "star-outline"} size={20} color={c.sun} />
                                <Text style={styles.favTexto}>{t(favoritas.includes(atual.chave) ? "fotos.favorita" : "fotos.marcarFavorita")}</Text>
                            </Pressable>
                        ) : null}
                    </View>
                    {ref ? <Image source={ref.source} style={styles.imagem} resizeMode="contain" accessibilityLabel={atual?.lugarNome} /> : null}
                    {atual ? (
                        <View style={styles.rodape}>
                            <Pressable disabled={aberta === 0} onPress={() => setAberta((i) => Math.max(0, (i ?? 0) - 1))} style={[styles.redondo, aberta === 0 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={t("fotos.anterior")}>
                                <Ionicons name="chevron-back" size={24} color="#fff" />
                            </Pressable>
                            <Pressable
                                style={{ flex: 1 }}
                                onPress={() => {
                                    setAberta(null);
                                    router.push(`/lugar/${atual.lugarId}`);
                                }}
                                accessibilityRole="link"
                            >
                                <Text style={styles.lugar}>{atual.lugarNome}</Text>
                                <Text style={styles.cidade}>
                                    {atual.cidade} · {(aberta ?? 0) + 1}/{fotos.length}
                                </Text>
                            </Pressable>
                            <Pressable disabled={aberta === fotos.length - 1} onPress={() => setAberta((i) => Math.min(fotos.length - 1, (i ?? 0) + 1))} style={[styles.redondo, aberta === fotos.length - 1 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={t("fotos.proxima")}>
                                <Ionicons name="chevron-forward" size={24} color="#fff" />
                            </Pressable>
                        </View>
                    ) : null}
                </SafeAreaView>
            </Modal>
        </Screen>
    );
}

const styles = StyleSheet.create({
    back: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    title: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2, marginBottom: 14 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    cell: { width: "32.4%" },
    estrela: { position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
    cheia: { flex: 1, backgroundColor: "#0B0F12" },
    topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12 },
    redondo: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
    favBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.14)" },
    favTexto: { color: "#fff", fontWeight: "700", fontSize: 14 },
    imagem: { flex: 1, width: "100%" },
    rodape: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
    lugar: { color: "#fff", fontWeight: "700", fontSize: 16, textAlign: "center" },
    cidade: { color: "#C9D3D9", fontSize: 13, textAlign: "center", marginTop: 2 },
});
