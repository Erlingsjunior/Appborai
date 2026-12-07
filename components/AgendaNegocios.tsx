/**
 * 💼 C3 · "Sua agenda": a cara própria do foco Negócios.
 * Campos rápidos (cidade, onde é o compromisso, dia e hora) e o que organizar. Tudo opcional;
 * "Prefiro escrever" volta ao chat normal. O pedido leva o foco, a cidade e o compromisso,
 * para o concierge procurar perto e caber no horário.
 */
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { diaDe } from "@/services/descontos";
import { nomeDaCidade } from "@/services/cidades";
import { usePrefsStore } from "@/stores/prefsStore";
import { useConciergeStore } from "@/stores/conciergeStore";
import { EscolherCidade } from "@/components/EscolherCidade";

const c = theme.colors;
const ITENS = ["hotel", "refeicao", "transporte", "trabalho", "noite"] as const;
type Item = (typeof ITENS)[number];
const HORAS = ["08:00", "09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "18:00", "19:00"];

export function AgendaNegocios({ onEscrever }: { onEscrever: () => void }) {
    const { t, language } = useI18n();
    const lang = language === "en" ? "en" : language === "es" ? "es" : "pt";
    const cidade = usePrefsStore((s) => s.cidade);
    const send = useConciergeStore((s) => s.send);
    const [escolhendo, setEscolhendo] = useState(false);
    const [local, setLocal] = useState("");
    const dias = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i + 1);
        return { dia: diaDe(d), rotulo: d.toLocaleDateString(language, { weekday: "short", day: "2-digit", month: "2-digit" }) };
    });
    const [dia, setDia] = useState(dias[0].dia);
    const [hora, setHora] = useState("10:00");
    const [itens, setItens] = useState<Item[]>(["hotel", "refeicao", "transporte", "noite"]);
    const alternar = (k: Item) => setItens((xs) => (xs.includes(k) ? xs.filter((x) => x !== k) : [...xs, k]));

    const montar = () => {
        if (!cidade) return setEscolhendo(true);
        const rotuloDia = dias.find((d) => d.dia === dia)?.rotulo ?? dia;
        const lista = ITENS.filter((k) => itens.includes(k)).map((k) => t(`negocios.agenda.itens.${k}`).toLowerCase());
        const juntos = lista.length > 1 ? `${lista.slice(0, -1).join(", ")}${t("negocios.agenda.e")}${lista[lista.length - 1]}` : (lista[0] ?? t("negocios.agenda.itens.hotel").toLowerCase());
        const texto = t("negocios.agenda.pedido", {
            cidade: nomeDaCidade(cidade, lang),
            local: local.trim() ? t("negocios.agenda.pedidoLocal", { local: local.trim() }) : "",
            dia: rotuloDia,
            hora,
            itens: juntos,
        });
        send(texto, { negocios: { compromisso: { ...(local.trim() ? { local: local.trim() } : {}), dia, hora }, noiteLivre: itens.includes("noite") } });
    };

    return (
        <View style={styles.card}>
            <Text style={styles.titulo}>{t("negocios.agenda.titulo")}</Text>
            <Pressable onPress={() => setEscolhendo(true)} style={styles.campo} accessibilityRole="button" accessibilityLabel={cidade ? `${nomeDaCidade(cidade, lang)}, ${t("negocios.agenda.trocar")}` : t("negocios.agenda.escolhaCidade")}>
                <Ionicons name="business-outline" size={18} color={c.primaryDark} />
                <Text style={[styles.campoTexto, !cidade && { color: c.text.secondary, fontWeight: "500" }]}>{cidade ? nomeDaCidade(cidade, lang) : t("negocios.agenda.escolhaCidade")}</Text>
                <Text style={styles.trocar}>{t("negocios.agenda.trocar")}</Text>
            </Pressable>
            <View style={styles.campo}>
                <Ionicons name="location-outline" size={18} color={c.primaryDark} />
                <TextInput value={local} onChangeText={setLocal} placeholder={t("negocios.agenda.ondeE")} placeholderTextColor={c.text.secondary} style={styles.input} accessibilityLabel={t("negocios.agenda.ondeE")} />
            </View>
            <Text style={styles.rotulo}>{t("negocios.agenda.dia")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.linha}>
                {dias.map((d) => (
                    <Pressable key={d.dia} onPress={() => setDia(d.dia)} style={[styles.chip, dia === d.dia && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: dia === d.dia }}>
                        <Text style={[styles.chipTexto, dia === d.dia && styles.chipTextoOn]}>{d.rotulo}</Text>
                    </Pressable>
                ))}
            </ScrollView>
            <Text style={styles.rotulo}>{t("negocios.agenda.hora")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.linha}>
                {HORAS.map((h) => (
                    <Pressable key={h} onPress={() => setHora(h)} style={[styles.chip, hora === h && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: hora === h }}>
                        <Text style={[styles.chipTexto, hora === h && styles.chipTextoOn]}>{h}</Text>
                    </Pressable>
                ))}
            </ScrollView>
            <Text style={styles.rotulo}>{t("negocios.agenda.organizo")}</Text>
            <View style={styles.itens}>
                {ITENS.map((k) => {
                    const on = itens.includes(k);
                    return (
                        <Pressable key={k} onPress={() => alternar(k)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                            <Text style={[styles.chipTexto, on && styles.chipTextoOn]}>{t(`negocios.agenda.itens.${k}`)}</Text>
                        </Pressable>
                    );
                })}
            </View>
            <Pressable onPress={montar} style={({ pressed }) => [styles.montar, pressed && { backgroundColor: c.primaryDark }]} accessibilityRole="button">
                <Text style={styles.montarTexto}>{t("negocios.agenda.montar")}</Text>
            </Pressable>
            <Pressable onPress={onEscrever} style={styles.escrever} accessibilityRole="button" hitSlop={6}>
                <Text style={styles.escreverTexto}>{t("negocios.agenda.prefiro")}</Text>
            </Pressable>
            <EscolherCidade aberta={escolhendo} onFechar={() => setEscolhendo(false)} />
        </View>
    );
}

const styles = StyleSheet.create({
    card: { width: "100%", backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 14, gap: 8 },
    titulo: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    campo: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 12, minHeight: 48 },
    campoTexto: { flex: 1, fontSize: 15, fontWeight: "700", color: c.text.primary },
    trocar: { fontSize: 13.5, color: c.text.secondary, fontWeight: "600" },
    input: { flex: 1, fontSize: 14.5, color: c.text.primary, minHeight: 46 },
    rotulo: { fontSize: 12.5, fontWeight: "700", color: c.text.secondary, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 4 },
    linha: { gap: 6, paddingVertical: 2 },
    itens: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { minHeight: 38, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
    chipOn: { backgroundColor: c.primary, borderColor: c.primary },
    chipTexto: { fontSize: 13.5, fontWeight: "600", color: c.text.primary },
    chipTextoOn: { color: "#fff" },
    montar: { backgroundColor: c.primary, borderRadius: 14, minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 6 },
    montarTexto: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
    escrever: { alignSelf: "center", paddingVertical: 6 },
    escreverTexto: { color: c.primaryDark, fontWeight: "700", fontSize: 14, textDecorationLine: "underline" },
});
