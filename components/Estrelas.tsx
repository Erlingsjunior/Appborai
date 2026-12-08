/**
 * ⭐ Estrelas do Boraí (viajante e parceiro): "Você é 4,8 de 5 estrelas".
 * Menos de 3 avaliações = "Novo". Abaixo de 4 = aviso gentil com dicas para subir.
 * A regra fica em services/estrelas.ts; a nota vem do motor (só avalia quem teve o QR lido).
 */
import React from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { estrelasDe, estrelasDoLugar, notaTexto, type Estrelas } from "@/services/estrelas";

type LugarComNota = Parameters<typeof estrelasDoLugar>[0];
import { useI18n } from "@/hooks/useI18n";

const c = theme.colors;
const MARROM = "#7A4F0E";
const VERMELHO = "#9A3B2C";

/** Cinco estrelas com meia estrela (4,5 = quatro cheias e uma pela metade). */
export function LinhaEstrelas({ nota, size = 16 }: { nota: number; size?: number }) {
    return (
        <View style={{ flexDirection: "row", gap: 1 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {[1, 2, 3, 4, 5].map((n) => {
                const nome = nota >= n - 0.25 ? "star" : nota >= n - 0.75 ? "star-half" : "star-outline";
                return <Ionicons key={n} name={nome} size={size} color={c.sun} />;
            })}
        </View>
    );
}

/** Selo branco para cima da foto dos cards: "★ 4,7" ou "Novo". */
export function SeloEstrelas({ lugar, style }: { lugar: LugarComNota; style?: StyleProp<ViewStyle> }) {
    const { t, language } = useI18n();
    const e = estrelasDoLugar(lugar);
    const rotulo = e.novo ? t("estrelas.novo") : notaTexto(e.nota, language);
    return (
        <View style={[styles.selo, style]} accessibilityLabel={e.novo ? t("estrelas.novo") : t("estrelas.deCinco", { nota: rotulo })}>
            <Ionicons name={e.novo ? "sparkles" : "star"} size={13} color={e.novo ? c.primary : c.sun} />
            <Text style={styles.seloTexto}>{rotulo}</Text>
        </View>
    );
}

/** Linha grande da página do lugar: estrelas + "4,7 de 5" + "· 23 avaliações". */
export function NotaDoLugar({ lugar }: { lugar: LugarComNota }) {
    const { t, language } = useI18n();
    const e = estrelasDoLugar(lugar);
    if (e.novo) {
        return (
            <View style={styles.notaLinha}>
                <Ionicons name="sparkles" size={16} color={c.primary} />
                <Text style={styles.notaNum}>{t("estrelas.novo")}</Text>
                <Text style={styles.notaTotal}>{t("estrelas.lugarNovo")}</Text>
            </View>
        );
    }
    const n = notaTexto(e.nota, language);
    return (
        <View style={styles.notaLinha} accessibilityLabel={`${t("estrelas.deCinco", { nota: n })}, ${t("estrelas.avaliacoes", { n: e.total })}`}>
            <LinhaEstrelas nota={e.nota} size={18} />
            <Text style={styles.notaNum}>{t("estrelas.deCinco", { nota: n })}</Text>
            <Text style={styles.notaTotal}>· {t("estrelas.avaliacoes", { n: e.total })}</Text>
        </View>
    );
}

/** Cartão do Perfil: "Você é 4,8 de 5 estrelas", com aviso abaixo de 4. */
export function CartaoEstrelas({
    nota,
    total,
    carregando,
    novo,
    baixa,
    aviso,
}: {
    nota: number | null | undefined;
    total: number | null | undefined;
    carregando?: boolean;
    /** o motor disse "Novo" / "baixa": vale o que ele diz */
    novo?: boolean;
    baixa?: boolean;
    /** texto pronto do motor sobre como melhorar */
    aviso?: string;
}) {
    const { t, language } = useI18n();
    const base = estrelasDe(nota, total);
    const e: Estrelas = novo ? { novo: true, total: base.total } : base.novo ? base : { ...base, alerta: base.alerta || !!baixa };
    return (
        <View style={{ gap: 10 }}>
            <View style={styles.cartao}>
                <View style={styles.circulo}>
                    {e.novo ? <Ionicons name="sparkles" size={24} color={MARROM} /> : <Text style={styles.circuloNum}>{notaTexto(e.nota, language)}</Text>}
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                    {carregando ? (
                        <Text style={styles.titulo}>{t("pontuacao.carregando")}</Text>
                    ) : e.novo ? (
                        <>
                            <Text style={styles.titulo}>{t("estrelas.voceNovo")}</Text>
                            <Text style={styles.dica}>{t("estrelas.novoDica", { n: 3 })}</Text>
                        </>
                    ) : (
                        <>
                            <Text style={styles.titulo}>{t("estrelas.voceE", { nota: notaTexto(e.nota, language) })}</Text>
                            <LinhaEstrelas nota={e.nota} size={18} />
                            <Text style={styles.dica}>{t("estrelas.avaliacoesViajante", { n: e.total })}</Text>
                        </>
                    )}
                </View>
            </View>
            {!e.novo && e.alerta ? (
                <View style={styles.alerta} accessibilityRole="alert">
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Ionicons name="alert-circle" size={20} color={VERMELHO} />
                        <Text style={styles.alertaTitulo}>{t("estrelas.alertaTitulo")}</Text>
                    </View>
                    <Text style={styles.alertaTexto}>{aviso || t("estrelas.alertaTexto")}</Text>
                    {(aviso ? [] : (["horario", "qr", "cancelar", "gentileza"] as const)).map((k) => (
                        <View key={k} style={styles.dicaLinha}>
                            <Ionicons name="checkmark-circle-outline" size={16} color={VERMELHO} />
                            <Text style={styles.alertaTexto}>{t(`estrelas.dicas.${k}`)}</Text>
                        </View>
                    ))}
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    selo: { position: "absolute", left: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,255,255,0.95)", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
    seloTexto: { fontSize: 13, fontWeight: "800", color: c.text.primary },
    notaLinha: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 6 },
    notaNum: { fontSize: 15, fontWeight: "800", color: c.text.primary },
    notaTotal: { fontSize: 14, color: c.text.secondary },
    cartao: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 16, backgroundColor: c.sunSoft, borderWidth: 1.5, borderColor: c.sun },
    circulo: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#FBE3B8", alignItems: "center", justifyContent: "center" },
    circuloNum: { fontFamily: theme.font.title, fontSize: 22, color: MARROM },
    titulo: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    dica: { fontSize: 13, color: c.text.secondary },
    alerta: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: "#FBE9E7", borderWidth: 1, borderColor: "#F2C4BB" },
    alertaTitulo: { fontWeight: "800", fontSize: 15, color: VERMELHO },
    alertaTexto: { flex: 1, fontSize: 13.5, lineHeight: 19, color: "#5C2219" },
    dicaLinha: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
});
