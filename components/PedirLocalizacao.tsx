/**
 * 📍 Cartão do Início que pede a localização com o motivo escrito ("para achar o que tem perto de você hoje").
 * Aparece uma vez: some depois de "Usar minha localização" (permitindo ou não), "Digo minha cidade" ou "Agora não".
 * Nunca pede de novo à força: depois disso, só pelo chip "Perto de mim".
 */
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { Button, Card } from "@/components/UI";
import { usePertoStore } from "@/stores/pertoStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { EscolherCidade } from "@/components/EscolherCidade";
import { chaveDoDestino } from "@/services/cidades";

const c = theme.colors;

export function PedirLocalizacao() {
    const { t } = useI18n();
    const mostrar = usePertoStore((s) => s.carregado && s.permissao !== "permitida" && !s.pediu && !s.dispensou && !s.casa);
    const [casaAberta, setCasaAberta] = useState(false);
    if (!mostrar && !casaAberta) return null;
    return (
        <Card style={styles.card}>
            <View style={styles.topo}>
                <View style={styles.icone}>
                    <Ionicons name="locate" size={22} color={c.primary} />
                </View>
                <Text style={styles.titulo}>{t("perto.pedirTitulo")}</Text>
            </View>
            <Text style={styles.texto}>{t("perto.pedirTexto")}</Text>
            <Button
                label={t("perto.permitir")}
                icon="locate"
                onPress={() => {
                    usePrefsStore.getState().limparCidade();
                    usePertoStore.getState().pedir();
                }}
            />
            <View style={styles.linha}>
                <Pressable onPress={() => setCasaAberta(true)} hitSlop={8} accessibilityRole="button" style={styles.link}>
                    <Text style={styles.linkTexto}>{t("perto.digoCidade")}</Text>
                </Pressable>
                <Pressable onPress={() => usePertoStore.getState().dispensar()} hitSlop={8} accessibilityRole="button" style={styles.link}>
                    <Text style={[styles.linkTexto, { color: c.text.secondary }]}>{t("perto.agoraNao")}</Text>
                </Pressable>
            </View>
            <EscolherCidade
                aberta={casaAberta}
                paraCasa
                onFechar={() => setCasaAberta(false)}
                onEscolher={(d) => {
                    usePrefsStore.getState().limparCidade();
                    usePertoStore.getState().setCasa(chaveDoDestino(d));
                }}
            />
        </Card>
    );
}

const styles = StyleSheet.create({
    card: { padding: 16, gap: 10, marginBottom: 20, backgroundColor: c.primaryMist },
    topo: { flexDirection: "row", alignItems: "center", gap: 10 },
    icone: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
    titulo: { flex: 1, fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    texto: { fontSize: 14, lineHeight: 20, color: c.text.primary },
    linha: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    link: { minHeight: 40, justifyContent: "center" },
    linkTexto: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
});
