/**
 * 🔤 Wordmark "Boraí" — a marca escrita (Poppins 800, só aqui).
 * Mesmo papel do Wordmark da Tagged: nunca escrever a marca em Text solto.
 * O acento do "í" ganha a cor do Sol: é o pingo de calor da marca.
 */
import React from "react";
import { Text } from "react-native";
import { theme } from "@/constants/Theme";

export function Wordmark({ size = 44, color = theme.colors.primary }: { size?: number; color?: string }) {
    return (
        <Text
            accessibilityRole="header"
            accessibilityLabel="Boraí"
            style={{ fontFamily: theme.font.brand, fontSize: size, color, letterSpacing: -1, lineHeight: size * 1.2 }}
        >
            Bora<Text style={{ color: theme.colors.sun }}>í</Text>
        </Text>
    );
}
