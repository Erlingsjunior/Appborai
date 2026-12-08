/**
 * 📏 Régua do chat, logo abaixo de "Seu concierge":
 *   Região:  [Todas] [Cidade] [Litoral] [Serra] [Interior]
 *   Base:    📍 [São Paulo ▾] [✕]  (cidade ou país; sem base: "Em qualquer lugar", ou "Qualquer cidade grande" com Cidade)
 *   Litoral, Serra e Interior valem perto da base; Cidade é a própria cidade (sem base, qualquer cidade grande).
 *   Gasto por item:  ━━━━━●──────  até R$ 1.500   (contínua, de R$ 200 a R$ 50 mil)
 * Tudo o que o concierge oferece fica dentro dela (o pedido leva region e budgetMax).
 * Com o teclado aberto, vira uma linha só ("Litoral · até R$ 200"), que abre ao tocar.
 */
import React, { useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Sino } from "@/components/Brand/Sino";
import { useI18n } from "@/hooks/useI18n";
import { usePrefsStore } from "@/stores/prefsStore";
import { REGIOES_REGUA, fracaoDoGasto, gastoDaFracao, type RegiaoRegua } from "@/services/concierge/foco";
import { nomeDaCidade } from "@/services/cidades";
import { EscolherCidade } from "@/components/EscolherCidade";
import { ChipPerto, useRotuloPerto } from "@/components/ChipPerto";
import { pertoAtivo, usePertoStore } from "@/stores/pertoStore";

const c = theme.colors;
const BOLA = 28;

function rotuloGasto(v: number, t: (k: string, p?: Record<string, string | number>) => string, language: string) {
    return t("regua.ate", { v: v.toLocaleString(language) });
}

/** Controle deslizante contínuo (sem paradas): arrastar ou tocar em qualquer ponto do trilho. */
function GastoDeslizante({ valor, onMudar, rotulo }: { valor: number; onMudar: (v: number) => void; rotulo: string }) {
    const [largura, setLargura] = useState(0);
    const larguraRef = useRef(0);
    const fracao = fracaoDoGasto(valor);
    const fracaoRef = useRef(fracao);
    fracaoRef.current = fracao;
    const onMudarRef = useRef(onMudar);
    onMudarRef.current = onMudar;
    const inicio = useRef(0);
    const deX = (x: number) => {
        const w = larguraRef.current - BOLA;
        return w > 0 ? (x - BOLA / 2) / w : fracaoRef.current;
    };
    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (e) => {
                // tocar no trilho já leva a bola até ali; arrastar segue o dedo a partir dela
                inicio.current = Math.min(1, Math.max(0, deX(e.nativeEvent.locationX)));
                onMudarRef.current(gastoDaFracao(inicio.current));
            },
            onPanResponderMove: (_e, g) => {
                const w = larguraRef.current - BOLA;
                if (w > 0) onMudarRef.current(gastoDaFracao(inicio.current + g.dx / w));
            },
        }),
    ).current;
    const pos = largura ? fracao * (largura - BOLA) : 0;
    const passo = (d: number) => onMudar(gastoDaFracao(fracao + d));
    return (
        <View
            style={styles.trilhoArea}
            onLayout={(e: LayoutChangeEvent) => {
                larguraRef.current = e.nativeEvent.layout.width;
                setLargura(e.nativeEvent.layout.width);
            }}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={rotulo}
            accessibilityValue={{ text: rotulo }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) => passo(e.nativeEvent.actionName === "increment" ? 0.05 : -0.05)}
            {...pan.panHandlers}
        >
            <View pointerEvents="none" style={styles.trilho} />
            <View pointerEvents="none" style={[styles.trilhoCheio, { width: pos }]} />
            {/* a bolinha que se arrasta é o sino do concierge */}
            <View pointerEvents="none" style={[styles.bola, { left: pos }]}>
                {/* o desenho do sino fica 1/24 abaixo do meio do quadro: sobe um tiquinho para ficar centrado */}
                <View style={{ marginTop: -18 / 12 }}>
                    <Sino size={18} color="#fff" strokeWidth={2} />
                </View>
            </View>
        </View>
    );
}

