import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SeloEstrelas } from "@/components/Estrelas";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import type { Place } from "@/types/borai";
import { catalogo } from "@/services/catalogo";
import { useTx } from "@/hooks/useTx";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { Photo } from "@/components/UI";
import { Coracao } from "@/components/Coracao";
import { cidadeEDistancia } from "@/services/perto";
import { linhaDoTipo, nomeDoTipo } from "@/services/tipoDoLugar";
import { pertoAtivo, usePertoStore } from "@/stores/pertoStore";

const c = theme.colors;

export function distanceLabel(km: number, language: string) {
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString(language, { maximumFractionDigits: 1 })} km`;
}

/** Cartão do lugar na lista (desenho do PostCard da Tagged: foto em cima, borda 1px). */
export function PlaceCard({ place, wide }: { place: Place; wide?: boolean }) {
    const router = useRouter();
    const { t, language } = useI18n();
    const tx = useTx();
    // com a localização ligada, a distância de exemplo da demonstração (medida de São Paulo) não aparece
    const comGps = usePertoStore((s) => pertoAtivo(s) === "gps");
    const perto = typeof place.pertoKm === "number" ? cidadeEDistancia(place.city, place.pertoKm, language) : "";
    return (
        <Pressable
            onPress={() => router.push(`/lugar/${place.id}`)}
            accessibilityRole="button"
            accessibilityLabel={place.name}
            style={({ pressed }) => [styles.card, wide ? { width: "100%" } : { width: 220 }, pressed && { opacity: 0.92 }]}
        >
            <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={wide ? 150 : 120} radius={0}>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{t(`categorias.${place.category}`)}</Text>
                </View>
                <Coracao lugarId={place.id} nome={place.name} size={17} style={styles.coracao} />
                <SeloEstrelas lugar={place} />
            </Photo>
            <View style={styles.body}>
                <Text style={styles.name}>{place.name}</Text>
                <Text style={styles.kind}>{perto ? nomeDoTipo(place.subtype, t, place.category) : linhaDoTipo(place, t)}</Text>
                {/* Perto de mim: a cidade e a distância ("Rio Claro · 30 km") */}
                {perto ? (
                    <View style={styles.dist}>
                        <Ionicons name="locate" size={12} color={c.primaryDark} />
                        <Text style={styles.pertoText}>{perto}</Text>
                    </View>
                ) : null}
                <View style={styles.row}>
                    <View style={styles.visitas}>
                        <Ionicons name="qr-code-outline" size={12} color={c.text.secondary} />
                        <Text style={styles.distText}>{t("comum.visitas", { n: place.visits })}</Text>
                    </View>
                    {place.origem !== "motor" && !perto && !comGps ? (
                        <View style={styles.dist}>
                            <Ionicons name="navigate" size={12} color={c.text.secondary} />
                            <Text style={styles.distText}>{distanceLabel(place.distanceKm, language)}</Text>
                        </View>
                    ) : null}
                </View>
                <View style={styles.live}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>{tx(place.now)}</Text>
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: c.card,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 1,
        borderColor: c.border,
        overflow: "hidden",
    },
    badge: {
        position: "absolute",
        top: 10,
        left: 10,
        backgroundColor: "rgba(255,255,255,0.92)",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: theme.borderRadius.full,
    },
    coracao: { position: "absolute", top: 6, right: 6 },
    visitas: { flexDirection: "row", alignItems: "center", gap: 4 },
    badgeText: { fontSize: 12, fontWeight: "600", color: c.primaryDark },
    body: { padding: 12, gap: 4 },
    name: { fontFamily: theme.font.title, fontSize: theme.size.cardTitle, color: c.text.primary, letterSpacing: -0.3 },
    kind: { fontSize: theme.size.support, color: c.text.secondary, fontWeight: "400" },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 2 },
    dist: { flexDirection: "row", alignItems: "center", gap: 3 },
    pertoText: { fontSize: theme.size.support, color: c.primaryDark, fontWeight: "700" },
    distText: { fontSize: theme.size.support, color: c.text.secondary, fontWeight: "400" },
    live: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
    liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.success },
    liveText: { fontSize: 12, color: c.success, fontWeight: "600", flexShrink: 1 },
});
