/**
 * 📣 Perfil › "Boraí espalhar!": manda o instalador para os outros pelo compartilhar do celular
 * (WhatsApp e outros). A pessoa escolhe o app do viajante ou o app do parceiro.
 * Os links ficam em config/espalhar.ts e levam o @ de quem espalhou (?c=).
 */
import React, { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { linkDeConvite, type QualApp } from "@/config/espalhar";

const c = theme.colors;
const SOL_TEXTO = "#2B1A02";

export function BoraiEspalhar({ handle }: { handle?: string | null }) {
    const { t } = useI18n();
    const [aberto, setAberto] = useState(false);

    const espalhar = (app: QualApp) => {
        const link = linkDeConvite(app, handle);
        const message = t(app === "viajante" ? "espalhar.msgViajante" : "espalhar.msgParceiro", { link });
        Share.share({ message, title: t("espalhar.titulo") }).catch(() => {});
    };

    const Opcao = ({ app, icon }: { app: QualApp; icon: React.ComponentProps<typeof Ionicons>["name"] }) => (
        <Pressable onPress={() => espalhar(app)} style={({ pressed }) => [styles.opcao, pressed && { backgroundColor: c.primarySoft }]} accessibilityRole="button" accessibilityLabel={t(`espalhar.${app}`)}>
            <View style={styles.opcaoIcone}>
                <Ionicons name={icon} size={20} color={c.primary} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.opcaoTitulo}>{t(`espalhar.${app}`)}</Text>
                <Text style={styles.opcaoDica}>{t(`espalhar.${app}Dica`)}</Text>
            </View>
            <Ionicons name="share-social" size={20} color={c.primary} />
        </Pressable>
    );

    return (
        <View style={styles.caixa}>
            <Pressable onPress={() => setAberto((a) => !a)} style={({ pressed }) => [styles.botao, pressed && { opacity: 0.9 }]} accessibilityRole="button" accessibilityLabel={t("espalhar.titulo")} accessibilityState={{ expanded: aberto }}>
                <Ionicons name="megaphone" size={24} color={SOL_TEXTO} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.titulo}>{t("espalhar.titulo")}</Text>
                    <Text style={styles.dica}>{t("espalhar.dica")}</Text>
                </View>
                <Ionicons name={aberto ? "chevron-up" : "chevron-down"} size={20} color={SOL_TEXTO} />
            </Pressable>
            {aberto ? (
                <View style={styles.opcoes}>
                    <Opcao app="viajante" icon="airplane-outline" />
                    <Opcao app="parceiro" icon="storefront-outline" />
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    caixa: { marginBottom: 12, borderRadius: theme.borderRadius.lg, overflow: "hidden", backgroundColor: c.sunSoft, borderWidth: 1.5, borderColor: c.sun },
    botao: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: c.sun },
    titulo: { fontFamily: theme.font.title, fontSize: 18, color: SOL_TEXTO },
    dica: { fontSize: 13, lineHeight: 18, color: SOL_TEXTO },
    opcoes: { padding: 10, gap: 8 },
    opcao: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    opcaoIcone: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    opcaoTitulo: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    opcaoDica: { fontSize: 13, lineHeight: 18, color: c.text.secondary },
});
