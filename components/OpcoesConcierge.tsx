/**
 * 🃏 Opções do concierge: até 3 cartões por etapa ("Onde ficar", "Jantar romântico").
 * Cada cartão: foto, nome, cidade, nota, "a partir de R$", por que combina e como é lá dentro.
 * "Escolher" manda a escolha para o concierge; com todas as etapas escolhidas, ele devolve o plano.
 */
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Button, Photo } from "@/components/UI";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { catalogo } from "@/services/catalogo";
import { agruparOpcoes } from "@/services/concierge/opcoes";
import type { ConciergeOption } from "@/services/concierge";

const c = theme.colors;
const CARD = 272;

function Cartao({ o, escolhido, outroEscolhido, onEscolher }: { o: ConciergeOption; escolhido: boolean; outroEscolhido: boolean; onEscolher: () => void }) {
    const { t, language } = useI18n();
    const place = catalogo.place(o.placeId);
    const nota = o.rating ? o.rating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null;
    const preco = o.priceFrom ?? place?.priceFrom;
    const porNoite = (place?.category ?? o.category) === "hospedagem";
    return (
        <View style={[styles.card, escolhido && styles.cardOn, outroEscolhido && { opacity: 0.72 }]}>
            <Photo
                colors={place?.colors ?? [c.primarySoft, c.primary, c.primaryDark]}
                foto={catalogo.photo(place?.photoKey)}
                icon={place ? CATEGORY_ICON[place.category] : undefined}
                height={150}
                radius={0}
            >
                {nota ? (
                    <View style={styles.nota}>
                        <Ionicons name="star" size={12} color={c.sun} />
                        <Text style={styles.notaText}>{nota}</Text>
                    </View>
                ) : null}
            </Photo>
            <View style={styles.body}>
                <Text style={styles.nome} numberOfLines={2}>
                    {o.name}
                </Text>
                <Text style={styles.cidade}>
                    {[o.city, o.visits ? t("concierge.opcoes.visitas", { n: o.visits }) : null].filter(Boolean).join(" · ")}
                </Text>
                {preco ? (
                    <Text style={styles.preco}>
                        {t("concierge.opcoes.aPartirDe", { v: preco.toLocaleString(language) })}
                        <Text style={styles.precoPor}>{t(porNoite ? "concierge.opcoes.porNoite" : "concierge.opcoes.porPessoa")}</Text>
                    </Text>
                ) : null}

                {o.reason ? (
                    <View style={styles.porque} accessibilityLabel={`${t("concierge.opcoes.porQue")}: ${o.reason}`}>
                        <Ionicons name="bulb-outline" size={15} color="#7A4F0E" style={{ marginTop: 2 }} />
                        <Text style={styles.porqueText}>{o.reason}</Text>
                    </View>
                ) : null}

                {o.inside ? (
                    <View style={{ gap: 2 }}>
                        <Text style={styles.rotulo}>{t("concierge.opcoes.comoEDentro")}</Text>
                        <Text style={styles.dentro}>{o.inside}</Text>
                    </View>
                ) : null}

                <View style={{ flex: 1 }} />
                <Button
                    label={escolhido ? t("concierge.opcoes.escolhido") : t("concierge.opcoes.escolher")}
                    icon={escolhido ? "checkmark-circle" : "hand-left-outline"}
                    variant={escolhido ? "suave" : "cheio"}
                    compact
                    onPress={escolhido ? () => {} : onEscolher}
                />
            </View>
        </View>
    );
}

export function OpcoesConcierge({ options, escolhas, onEscolher }: { options: ConciergeOption[]; escolhas: Record<string, string>; onEscolher: (o: ConciergeOption) => void }) {
    return (
        <View style={{ gap: 16, alignSelf: "stretch" }}>
            {agruparOpcoes(options).map((g) => (
                <View key={g.group} style={{ gap: 8 }}>
                    <View style={styles.etapaHead}>
                        <Text style={styles.etapa}>{g.group}</Text>
                        {escolhas[g.group] ? <Ionicons name="checkmark-circle" size={18} color={c.success} /> : null}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={{ marginHorizontal: -16 }}>
                        {g.items.map((o) => (
                            <Cartao
                                key={o.placeId}
                                o={o}
                                escolhido={escolhas[g.group] === o.placeId}
                                outroEscolhido={!!escolhas[g.group] && escolhas[g.group] !== o.placeId}
                                onEscolher={() => onEscolher(o)}
                            />
                        ))}
                    </ScrollView>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    etapaHead: { flexDirection: "row", alignItems: "center", gap: 6 },
    etapa: { fontFamily: theme.font.title, fontSize: 16, color: c.text.primary },
    row: { gap: 12, paddingHorizontal: 16 },
    card: { width: CARD, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    cardOn: { borderColor: c.primary, borderWidth: 2 },
    nota: {
        position: "absolute",
        top: 10,
        left: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "rgba(255,255,255,0.94)",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    notaText: { fontSize: 13, fontWeight: "700", color: c.text.primary },
    body: { padding: 12, gap: 8, flex: 1 },
    nome: { fontFamily: theme.font.title, fontSize: 16, lineHeight: 21, color: c.text.primary },
    cidade: { fontSize: 13, color: c.text.secondary, marginTop: -4 },
    preco: { fontSize: 15, fontWeight: "700", color: c.primaryDark },
    precoPor: { fontSize: 13, fontWeight: "500", color: c.text.secondary },
    porque: { flexDirection: "row", gap: 6, backgroundColor: c.sunSoft, borderRadius: 12, padding: 10 },
    porqueText: { flex: 1, fontSize: 14, lineHeight: 20, color: "#7A4F0E", fontWeight: "600" },
    rotulo: { fontSize: 12, fontWeight: "700", color: c.text.secondary, letterSpacing: 0.3 },
    dentro: { fontSize: 14, lineHeight: 20, color: c.text.primary },
});
