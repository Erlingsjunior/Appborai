/**
 * 🏷️ Perfil › Meus descontos: a carteira do viajante.
 *  - Valendo: o QR (assinado pelo motor, vale uma vez) e, embaixo, o código curto para a loja digitar.
 *  - Já usados e vencidos: só a lembrança.
 *  - Descontos para guardar: nunca fica vazio, sempre há lugares com desconto para escolher.
 * Nada é pago pelo app: o viajante paga direto no lugar.
 */
import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Card, FirstHere } from "@/components/UI";
import { CartaoDesconto, diaCurto, linhaDoDesconto } from "@/components/CartaoDesconto";
import { catalogo } from "@/services/catalogo";
import { melhorDesconto, situacaoHoje } from "@/services/descontos";
import { useI18n } from "@/hooks/useI18n";
import { useDescontosStore } from "@/stores/descontosStore";
import type { Cupom } from "@/types/borai";

const c = theme.colors;
const SUGESTOES = 4;

function CupomValendo({ cupom, destaque }: { cupom: Cupom; destaque: boolean }) {
    const { t, language } = useI18n();
    const router = useRouter();
    return (
        <Card style={[styles.cupom, destaque && { borderColor: c.sun, borderWidth: 1.5 }]}>
            <Text style={styles.cupomTitulo}>{cupom.desconto.titulo}</Text>
            <Text style={styles.cupomLugar}>{t("descontos.mostreNoCaixa", { lugar: cupom.lugarNome })}</Text>
            {cupom.codigo ? (
                <View style={styles.qrBox} accessible accessibilityLabel={t("descontos.qrRotulo", { lugar: cupom.lugarNome })}>
                    <QRCode value={cupom.codigo} size={184} color={c.text.primary} backgroundColor="#fff" />
                </View>
            ) : null}
            {cupom.curto ? (
                <>
                    <Text style={styles.curto} selectable accessibilityLabel={cupom.curto.split("").join(" ")}>
                        {cupom.curto}
                    </Text>
                    <Text style={styles.curtoDica}>{t("descontos.codigoDica")}</Text>
                </>
            ) : null}
            <Text style={styles.vale}>{t("descontos.valeAte", { data: diaCurto(cupom.validoAte, language) })}</Text>
            <Pressable onPress={() => router.push(`/lugar/${cupom.lugarId}`)} style={styles.verPagina} accessibilityRole="link" hitSlop={6}>
                <Text style={styles.verPaginaText}>{t("panorama.verPagina")}</Text>
                <Ionicons name="chevron-forward" size={14} color={c.primaryDark} />
            </Pressable>
        </Card>
    );
}

export default function MeusDescontos() {
    const { t, language } = useI18n();
    const router = useRouter();
    const { cupom: emFoco } = useLocalSearchParams<{ cupom?: string }>();
    const cupons = useDescontosStore((s) => s.cupons);
    useEffect(() => {
        useDescontosStore.getState().sincronizar();
    }, []);
    const agora = new Date();
    const comSituacao = cupons.map((x) => ({ ...x, situacao: situacaoHoje(x, agora) }));
    const valendo = comSituacao.filter((x) => x.situacao === "valido").sort((a, b) => (a.id === emFoco ? -1 : b.id === emFoco ? 1 : 0));
    const passados = comSituacao.filter((x) => x.situacao !== "valido");
    const guardados = new Set(cupons.map((x) => x.descontoId));
    const sugestoes = catalogo
        .places()
        .map((p) => ({ p, d: melhorDesconto(catalogo.descontos(p).filter((d) => !guardados.has(d.id)), agora) }))
        .filter((x): x is { p: (typeof x)["p"]; d: NonNullable<(typeof x)["d"]> } => !!x.d)
        .sort((a, b) => b.p.rating - a.p.rating)
        .slice(0, SUGESTOES);

    return (
        <Screen>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/perfil"))} style={styles.back} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                <Ionicons name="chevron-back" size={22} color={c.text.primary} />
            </Pressable>
            <Text style={styles.title}>{t("descontos.titulo")}</Text>
            <Text style={styles.sub}>{t("descontos.comoFunciona")}</Text>

            {valendo.length ? (
                <View style={{ gap: 12, marginTop: 16 }}>
                    {valendo.map((x) => (
                        <CupomValendo key={x.id} cupom={x} destaque={x.id === emFoco} />
                    ))}
                </View>
            ) : (
                <View style={{ marginTop: 16 }}>
                    <FirstHere icon="pricetag-outline" title={t("descontos.vazioTitulo")} text={t("descontos.vazioTexto")} action={t("descontos.vazioAcao")} onAction={() => router.push("/explorar")} />
                </View>
            )}

            {sugestoes.length ? (
                <>
                    <Text style={styles.secao}>{t("descontos.paraGuardar")}</Text>
                    <View style={{ gap: 10 }}>
                        {sugestoes.map(({ p, d }) => (
                            <CartaoDesconto key={d.id} desconto={d} lugar={p} destaque={false} compacto mostrarLugar />
                        ))}
                    </View>
                </>
            ) : null}

            {passados.length ? (
                <>
                    <Text style={styles.secao}>{t("descontos.passados")}</Text>
                    <View style={{ gap: 8 }}>
                        {passados.map((x) => (
                            <Card key={x.id} style={styles.passado}>
                                <Ionicons name={x.situacao === "usado" ? "checkmark-done" : "time-outline"} size={18} color={c.text.secondary} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.passadoTitulo}>{x.desconto.titulo}</Text>
                                    <Text style={styles.passadoLinha}>
                                        {x.lugarNome} ·{" "}
                                        {x.situacao === "usado" && x.usadoEm
                                            ? t("descontos.usadoEm", { data: new Date(x.usadoEm).toLocaleDateString(language, { day: "2-digit", month: "2-digit" }) })
                                            : t("descontos.vencido", { data: diaCurto(x.validoAte, language) })}
                                    </Text>
                                    <Text style={styles.passadoLinha}>{linhaDoDesconto(x.desconto, t, language)}</Text>
                                </View>
                            </Card>
                        ))}
                    </View>
                </>
            ) : null}
        </Screen>
    );
}

const styles = StyleSheet.create({
    back: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 12 },
    title: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, lineHeight: 20, color: c.text.secondary, marginTop: 2 },
    secao: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary, marginTop: 24, marginBottom: 10 },
    cupom: { alignItems: "center", padding: 18, gap: 4 },
    cupomTitulo: { fontFamily: theme.font.title, fontSize: 19, color: c.primaryDark, textAlign: "center" },
    cupomLugar: { fontSize: 14, color: c.text.secondary, textAlign: "center" },
    qrBox: { padding: 12, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: c.border, marginTop: 12, marginBottom: 8 },
    curto: { fontFamily: theme.font.brand, fontSize: 28, letterSpacing: 6, color: c.primaryDark, marginTop: 4 },
    curtoDica: { fontSize: 12.5, color: c.text.secondary, textAlign: "center" },
    vale: { fontSize: 14, fontWeight: "700", color: "#7A4F0E", marginTop: 8 },
    verPagina: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 8, minHeight: 32 },
    verPaginaText: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
    passado: { flexDirection: "row", gap: 10, padding: 12, alignItems: "flex-start" },
    passadoTitulo: { fontSize: 14.5, fontWeight: "700", color: c.text.primary },
    passadoLinha: { fontSize: 13, color: c.text.secondary, marginTop: 1 },
});
