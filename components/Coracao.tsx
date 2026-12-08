/** ❤️ Coração para salvar o lugar nos favoritos (cartão e página do lugar). */
import React from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { useFavoritosStore } from "@/stores/favoritosStore";

const VERMELHO = "#D64550";

export function Coracao({ lugarId, nome, size = 18, style }: { lugarId: string; nome: string; size?: number; style?: StyleProp<ViewStyle> }) {
    const { t } = useI18n();
    const salvo = useFavoritosStore((s) => s.lugares.includes(lugarId));
    const alternar = useFavoritosStore((s) => s.alternarLugar);
    return (
        <Pressable
            onPress={(e) => {
                e.stopPropagation?.();
                alternar(lugarId);
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.btn, { width: size + 16, height: size + 16, borderRadius: (size + 16) / 2 }, pressed && { transform: [{ scale: 0.92 }] }, style]}
            accessibilityRole="button"
            accessibilityState={{ selected: salvo }}
            accessibilityLabel={`${t(salvo ? "favoritos.tirar" : "favoritos.salvar")}: ${nome}`}
        >
            <Ionicons name={salvo ? "heart" : "heart-outline"} size={size} color={salvo ? VERMELHO : theme.colors.text.primary} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    btn: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.94)" },
});
