/**
 * 🌱 Lista vazia (só parceiros): "Ainda estamos chegando na sua região".
 * Convida a indicar um lugar para virar parceiro (compartilhar do celular, com o link do Boraí Parceiro)
 * e a falar com o concierge. Nunca parece tela abandonada.
 */
import React from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { linkDeConvite } from "@/config/espalhar";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/UI";

const c = theme.colors;

export function ChegandoNaRegiao({ compacto }: { compacto?: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const handle = useAuthStore((s) => s.user?.handle);

    const indicar = () => {
        const link = linkDeConvite("parceiro", handle);
        Share.share({ message: t("chegando.msgIndicar", { link }), title: t("chegando.indicar") }).catch(() => {});
    };

    return (
        <View style={[styles.caixa, compacto && { paddingVertical: 18 }]}>
            <View style={styles.icone}>
                <Ionicons name="storefront-outline" size={26} color={c.primary} />
            </View>
            <Text style={styles.titulo}>{t("chegando.titulo")}</Text>
            <Text style={styles.texto}>{t("chegando.texto")}</Text>
            <Button label={t("chegando.indicar")} icon="share-social-outline" onPress={indicar} style={{ alignSelf: "stretch", marginTop: 6 }} />
            <Pressable onPress={() => router.push("/concierge")} accessibilityRole="button" accessibilityLabel={t("vazio.falarConcierge")} style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
                <Text style={styles.linkTexto}>{t("vazio.falarConcierge")}</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    caixa: { backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.border, paddingHorizontal: 20, paddingVertical: 26, alignItems: "center", gap: 8 },
    icone: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: 4 },
    titulo: { fontFamily: theme.font.title, fontSize: 19, color: c.text.primary, textAlign: "center" },
    texto: { fontSize: 15, lineHeight: 22, color: c.text.secondary, textAlign: "center" },
    link: { paddingVertical: 10, paddingHorizontal: 12 },
    linkTexto: { fontSize: 15, fontWeight: "700", color: c.primaryDark },
});
