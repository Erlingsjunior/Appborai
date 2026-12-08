/**
 * ❤️ Favoritos: os lugares que a pessoa salvou com o coração, para achar rápido.
 * Vazio nunca: sem favoritos, mostra como salvar e os lugares mais bem avaliados.
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Card } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { catalogo } from "@/services/catalogo";
import { useI18n } from "@/hooks/useI18n";
import { useFavoritosStore } from "@/stores/favoritosStore";
import { useMotorStore } from "@/stores/motorStore";

const c = theme.colors;

export default function Favoritos() {
    const { t } = useI18n();
    const router = useRouter();
    useMotorStore((s) => s.lugares);
    const ids = useFavoritosStore((s) => s.lugares);
    const salvos = ids.map((id) => catalogo.place(id)).filter((p) => p != null);
    const sugestoes = catalogo
        .places()
        .filter((p) => !ids.includes(p.id) && p.category !== "trabalho" && p.category !== "transporte")
        .sort((a, b) => b.rating - a.rating || b.visits - a.visits)
        .slice(0, 4);

    return (
        <Screen>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/explorar"))} style={styles.back} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>
            <Text style={styles.title}>{t("favoritos.titulo")}</Text>
            <Text style={styles.sub}>{salvos.length ? t("favoritos.sub", { n: salvos.length }) : t("favoritos.vazioSub")}</Text>

            {salvos.length ? (
                <View style={styles.lista}>
                    {salvos.map((p) => (
                        <PlaceCard key={p.id} place={p} wide />
                    ))}
                </View>
            ) : (
                <Card style={styles.dica}>
                    <View style={styles.dicaIcone}>
                        <Ionicons name="heart" size={22} color="#D64550" />
                    </View>
                    <Text style={styles.dicaTexto}>{t("favoritos.comoSalvar")}</Text>
                </Card>
            )}

            <Text style={styles.secao}>{salvos.length ? t("favoritos.maisParaSalvar") : t("favoritos.queridinhos")}</Text>
            <View style={styles.lista}>
                {sugestoes.map((p) => (
                    <PlaceCard key={p.id} place={p} wide />
                ))}
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    back: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    title: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2, marginBottom: 14 },
    lista: { gap: 12 },
    dica: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
    dicaIcone: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#FBE8EA", alignItems: "center", justifyContent: "center" },
    dicaTexto: { flex: 1, fontSize: 14, lineHeight: 20, color: c.text.primary },
    secao: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary, marginTop: 24, marginBottom: 12, letterSpacing: -0.3 },
});
