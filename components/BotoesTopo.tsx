/**
 * 🔔❤️ Botões do alto à direita (Explorar e Perfil): Favoritos e o sino do concierge, igual ao do Início.
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Sino } from "@/components/Brand/Sino";
import { useI18n } from "@/hooks/useI18n";
import { tocarSino } from "@/services/sinoSom";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useFavoritosStore } from "@/stores/favoritosStore";
import { usePrefsStore } from "@/stores/prefsStore";

const c = theme.colors;

export function BotoesTopo({ sino = true }: { sino?: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const n = useFavoritosStore((s) => s.lugares.length);
    return (
        <View style={styles.linha}>
            <Pressable onPress={() => router.push("/favoritos")} style={({ pressed }) => [styles.btn, pressed && { backgroundColor: c.primarySoft }]} accessibilityRole="button" accessibilityLabel={t("favoritos.titulo")} hitSlop={4}>
                <Ionicons name={n ? "heart" : "heart-outline"} size={24} color={n ? "#D64550" : c.primary} />
                {n ? (
                    <View style={styles.bolinha}>
                        <Text style={styles.bolinhaTexto}>{n > 9 ? "9+" : n}</Text>
                    </View>
                ) : null}
            </Pressable>
            {sino ? (
                <Pressable
                    onPress={() => {
                        tocarSino(usePrefsStore.getState().somDoSino);
                        useConciergeStore.getState().chamar();
                        router.push("/concierge");
                    }}
                    style={({ pressed }) => [styles.btn, pressed && { backgroundColor: c.primarySoft }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("inicio.abrirConcierge")}
                    hitSlop={4}
                >
                    <Sino size={26} color={c.primary} />
                </Pressable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    linha: { flexDirection: "row", alignItems: "center", gap: 2 },
    btn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    bolinha: { position: "absolute", top: 4, right: 2, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: "#D64550", alignItems: "center", justifyContent: "center" },
    bolinhaTexto: { color: "#fff", fontSize: 10.5, fontWeight: "800" },
});
