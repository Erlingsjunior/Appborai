/**
 * 🏙️ C2 · Escolher a cidade: busca com sugestões enquanto digita.
 * Grupos: Com parceiros no Boraí (ponto verde) · Usadas por você · Grandes destinos · Países.
 * Escolher um país vale também: a busca fica naquele país (e Litoral, Serra, Interior dentro dele).
 * Cidade fora da lista também vale ("Usar “Curitiba”"): o concierge responde sem inventar.
 */
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { catalogo } from "@/services/catalogo";
import { CIDADES_GRANDES, PAISES, cidadeConhecida, destinoDe, mesmaCidade, nomeDaCidade, normCidade, paisConhecido, sugerirCidades, type Destino } from "@/services/cidades";
import { usePrefsStore } from "@/stores/prefsStore";

const c = theme.colors;

/** Cidades grandes (região "cidade") que já têm parceiros no catálogo. */
export function cidadesComParceiros(): string[] {
    return [...new Set(catalogo.places().filter((p) => p.region === "cidade").map((p) => p.city))];
}

/** paraCasa: "Onde você mora?" — só devolve a cidade em onEscolher (não muda a base da régua). */
export function EscolherCidade({ aberta, onFechar, onEscolher, paraCasa }: { aberta: boolean; onFechar: () => void; onEscolher?: (d: Destino) => void; paraCasa?: boolean }) {
    const { t, language } = useI18n();
    const lang = language === "en" ? "en" : language === "es" ? "es" : "pt";
    const setCidade = usePrefsStore((s) => s.setCidade);
    const usadas = usePrefsStore((s) => s.cidadesUsadas);
    const [q, setQ] = useState("");
    const comParceiros = cidadesComParceiros();
    const temParceiro = (nome: string) => comParceiros.some((x) => mesmaCidade(x, nome));

    const escolher = (nome: string) => {
        const d = destinoDe(nome);
        if (!d) return;
        if (!paraCasa) setCidade(d);
        onEscolher?.(d);
        setQ("");
        onFechar();
    };

    const grupos = useMemo(() => {
        if (q.trim()) return [{ titulo: "", itens: sugerirCidades(q, lang, [...comParceiros, ...usadas]) }];
        return [
            { titulo: t("cidade.escolher.comParceiros"), itens: comParceiros.map((x) => nomeDaCidade(x, lang)) },
            { titulo: t("cidade.escolher.usadas"), itens: usadas.map((x) => nomeDaCidade(x, lang)) },
            { titulo: t("cidade.escolher.grandes"), itens: CIDADES_GRANDES.map((x) => x.nome[lang]) },
            { titulo: t("cidade.escolher.paises"), itens: PAISES.map((x) => x.nome[lang]) },
        ].filter((g) => g.itens.length);
    }, [q, lang, comParceiros.join("|"), usadas.join("|"), t]);
    const exata = grupos.some((g) => g.itens.some((x) => normCidade(x) === normCidade(q)));

    return (
        <Modal visible={aberta} transparent animationType="slide" onRequestClose={onFechar}>
            <View style={styles.root}>
                <Pressable style={styles.fundo} onPress={onFechar} accessibilityLabel={t("cidade.escolher.fechar")} />
                <View style={styles.folha}>
                    <View style={styles.topo}>
                        <Text style={styles.titulo}>{t(paraCasa ? "perto.casaTitulo" : "cidade.escolher.titulo")}</Text>
                        <Pressable onPress={onFechar} style={styles.fechar} accessibilityRole="button" accessibilityLabel={t("cidade.escolher.fechar")} hitSlop={8}>
                            <Ionicons name="close" size={22} color={c.text.primary} />
                        </Pressable>
                    </View>
                    <View style={styles.busca}>
                        <Ionicons name="search" size={18} color={c.text.secondary} />
                        <TextInput value={q} onChangeText={setQ} placeholder={t("cidade.escolher.busca")} placeholderTextColor={c.text.secondary} style={styles.input} autoFocus={false} returnKeyType="done" onSubmitEditing={() => q.trim() && escolher(grupos[0]?.itens[0] ?? q)} accessibilityLabel={t("cidade.escolher.busca")} />
                    </View>
                    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
                        {q.trim() && !exata ? (
                            <Pressable onPress={() => escolher(q)} style={styles.item} accessibilityRole="button">
                                <Ionicons name="add-circle-outline" size={20} color={c.primary} />
                                <Text style={[styles.itemTexto, { color: c.primaryDark }]}>{t("cidade.escolher.usar", { cidade: q.trim() })}</Text>
                            </Pressable>
                        ) : null}
                        {grupos.map((g) => (
                            <View key={g.titulo || "busca"}>
                                {g.titulo ? <Text style={styles.grupo}>{g.titulo}</Text> : null}
                                {g.itens.map((nome) => (
                                    <Pressable key={nome} onPress={() => escolher(nome)} style={({ pressed }) => [styles.item, pressed && { backgroundColor: c.primarySoft }]} accessibilityRole="button" accessibilityLabel={temParceiro(nome) ? `${nome}, ${t("cidade.escolher.temParceiros")}` : nome}>
                                        <Ionicons name={!cidadeConhecida(nome) && paisConhecido(nome) ? "flag-outline" : "business-outline"} size={19} color={c.primaryDark} />
                                        <Text style={styles.itemTexto}>{nome}</Text>
                                        {temParceiro(nome) ? <View style={styles.ponto} /> : null}
                                    </Pressable>
                                ))}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, justifyContent: "flex-end" },
    fundo: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
    folha: { maxHeight: "82%", backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 14 },
    topo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
    titulo: { fontFamily: theme.font.title, fontSize: 19, color: c.text.primary },
    fechar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.background },
    busca: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: c.border, borderRadius: 14, paddingHorizontal: 12, height: 48, backgroundColor: c.background, marginBottom: 6 },
    input: { flex: 1, fontSize: 15, color: c.text.primary, height: 46 },
    grupo: { fontSize: 12.5, fontWeight: "700", color: c.text.secondary, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 14, marginBottom: 4 },
    item: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 6, borderRadius: 10 },
    itemTexto: { flex: 1, fontSize: 16, color: c.text.primary, fontWeight: "600" },
    ponto: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.success },
});
