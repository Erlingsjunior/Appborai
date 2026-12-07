/**
 * 🃏 Opções do concierge: até 3 cartões por etapa ("Onde ficar", "Jantar romântico").
 * Cartão baixo, para caber com o teclado e com até 5 etapas: foto pequena, nome; cidade, nota e preço
 * numa linha; o motivo numa linha. Ao tocar, abre com o motivo inteiro e "Como é lá dentro".
 * "Escolher" manda a escolha para o concierge; com todas as etapas escolhidas, ele devolve o plano.
 */
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Photo } from "@/components/UI";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { catalogo } from "@/services/catalogo";
import { agruparOpcoes } from "@/services/concierge/opcoes";
import type { ConciergeOption } from "@/services/concierge";

const c = theme.colors;
const CARD = 286;

function Cartao({ o, escolhido, outroEscolhido, onEscolher }: { o: ConciergeOption; escolhido: boolean; outroEscolhido: boolean; onEscolher: () => void }) {
    const { t, language } = useI18n();
    const [aberto, setAberto] = useState(false);
    const place = catalogo.place(o.placeId);
    const nota = o.rating ? o.rating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null;
    const preco = o.priceFrom ?? place?.priceFrom;
    const porNoite = (place?.category ?? o.category) === "hospedagem";
    const precoTexto = preco ? `R$ ${preco.toLocaleString(language)}${t(porNoite ? "concierge.opcoes.porNoite" : "concierge.opcoes.porPessoa")}` : null;
    return (
        <View style={[styles.card, escolhido && styles.cardOn, outroEscolhido && { opacity: 0.72 }]}>
            <Pressable
                onPress={() => setAberto((v) => !v)}
                style={({ pressed }) => [styles.topo, pressed && { backgroundColor: c.background }]}
                accessibilityRole="button"
                accessibilityState={{ expanded: aberto }}
                accessibilityLabel={[o.name, o.city, nota ? `${nota} ★` : null, precoTexto, o.reason].filter(Boolean).join(", ")}
            >
                <Photo
                    colors={place?.colors ?? [c.primarySoft, c.primary, c.primaryDark]}
                    foto={catalogo.photo(place?.photoKey)}
                    icon={place ? CATEGORY_ICON[place.category] : undefined}
                    height={64}
                    radius={12}
                    style={styles.thumb}
                />
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.nome} numberOfLines={1}>
                        {o.name}
                    </Text>
                    {/* nota e preço primeiro: se faltar espaço, quem encurta é a cidade */}
                    <Text style={styles.linha} numberOfLines={1}>
                        {nota ? (
                            <Text style={styles.nota}>
                                <Text style={{ color: "#B7791F" }}>★</Text> {nota}
                                {"  "}
                            </Text>
                        ) : null}
                        {precoTexto ? <Text style={styles.preco}>{precoTexto}{"  "}</Text> : null}
                        {o.city}
                    </Text>
                    {o.reason ? (
                        <Text style={styles.motivo} numberOfLines={aberto ? undefined : 1}>
                            {o.reason}
                        </Text>
                    ) : null}
                </View>
            </Pressable>

            {aberto && o.inside ? (
                <View style={styles.dentroBox}>
                    <Text style={styles.rotulo}>{t("concierge.opcoes.comoEDentro")}</Text>
                    <Text style={styles.dentro}>{o.inside}</Text>
                </View>
            ) : null}

            <View style={styles.pe}>
                <Pressable onPress={() => setAberto((v) => !v)} hitSlop={8} accessibilityRole="button" style={styles.verMais}>
                    <Text style={styles.verMaisText}>{t(aberto ? "concierge.opcoes.verMenos" : "concierge.opcoes.verMais")}</Text>
                    <Ionicons name={aberto ? "chevron-up" : "chevron-down"} size={14} color={c.primaryDark} />
                </Pressable>
                <Pressable
                    onPress={escolhido ? undefined : onEscolher}
                    style={({ pressed }) => [styles.escolher, escolhido && styles.escolhido, pressed && !escolhido && { backgroundColor: c.primaryDark }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: escolhido }}
                    accessibilityLabel={`${escolhido ? t("concierge.opcoes.escolhido") : t("concierge.opcoes.escolher")}: ${o.name}`}
                >
                    <Ionicons name={escolhido ? "checkmark-circle" : "hand-left-outline"} size={15} color={escolhido ? c.primaryDark : "#fff"} />
                    <Text style={[styles.escolherText, escolhido && { color: c.primaryDark }]}>{escolhido ? t("concierge.opcoes.escolhido") : t("concierge.opcoes.escolher")}</Text>
                </Pressable>
            </View>
        </View>
    );
}

export function OpcoesConcierge({ options, escolhas, onEscolher }: { options: ConciergeOption[]; escolhas: Record<string, string>; onEscolher: (o: ConciergeOption) => void }) {
    return (
        <View style={{ gap: 12, alignSelf: "stretch" }}>
            {agruparOpcoes(options).map((g) => (
                <View key={g.group} style={{ gap: 6 }}>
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
    etapa: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    row: { gap: 10, paddingHorizontal: 16, alignItems: "flex-start" },
    card: { width: CARD, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    cardOn: { borderColor: c.primary, borderWidth: 2 },
    topo: { flexDirection: "row", gap: 10, padding: 10, alignItems: "center" },
    thumb: { width: 64, height: 64 },
    nome: { fontFamily: theme.font.title, fontSize: 15, lineHeight: 20, color: c.text.primary },
    linha: { fontSize: 12.5, color: c.text.secondary },
    preco: { fontWeight: "700", color: c.primaryDark },
    nota: { fontWeight: "700", color: c.text.primary },
    motivo: { fontSize: 12.5, lineHeight: 17, color: "#7A4F0E", fontWeight: "600" },
    dentroBox: { paddingHorizontal: 12, paddingBottom: 8, gap: 2 },
    rotulo: { fontSize: 12, fontWeight: "700", color: c.text.secondary, letterSpacing: 0.3 },
    dentro: { fontSize: 13.5, lineHeight: 19, color: c.text.primary },
    pe: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 10, paddingBottom: 10 },
    verMais: { flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 4 },
    verMaisText: { fontSize: 12.5, fontWeight: "600", color: c.primaryDark },
    escolher: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.primary, borderRadius: 999, paddingHorizontal: 14, height: 34 },
    escolhido: { backgroundColor: c.primarySoft },
    escolherText: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