export function ReguaConcierge({ compacta }: { compacta?: boolean }) {
    const { t, language } = useI18n();
    const regiao = usePrefsStore((s) => s.regiao);
    const gastoMax = usePrefsStore((s) => s.gastoMax);
    const setRegiao = usePrefsStore((s) => s.setRegiao);
    const setGastoMax = usePrefsStore((s) => s.setGastoMax);
    const cidade = usePrefsStore((s) => s.cidade);
    const limparCidade = usePrefsStore((s) => s.limparCidade);
    const perto = usePertoStore(pertoAtivo);
    const rotuloPerto = useRotuloPerto();
    const [aberta, setAberta] = useState(false);
    const [escolhendo, setEscolhendo] = useState(false);
    const lang = language === "en" ? "en" : language === "es" ? "es" : "pt";
    const nomeRegiao = (r: RegiaoRegua) => (r === "cidade" ? t("regua.cidade") : r ? t(`regioes.${r}`) : t("regua.todas"));
    /** No resumo: a base (cidade ou país) e a região ("São Paulo · Litoral"). */
    const resumoRegiao = (r: RegiaoRegua) => (cidade ? `${nomeDaCidade(cidade, lang)} · ${nomeRegiao(r)}` : perto ? `${rotuloPerto} · ${nomeRegiao(r)}` : nomeRegiao(r));
    /** Sem base escolhida: Cidade = qualquer cidade grande; o resto = qualquer lugar. */
    const semBase = regiao === "cidade" ? t("regua.qualquerCidade") : t("regua.qualquerLugar");
    // A base da busca (cidade ou país) fica em cima; as regiões valem perto dela.
    const tocar = (r: RegiaoRegua) => setRegiao(r);
    const escolha = <EscolherCidade aberta={escolhendo} onFechar={() => setEscolhendo(false)} />;
    const gasto = rotuloGasto(gastoMax, t, language);

    if (compacta && !aberta) {
        return (
            <Pressable onPress={() => setAberta(true)} style={styles.resumo} accessibilityRole="button" accessibilityLabel={t("regua.ajustar")}>
                <Ionicons name="options-outline" size={15} color={c.primaryDark} />
                <Text style={styles.resumoText} numberOfLines={1}>
                    {resumoRegiao(regiao)} · {gasto}
                </Text>
                <Ionicons name="chevron-down" size={14} color={c.primaryDark} />
                {escolha}
            </Pressable>
        );
    }

    return (
        <View style={styles.regua}>
            <View style={styles.linha}>
                <Ionicons name="navigate-outline" size={15} color={c.primaryDark} accessibilityLabel={t("regua.escolherCidade")} />
                <ChipPerto compacto />
                <Pressable onPress={() => setEscolhendo(true)} style={[styles.cidadeEscolha, !!cidade && styles.segOn]} accessibilityRole="button" accessibilityLabel={`${t("regua.escolherCidade")}: ${cidade ? nomeDaCidade(cidade, lang) : semBase}`}>
                    <Text style={[styles.segText, !!cidade && styles.segTextOn, { flexShrink: 1 }]} numberOfLines={1}>
                        {cidade ? nomeDaCidade(cidade, lang) : perto ? t("perto.outraCidade") : semBase}
                    </Text>
                    <Ionicons name="caret-down" size={10} color={cidade ? "#fff" : c.primaryDark} />
                </Pressable>
                {cidade ? (
                    <Pressable onPress={limparCidade} style={styles.limpar} accessibilityRole="button" accessibilityLabel={t("regua.qualquerLugar")} hitSlop={8}>
                        <Ionicons name="close" size={14} color={c.primaryDark} />
                    </Pressable>
                ) : null}
            </View>
            <View style={styles.linha}>
                <Ionicons name="location-outline" size={15} color={c.primaryDark} accessibilityLabel={t("regua.regiao")} />
                {REGIOES_REGUA.map((r) => {
                    const on = regiao === r;
                    return (
                        <Pressable
                            key={r || "todas"}
                            onPress={() => tocar(r)}
                            style={[styles.seg, r === "cidade" && { flex: 1.2 }, on && styles.segOn]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on }}
                            accessibilityLabel={`${t("regua.regiao")}: ${nomeRegiao(r)}`}
                        >
                            {r === "cidade" ? <Ionicons name="business" size={13} color={on ? "#fff" : c.primaryDark} /> : null}
                            <Text style={[styles.segText, on && styles.segTextOn, r === "cidade" && { flexShrink: 1 }]} numberOfLines={1}>
                                {nomeRegiao(r)}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
            <View style={styles.linha}>
                <Ionicons name="wallet-outline" size={15} color={c.primaryDark} />
                <Text style={styles.gastoRotulo}>{t("regua.gasto")}</Text>
                <GastoDeslizante valor={gastoMax} onMudar={setGastoMax} rotulo={`${t("regua.gasto")}: ${gasto}`} />
                <Text style={styles.gastoValor} numberOfLines={1}>
                    {gasto}
                </Text>
            </View>
            {escolha}
        </View>
    );
}

const styles = StyleSheet.create({
    regua: { paddingHorizontal: 12, paddingVertical: 8, gap: 6, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
    linha: { flexDirection: "row", alignItems: "center", gap: 6 },
    seg: { flex: 1, height: 30, borderRadius: 15, flexDirection: "row", gap: 3, alignItems: "center", justifyContent: "center", backgroundColor: c.background, borderWidth: 1, borderColor: c.border, paddingHorizontal: 4 },
    segOn: { backgroundColor: c.primary, borderColor: c.primary },
    // Sem "flex" do seg: no Android, flex 1 com base auto deixava o botão vazio (só a bolinha).
    cidadeEscolha: { height: 30, borderRadius: 15, flexDirection: "row", alignItems: "center", alignSelf: "flex-start", flexShrink: 1, backgroundColor: c.background, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, gap: 6, maxWidth: 260 },
    limpar: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: c.background, borderWidth: 1, borderColor: c.border },
    segText: { fontSize: 12.5, fontWeight: "600", color: c.text.primary },
    segTextOn: { color: "#fff" },
    gastoRotulo: { fontSize: 12.5, fontWeight: "600", color: c.text.primary },
    gastoValor: { fontSize: 12.5, fontWeight: "700", color: c.primaryDark, minWidth: 82, textAlign: "right" },
    trilhoArea: { flex: 1, height: 36, justifyContent: "center" },
    trilho: { position: "absolute", left: BOLA / 2, right: BOLA / 2, height: 4, borderRadius: 2, backgroundColor: "#C9D3D8" },
    trilhoCheio: { position: "absolute", left: BOLA / 2, height: 4, borderRadius: 2, backgroundColor: c.primary },
    bola: {
        position: "absolute",
        width: BOLA,
        height: BOLA,
        borderRadius: BOLA / 2,
        backgroundColor: c.primary,
        borderWidth: 2,
        borderColor: "#fff",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.25,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    resumo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 7,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
    },
    resumoText: { flex: 1, fontSize: 12.5, fontWeight: "600", color: c.primaryDark },
});
