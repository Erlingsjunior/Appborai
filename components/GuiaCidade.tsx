/**
 * 🧳 "Antes de ir": moeda, fuso, idioma, gorjeta, tomada e documentos. Só para cidade fora do Brasil.
 * Vem do motor (conferido em verificadoEm); a demonstração usa dados gerais e nunca afirma visto.
 */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import type { GuiaDaCidade } from "@/services/concierge";

const c = theme.colors;
const LINHAS: { k: "moeda" | "fuso" | "idioma" | "gorjeta" | "tomada" | "documentos"; icon: keyof typeof Ionicons.glyphMap }[] = [
    { k: "moeda", icon: "cash-outline" },
    { k: "fuso", icon: "time-outline" },
    { k: "idioma", icon: "chatbubbles-outline" },
    { k: "gorjeta", icon: "hand-left-outline" },
    { k: "tomada", icon: "flash-outline" },
    { k: "documentos", icon: "document-text-outline" },
];

export function GuiaCidade({ guia }: { guia: GuiaDaCidade }) {
    const { t, language } = useI18n();
    const quando = guia.verificadoEm && !isNaN(Date.parse(guia.verificadoEm)) ? new Date(guia.verificadoEm).toLocaleDateString(language, { day: "2-digit", month: "2-digit", year: "numeric" }) : null;
    return (
        <View style={styles.card}>
            <View style={styles.topo}>
                <Ionicons name="airplane-outline" size={18} color={c.primaryDark} />
                <Text style={styles.titulo}>{t("guia.titulo", { cidade: guia.cidade })}</Text>
            </View>
            {LINHAS.map((l) => (
                <View key={l.k} style={styles.linha}>
                    <Ionicons name={l.icon} size={16} color={c.primary} style={{ marginTop: 2 }} />
                    <Text style={styles.rotulo}>{t(`guia.${l.k}`)}</Text>
                    <Text style={styles.valor}>{guia[l.k]}</Text>
                </View>
            ))}
            {quando ? <Text style={styles.conferido}>{t("guia.verificado", { data: quando })}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { width: "92%", backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 14, gap: 8 },
    topo: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
    titulo: { fontFamily: theme.font.title, fontSize: 16, color: c.text.primary, flexShrink: 1 },
    linha: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    rotulo: { width: 92, fontSize: 13.5, fontWeight: "700", color: c.text.secondary },
    valor: { flex: 1, fontSize: 14, color: c.text.primary, lineHeight: 19 },
    conferido: { fontSize: 12, color: c.text.secondary },
});
