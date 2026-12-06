/**
 * 🚀 UpdateModal: "Tem Boraí novo". Mesmo aviso da Tagged, com o visual do Boraí.
 * Gentil: "Atualizar agora" e "Depois". O "Depois" cala até a próxima abertura.
 * Só some o "Depois" quando o latest.json marca a versão como obrigatória.
 */
import React, { useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Button } from "@/components/UI";
import { useI18n } from "@/hooks/useI18n";
import type { AppUpdateInfo } from "@/services/appUpdateService";
import { downloadAndInstallApk } from "@/services/apkInstaller";

const c = theme.colors;
const ICONE = require("../assets/images/icon.png");

export function UpdateModal({ info, onClose }: { info: AppUpdateInfo; onClose: () => void }) {
    const { t } = useI18n();
    const [baixando, setBaixando] = useState(false);
    const [progresso, setProgresso] = useState(0);
    const [falhou, setFalhou] = useState(false);
    const pct = Math.round(progresso * 100);

    const atualizar = async () => {
        if (baixando) return;
        setBaixando(true);
        setFalhou(false);
        setProgresso(0);
        const ok = await downloadAndInstallApk(info.apkUrl, setProgresso);
        setBaixando(false);
        if (!ok) setFalhou(true);
    };

    return (
        <Modal visible transparent animationType="fade" onRequestClose={info.mandatory ? () => {} : onClose}>
            <View style={styles.overlay}>
                <View style={styles.card} accessibilityViewIsModal>
                    <LinearGradient colors={["#0D7A9B", "#08566E"]} style={styles.header}>
                        <Image source={ICONE} style={styles.icon} accessibilityIgnoresInvertColors />
                        <Text style={styles.title} accessibilityRole="header">
                            {t("atualizacao.titulo")}
                        </Text>
                        <Text style={styles.subtitle}>{t("atualizacao.versao", { v: info.version })}</Text>
                    </LinearGradient>

                    {info.notes.length ? (
                        <ScrollView style={styles.notes} contentContainerStyle={{ gap: 8 }} showsVerticalScrollIndicator={false}>
                            <Text style={styles.notesTitle}>{t("atualizacao.novidades")}</Text>
                            {info.notes.map((n, i) => (
                                <View key={i} style={styles.noteRow}>
                                    <Ionicons name="sparkles" size={14} color={c.primary} style={{ marginTop: 3 }} />
                                    <Text style={styles.noteText}>{n}</Text>
                                </View>
                            ))}
                        </ScrollView>
                    ) : null}

                    <Text style={styles.hint}>
                        {baixando ? t("atualizacao.dicaBaixando") : info.mandatory ? t("atualizacao.dicaObrigatoria") : t("atualizacao.dica")}
                    </Text>
                    {falhou ? <Text style={styles.error}>{t("atualizacao.falhou")}</Text> : null}

                    <View style={styles.actions}>
                        <Button
                            label={baixando && pct > 0 ? t("atualizacao.baixando", { pct }) : t("atualizacao.agora")}
                            icon="cloud-download"
                            loading={baixando && pct === 0}
                            onPress={atualizar}
                        />
                        {info.mandatory || baixando ? null : (
                            <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8} style={styles.later}>
                                <Text style={styles.laterText}>{t("atualizacao.depois")}</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: "rgba(8,30,38,0.55)", alignItems: "center", justifyContent: "center", padding: 24 },
    card: { width: "100%", maxWidth: 380, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, overflow: "hidden" },
    header: { alignItems: "center", paddingVertical: 22, paddingHorizontal: 16, gap: 4 },
    icon: { width: 64, height: 64, borderRadius: 16, marginBottom: 8, borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
    title: { fontFamily: theme.font.title, fontSize: 21, color: "#FFFFFF", textAlign: "center" },
    subtitle: { fontSize: 14, color: "rgba(255,255,255,0.92)", fontWeight: "500" },
    notes: { maxHeight: 200, paddingHorizontal: 18, paddingTop: 16 },
    notesTitle: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    noteRow: { flexDirection: "row", gap: 8 },
    noteText: { flex: 1, fontSize: 14, lineHeight: 20, color: c.text.primary },
    hint: { fontSize: 13, lineHeight: 19, color: c.text.secondary, paddingHorizontal: 18, marginTop: 14 },
    error: { fontSize: 13, lineHeight: 19, color: c.error, paddingHorizontal: 18, marginTop: 8, fontWeight: "600" },
    actions: { padding: 16, paddingTop: 14, gap: 4 },
    later: { alignSelf: "center", paddingVertical: 10, paddingHorizontal: 20 },
    laterText: { fontSize: 15, fontWeight: "600", color: c.primary },
});
