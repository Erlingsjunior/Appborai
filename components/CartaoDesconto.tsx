/**
 * 🏷️ Cartão de um desconto (página do lugar, concierge e "Descontos para guardar").
 * Um toque guarda o desconto na carteira; depois o botão leva ao QR em Meus descontos.
 */
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { money } from "@/hooks/useTx";
import { dataDoDia, precoComDesconto, situacaoHoje } from "@/services/descontos";
import { useDescontosStore } from "@/stores/descontosStore";
import type { Desconto } from "@/types/borai";

const c = theme.colors;
/** Sol com texto marrom bem escuro: contraste acima de 7:1. */
const SOL_TEXTO = "#2B1A02";
const MARROM = "#7A4F0E";

export function diaCurto(dia: string, language: string) {
    return dataDoDia(dia).toLocaleDateString(language, { day: "2-digit", month: "2-digit" });
}

/** "R$ 89 → R$ 74 pelo Boraí · até 31/01 · uma vez" */
export function linhaDoDesconto(d: Desconto, t: (k: string, v?: Record<string, string | number>) => string, language: string) {
    const final = precoComDesconto(d);
    const partes = [
        d.item && final != null ? t("descontos.precoPeloBorai", { de: money(d.item.precoBRL, language), por: money(final, language) }) : t("descontos.naLoja"),
        d.validoAte ? t("descontos.ate", { data: diaCurto(d.validoAte, language) }) : null,
        t("descontos.umaVez"),
    ];
    return partes.filter(Boolean).join(" · ");
}

export function CartaoDesconto({ desconto, lugar, destaque = true, compacto = false, mostrarLugar = false }: { desconto: Desconto; lugar: { id: string; name: string }; destaque?: boolean; compacto?: boolean; mostrarLugar?: boolean }) {
    const { t, language } = useI18n();
    const router = useRouter();
    const cupom = useDescontosStore((s) => s.cupons.find((x) => x.descontoId === desconto.id));
    const guardar = useDescontosStore((s) => s.guardar);
    const [aviso, setAviso] = useState<string | null>(null);
    const situacao = cupom ? situacaoHoje(cupom, new Date()) : null;

    const onGuardar = async () => {
        const r = await guardar(desconto, lugar);
        setAviso("erro" in r ? t(r.erro === "usado" ? "descontos.jaUsou" : r.erro === "rede" ? "descontos.semConexao" : "descontos.indisponivel") : null);
    };
    const verQr = () => cupom && router.push(`/meus-descontos?cupom=${cupom.id}`);

    return (
        <View style={[styles.card, destaque && styles.cardDestaque, compacto && styles.cardCompacto]}>
            <View style={styles.topo}>
                <Ionicons name="pricetag" size={compacto ? 14 : 16} color={MARROM} />
                <View style={{ flex: 1 }}>
                    {mostrarLugar ? <Text style={styles.lugar}>{lugar.name}</Text> : null}
                    <Text style={[styles.titulo, compacto && { fontSize: 14.5 }]}>{desconto.titulo}</Text>
                    <Text style={styles.linha}>{linhaDoDesconto(desconto, t, language)}</Text>
                </View>
            </View>
            {situacao === "usado" ? (
                <View style={styles.usado}>
                    <Ionicons name="checkmark-done" size={15} color={c.text.secondary} />
                    <Text style={styles.usadoText}>{t("descontos.jaUsou")}</Text>
                </View>
            ) : situacao === "valido" ? (
                <Pressable onPress={verQr} style={({ pressed }) => [styles.btn, styles.btnGuardado, compacto && styles.btnCompacto, pressed && { backgroundColor: "#D8EFE2" }]} accessibilityRole="button" accessibilityLabel={`${t("descontos.guardado")}: ${desconto.titulo}`}>
                    <Ionicons name="checkmark-circle" size={17} color={c.success} />
                    <Text style={[styles.btnText, { color: c.success }]}>{t("descontos.guardado")}</Text>
                </Pressable>
            ) : (
                <Pressable onPress={onGuardar} style={({ pressed }) => [styles.btn, destaque ? styles.btnSol : styles.btnContorno, compacto && styles.btnCompacto, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${t("descontos.guardar")}: ${desconto.titulo}`}>
                    <Ionicons name="bookmark-outline" size={16} color={destaque ? SOL_TEXTO : c.primary} />
                    <Text style={[styles.btnText, { color: destaque ? SOL_TEXTO : c.primary }]}>{t("descontos.guardar")}</Text>
                </Pressable>
            )}
            {aviso ? <Text style={styles.aviso}>{aviso}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: theme.borderRadius.lg, padding: 14, gap: 10 },
    cardDestaque: { borderColor: c.sun, borderWidth: 1.5 },
    cardCompacto: { padding: 10, gap: 8, borderRadius: 12 },
    topo: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    lugar: { fontSize: 12.5, fontWeight: "700", color: c.text.secondary, marginBottom: 1 },
    titulo: { fontFamily: theme.font.title, fontSize: 16, color: c.primaryDark, marginTop: -2 },
    linha: { fontSize: 13, color: c.text.secondary, marginTop: 2 },
    btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, minHeight: 44, paddingHorizontal: 14 },
    btnCompacto: { minHeight: 40 },
    btnSol: { backgroundColor: c.sun },
    btnContorno: { borderWidth: 1.5, borderColor: c.primary, backgroundColor: c.surface },
    btnGuardado: { backgroundColor: "#E7F4EC" },
    btnText: { fontWeight: "700", fontSize: 14.5 },
    usado: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4 },
    usadoText: { fontSize: 13.5, color: c.text.secondary, fontWeight: "600" },
    aviso: { fontSize: 13, color: c.error, fontWeight: "600" },
});
