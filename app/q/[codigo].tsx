/**
 * 🔳 QR do Boraí colado no negócio: borai://q/<código> ou https://appborai.com/q/<código> (App Link).
 * Pergunta ao motor (GET /q/:codigo, sem login) e:
 *   ativo        → abre a página do negócio (com o cartão "Desconto deste QR", se houver);
 *   virgem       → ainda não foi ativado (convite para virar parceiro);
 *   pausado      → pausado pelo negócio;
 *   desconhecido → não reconhecido.
 */
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { Button, FirstHere } from "@/components/UI";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { codigoDoQr, lerRespostaQr, type RespostaQr } from "@/services/qr";

const c = theme.colors;
/** Página do site para quem tem um negócio. */
export const CONVITE_PARCEIRO = "https://appborai.com/";

export default function AbrirQr() {
    const { codigo: bruto } = useLocalSearchParams<{ codigo: string }>();
    const codigo = codigoDoQr(bruto);
    const router = useRouter();
    const { t } = useI18n();
    const [resp, setResp] = useState<RespostaQr | null>(null);
    const [semRede, setSemRede] = useState(false);
    const [tentativa, setTentativa] = useState(0);

    useEffect(() => {
        if (!codigo) {
            setResp({ situacao: "desconhecido" });
            return;
        }
        if (!motorLigado) {
            setSemRede(true);
            return;
        }
        let vivo = true;
        setSemRede(false);
        chamarMotor<unknown>(`/q/${encodeURIComponent(codigo)}`, { ms: 10_000 })
            .then((r) => {
                if (!vivo) return;
                const lido = lerRespostaQr(r);
                if (lido.situacao === "ativo" && lido.lugar) {
                    // a página do negócio, com o desconto do QR no topo
                    router.replace({ pathname: "/lugar/[id]", params: { id: lido.lugar.id, qr: codigo, ...(lido.desconto ? { qrDesconto: lido.desconto.titulo } : {}) } });
                    return;
                }
                setResp(lido);
            })
            .catch((e) => {
                if (!vivo) return;
                // 404 do motor = QR que ele não conhece
                if ((e as { status?: number })?.status === 404) setResp({ situacao: "desconhecido" });
                else setSemRede(true);
            });
        return () => {
            vivo = false;
        };
    }, [codigo, tentativa, router]);

    const voltar = () => (router.canGoBack() ? router.back() : router.replace("/inicio"));

    return (
        <SafeAreaView style={styles.safe}>
            <Pressable onPress={voltar} style={styles.round} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>
            {semRede ? (
                <FirstHere icon="cloud-offline-outline" title={t("qr.semRedeTitulo")} text={t("qr.semRedeTexto")} action={t("qr.tentarDeNovo")} onAction={() => setTentativa((n) => n + 1)} />
            ) : !resp ? (
                <View style={styles.carregando}>
                    <ActivityIndicator color={c.primary} />
                    <Text style={styles.carregandoTexto}>{t("qr.abrindo")}</Text>
                </View>
            ) : resp.situacao === "virgem" ? (
                <View style={{ gap: 14 }}>
                    <FirstHere icon="qr-code-outline" title={t("qr.virgemTitulo")} text={t("qr.virgemTexto")} />
                    <Button label={t("qr.virarParceiro")} icon="storefront-outline" onPress={() => Linking.openURL(CONVITE_PARCEIRO).catch(() => {})} />
                    <Button label={t("qr.explorar")} variant="suave" onPress={() => router.replace("/explorar")} />
                </View>
            ) : resp.situacao === "pausado" ? (
                <View style={{ gap: 14 }}>
                    <FirstHere icon="pause-circle-outline" title={t("qr.pausadoTitulo")} text={t("qr.pausadoTexto")} />
                    <Button label={t("qr.explorar")} variant="suave" onPress={() => router.replace("/explorar")} />
                </View>
            ) : (
                <View style={{ gap: 14 }}>
                    <FirstHere icon="help-circle-outline" title={t("qr.desconhecidoTitulo")} text={t("qr.desconhecidoTexto")} />
                    <Button label={t("qr.explorar")} variant="suave" onPress={() => router.replace("/explorar")} />
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background, padding: 16, gap: 16 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
    carregando: { alignItems: "center", gap: 12, marginTop: 60 },
    carregandoTexto: { fontSize: 15, color: c.text.secondary },
});
