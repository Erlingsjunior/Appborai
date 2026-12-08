/**
 * 🔳 No topo da página do negócio, quando a pessoa chegou pelo QR do Boraí colado lá e o QR tem desconto:
 * "Desconto deste QR: <título>" + "Guardar meu desconto" (vira cupom em Perfil › Meus descontos).
 * Sem login: vai para a entrada e volta para o QR depois.
 */
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { Button, Card } from "@/components/UI";
import { useAuthStore } from "@/stores/authStore";
import { useDescontosStore } from "@/stores/descontosStore";
import type { ErroGuardarQr } from "@/services/qr";

const c = theme.colors;

export function CartaoDoQr({ codigo, titulo }: { codigo: string; titulo: string }) {
    const { t } = useI18n();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const [guardando, setGuardando] = useState(false);
    const [erro, setErro] = useState<ErroGuardarQr | null>(null);

    const guardar = async () => {
        if (!user) {
            router.push({ pathname: "/entrada", params: { voltar: `/q/${codigo}` } });
            return;
        }
        setGuardando(true);
        setErro(null);
        const r = await useDescontosStore.getState().guardarDoQr(codigo);
        setGuardando(false);
        if ("cupom" in r) router.push(`/meus-descontos?cupom=${encodeURIComponent(r.cupom.id)}`);
        else if (r.erro === "login") router.push({ pathname: "/entrada", params: { voltar: `/q/${codigo}` } });
        else setErro(r.erro);
    };

    return (
        <Card style={styles.card}>
            <View style={styles.topo}>
                <Ionicons name="qr-code" size={22} color={c.primaryDark} />
                <Text style={styles.rotulo}>{t("qr.descontoDeste")}</Text>
            </View>
            <Text style={styles.titulo}>{titulo}</Text>
            <Button label={t("qr.guardar")} icon="pricetag" loading={guardando} onPress={guardar} />
            {erro ? <Text style={styles.erro}>{t(`qr.erros.${erro}`)}</Text> : null}
            {!user ? <Text style={styles.dica}>{t("qr.entrarParaGuardar")}</Text> : null}
        </Card>
    );
}

const styles = StyleSheet.create({
    card: { padding: 16, gap: 10, backgroundColor: c.primaryMist, borderColor: c.primary, borderWidth: 1.5 },
    topo: { flexDirection: "row", alignItems: "center", gap: 8 },
    rotulo: { fontSize: 13, fontWeight: "700", color: c.primaryDark, textTransform: "uppercase", letterSpacing: 0.4 },
    titulo: { fontFamily: theme.font.title, fontSize: 19, color: c.text.primary },
    erro: { fontSize: 14, lineHeight: 20, color: c.text.primary, fontWeight: "600" },
    dica: { fontSize: 13, color: c.text.secondary },
});
