/**
 * 👋 Apresentação — 6 telas de deslizar para quem acabou de baixar o Boraí.
 * Mostra o fluxo inteiro com um caso só (uma família indo para Ubatuba): pedir numa frase,
 * 3 opções por etapa, confirmação na hora, QR na chegada, avaliação de quem foi e o resto da viagem
 * de quem está num Airbnb. Cada tela tem a faixa "E do outro lado…" com o que o negócio vê.
 * Aparece uma vez só (prefs.viuApresentacao) e pode ser aberta de novo pelo Perfil (?de=perfil).
 * Nomes de lugares inventados; nenhuma foto de pessoa.
 */
import React, { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { theme } from "@/constants/Theme";
import { Button, RESPOSTA } from "@/components/UI";
import { Wordmark } from "@/components/Brand/Wordmark";
import { Sino } from "@/components/Brand/Sino";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { desenhoDeQr, destinoDaApresentacao, TOTAL_TELAS } from "@/services/apresentacao";

const c = theme.colors;
type Icone = keyof typeof Ionicons.glyphMap;

/* ───────────── peças pequenas dos desenhos ───────────── */

const CORES: [string, string][] = [
    ["#7FB8C9", "#0A6E8C"],
    ["#F6D58A", "#DC8F22"],
    ["#F0B8C8", "#B04A6A"],
    ["#A8DCC0", "#2E8B57"],
    ["#C9BFEA", "#5B4B9A"],
    ["#F3C9A5", "#C0533A"],
];

function Miniatura({ cor, icone, tam = 44 }: { cor: [string, string]; icone: Icone; tam?: number }) {
    return (
        <LinearGradient colors={cor} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: tam, height: tam, borderRadius: tam * 0.27, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={icone} size={tam * 0.46} color="#fff" />
        </LinearGradient>
    );
}

function Cartao({ children, style }: { children: React.ReactNode; style?: object }) {
    return <View style={[styles.cartao, style]}>{children}</View>;
}

function Etiqueta({ texto, icone, cor = c.primary, fundo = c.primarySoft }: { texto: string; icone?: Icone; cor?: string; fundo?: string }) {
    return (
        <View style={[styles.etiqueta, { backgroundColor: fundo }]}>
            {icone ? <Ionicons name={icone} size={12} color={cor} /> : null}
            <Text style={[styles.etiquetaText, { color: cor }]}>{texto}</Text>
        </View>
    );
}

function Estrelas({ n }: { n: number }) {
    return (
        <View style={{ flexDirection: "row", gap: 1 }}>
            {[1, 2, 3, 4, 5].map((i) => (
                <Ionicons key={i} name={i <= n ? "star" : "star-outline"} size={13} color={c.sun} />
            ))}
        </View>
    );
}

function Qr({ texto, tam }: { texto: string; tam: number }) {
    const grade = desenhoDeQr(texto);
    const p = tam / grade.length;
    return (
        <View style={{ width: tam, height: tam }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {grade.map((linha, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                    {linha.map((on, k) => (
                        <View key={k} style={{ width: p, height: p, backgroundColor: on ? c.text.primary : "transparent" }} />
                    ))}
                </View>
            ))}
        </View>
    );
}

/* ───────────── os 6 desenhos ───────────── */

function Desenho({ i }: { i: number }) {
    const { t, tList } = useI18n();
    const m = (k: string) => t(`apresentacao.mock.${k}`);

    if (i === 0)
        return (
            <View style={{ gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                    {(["litoral", "serra", "interior"] as const).map((r, k) => (
                        <View key={r} style={[styles.chip, k === 0 && styles.chipOn]}>
                            {k === 0 ? <Ionicons name="location" size={12} color="#fff" /> : null}
                            <Text style={[styles.chipText, k === 0 && { color: "#fff" }]}>{m(r)}</Text>
                        </View>
                    ))}
                </View>
                <Cartao style={{ paddingVertical: 10 }}>
                    <View style={styles.regua}>
                        <View style={[styles.reguaCheia, { width: "52%" }]} />
                        <View style={[styles.reguaBola, { left: "52%" }]}>
                            <View style={{ marginTop: -14 / 12 }}>
                                <Sino size={14} color="#fff" strokeWidth={2} />
                            </View>
                        </View>
                    </View>
                    <Text style={styles.reguaValor}>{m("ate")}</Text>
                </Cartao>
                <View style={{ flexDirection: "row", gap: 10 }}>
                    {(
                        [
                            ["briefcase-outline", false],
                            ["people", true],
                            ["heart-outline", false],
                            ["sunny-outline", false],
                        ] as [Icone, boolean][]
                    ).map(([ic, on]) => (
                        <View key={ic} style={{ alignItems: "center", gap: 3 }}>
                            <View style={[styles.atalho, on && styles.atalhoOn]}>
                                <Ionicons name={ic} size={20} color={on ? "#fff" : c.primary} />
                            </View>
                            {on ? <Text style={styles.atalhoText}>{m("familia")}</Text> : null}
                        </View>
                    ))}
                </View>
                <View style={styles.balaoEu}>
                    <Text style={styles.balaoEuText}>{m("pedido")}</Text>
                </View>
            </View>
        );

    if (i === 1) {
        const icones: Icone[] = ["bed-outline", "restaurant-outline", "wine-outline", "happy-outline", "leaf-outline", "water-outline"];
        return (
            <Cartao style={{ gap: 7 }}>
                {tList("apresentacao.mock.etapas").map((etapa, k) => (
                    <View key={etapa} style={styles.etapa}>
                        <Text style={styles.etapaNum}>{k + 1}</Text>
                        <Text style={styles.etapaNome} numberOfLines={1}>
                            {etapa}
                        </Text>
                        <View style={{ flexDirection: "row", gap: 3 }}>
                            {[0, 1, 2].map((j) => (
                                <Miniatura key={j} cor={CORES[(k + j) % CORES.length]} icone={icones[k]} tam={24} />
                            ))}
                        </View>
                    </View>
                ))}
                <Etiqueta texto={`6 × ${m("opcoes")}`} icone="sparkles" />
            </Cartao>
        );
    }

    if (i === 2)
        return (
            <View style={{ gap: 10 }}>
                <Cartao style={{ gap: 8 }}>
                    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                        <Miniatura cor={CORES[2]} icone="wine-outline" />
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.nome}>Bistrô Lua Cheia</Text>
                            <Etiqueta texto={m("respondeNaHora")} icone="flash" cor={c.success} fundo="#E6F3EC" />
                        </View>
                    </View>
                    <View style={styles.confirmado}>
                        <Ionicons name="checkmark-circle" size={18} color={c.success} />
                        <Text style={styles.confirmadoText}>{m("confirmado")}</Text>
                    </View>
                </Cartao>
                <View style={styles.balaoConcierge}>
                    <View style={styles.sinoMini}>
                        <View style={{ marginTop: -14 / 12 }}>
                            <Sino size={14} color="#fff" strokeWidth={2} />
                        </View>
                    </View>
                    <View style={{ flex: 1, gap: 8 }}>
                        <Text style={styles.balaoConciergeText}>
                            <Text style={{ fontWeight: "700" }}>Pousada Maré Mansa. </Text>
                            {m("quarto")}
                        </Text>
                        <View style={styles.sim}>
                            <Text style={styles.simText}>{m("sim")}</Text>
                        </View>
                    </View>
                </View>
            </View>
        );

    if (i === 3)
        return (
            <Cartao style={{ alignItems: "center", gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 10, alignItems: "center", alignSelf: "stretch" }}>
                    <Miniatura cor={CORES[0]} icone="bed-outline" />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.nome}>Pousada Maré Mansa</Text>
                        <Text style={styles.miudo}>{m("reserva")}</Text>
                    </View>
                </View>
                <View style={styles.qrMoldura}>
                    <Qr texto="Pousada Maré Mansa" tam={150} />
                </View>
                <Etiqueta texto={m("comprovada")} icone="shield-checkmark" cor="#7A4F0E" fundo={c.sunSoft} />
            </Cartao>
        );

    if (i === 4)
        return (
            <View style={{ gap: 10 }}>
                <Cartao style={{ gap: 6 }}>
                    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                        <Miniatura cor={CORES[3]} icone="restaurant-outline" tam={36} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.nome}>Quintal da Vó</Text>
                            <Estrelas n={5} />
                        </View>
                        <Etiqueta texto={m("soQuemFoi")} icone="shield-checkmark" cor="#7A4F0E" fundo={c.sunSoft} />
                    </View>
                    <Text style={styles.texto}>{m("avaliacao")}</Text>
                </Cartao>
                <Cartao style={{ gap: 6, borderColor: RESPOSTA.borda, backgroundColor: RESPOSTA.bg }}>
                    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                        <Miniatura cor={CORES[4]} icone="leaf-outline" tam={36} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.nome}>Yoga na Praia</Text>
                            <Estrelas n={3} />
                        </View>
                        <Etiqueta texto={m("conselho")} icone="chatbubble-ellipses" cor={RESPOSTA.fg} fundo="#FBE2A8" />
                    </View>
                    <Text style={[styles.texto, { color: RESPOSTA.fg }]}>{m("conselhoTexto")}</Text>
                </Cartao>
            </View>
        );

    const resto: Icone[] = ["boat-outline", "cafe-outline", "restaurant-outline"];
    return (
        <View style={{ gap: 10 }}>
            <Cartao style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                <Miniatura cor={CORES[5]} icone="home-outline" />
                <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.nome}>{m("casa")}</Text>
                    <Etiqueta texto={m("hospedagem")} icone="checkmark-circle" cor={c.success} fundo="#E6F3EC" />
                </View>
            </Cartao>
            <View style={styles.balaoConcierge}>
                <View style={styles.sinoMini}>
                    <View style={{ marginTop: -14 / 12 }}>
                        <Sino size={14} color="#fff" strokeWidth={2} />
                    </View>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                    {tList("apresentacao.mock.resto").map((r, k) => (
                        <View key={r} style={styles.restoLinha}>
                            <Ionicons name={resto[k]} size={18} color={c.primary} />
                            <Text style={styles.restoText} numberOfLines={1}>
                                {r}
                            </Text>
                            <Ionicons name="chevron-forward" size={16} color={c.primary} />
                        </View>
                    ))}
                </View>
            </View>
        </View>
    );
}

/* ───────────── a tela ───────────── */

export default function Apresentacao() {
    const { t } = useI18n();
    const router = useRouter();
    const { de } = useLocalSearchParams<{ de?: string }>();
    const dePerfil = de === "perfil";
    const logado = useAuthStore((s) => !!s.user);
    const marcarVista = usePrefsStore((s) => s.setViuApresentacao);
    const [largura, setLargura] = useState(0);
    const [atual, setAtual] = useState(0);
    const rolo = useRef<ScrollView>(null);
    const ultima = atual === TOTAL_TELAS - 1;

    const terminar = () => {
        marcarVista();
        const destino = destinoDaApresentacao(dePerfil, logado);
        if (destino === "voltar") router.back();
        else router.replace(destino);
    };

    const irPara = (i: number) => {
        rolo.current?.scrollTo({ x: i * largura, animated: true });
        setAtual(i);
    };

    const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!largura) return;
        const i = Math.round(e.nativeEvent.contentOffset.x / largura);
        if (i !== atual) setAtual(Math.max(0, Math.min(TOTAL_TELAS - 1, i)));
    };

    return (
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
            <View style={styles.topo}>
                <Wordmark size={26} />
                <Pressable onPress={terminar} style={styles.pular} accessibilityRole="button" accessibilityLabel={dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.pular")} hitSlop={8}>
                    <Text style={styles.pularText}>{dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.pular")}</Text>
                </Pressable>
            </View>

            {largura > 0 ? (
                <ScrollView
                    ref={rolo}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={aoRolar}
                    scrollEventThrottle={32}
                    style={{ flex: 1 }}
                >
                    {Array.from({ length: TOTAL_TELAS }, (_, i) => (
                        <ScrollView key={i} style={{ width: largura }} contentContainerStyle={styles.pagina} showsVerticalScrollIndicator={false}>
                            <View style={styles.desenho}>
                                <Desenho i={i} />
                            </View>
                            <View style={styles.selo}>
                                <Text style={styles.seloText}>{t(`apresentacao.telas.${i}.selo`)}</Text>
                            </View>
                            <Text style={styles.titulo} accessibilityRole="header">
                                {t(`apresentacao.telas.${i}.titulo`)}
                            </Text>
                            <Text style={styles.texto}>{t(`apresentacao.telas.${i}.texto`)}</Text>
                            <View style={styles.outroLado}>
                                <Ionicons name="storefront" size={18} color="#7A4F0E" />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.outroLadoTitulo}>{t("apresentacao.outroLado")}</Text>
                                    <Text style={styles.outroLadoText}>{t(`apresentacao.telas.${i}.lado`)}</Text>
                                </View>
                            </View>
                        </ScrollView>
                    ))}
                </ScrollView>
            ) : (
                <View style={{ flex: 1 }} />
            )}

            <View style={styles.pe}>
                <View style={styles.pontos} accessibilityLabel={t("apresentacao.passo", { n: atual + 1, total: TOTAL_TELAS })}>
                    {Array.from({ length: TOTAL_TELAS }, (_, i) => (
                        <Pressable key={i} onPress={() => irPara(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("apresentacao.passo", { n: i + 1, total: TOTAL_TELAS })}>
                            <View style={[styles.ponto, i === atual && styles.pontoOn]} />
                        </Pressable>
                    ))}
                </View>
                <Button
                    label={ultima ? (dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.comecar")) : t("apresentacao.proximo")}
                    icon={ultima ? "sino" : "arrow-forward"}
                    onPress={() => (ultima ? terminar() : irPara(atual + 1))}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
    pular: { paddingHorizontal: 16, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    pularText: { color: c.primaryDark, fontWeight: "700", fontSize: 14 },
    pagina: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 10 },
    desenho: { backgroundColor: c.primaryMist, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: c.primarySoft, marginBottom: 4 },
    selo: { alignSelf: "flex-start", backgroundColor: c.sunSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    seloText: { color: "#7A4F0E", fontWeight: "700", fontSize: 12 },
    titulo: { fontFamily: theme.font.title, fontSize: 23, lineHeight: 29, color: c.text.primary, letterSpacing: -0.3 },
    texto: { fontSize: 14.5, lineHeight: 21, color: c.text.secondary },
    outroLado: { flexDirection: "row", gap: 10, backgroundColor: c.sunSoft, borderRadius: 14, padding: 12, borderLeftWidth: 4, borderLeftColor: c.sun },
    outroLadoTitulo: { fontWeight: "700", fontSize: 12.5, color: "#7A4F0E" },
    outroLadoText: { fontSize: 13.5, lineHeight: 19, color: "#5C3A06" },
    pe: { paddingHorizontal: 20, paddingBottom: 12, paddingTop: 6, gap: 12 },
    pontos: { flexDirection: "row", justifyContent: "center", gap: 8 },
    ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#C5D9E0" },
    pontoOn: { width: 24, backgroundColor: c.primary },

    cartao: { backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 12 },
    etiqueta: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
    etiquetaText: { fontSize: 11.5, fontWeight: "700" },
    chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    chipOn: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 12.5, fontWeight: "600", color: c.text.primary },
    regua: { height: 8, borderRadius: 4, backgroundColor: c.track.bg, justifyContent: "center", marginHorizontal: 10, marginVertical: 8 },
    reguaCheia: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 4, backgroundColor: c.primary },
    reguaBola: { position: "absolute", width: 24, height: 24, marginLeft: -12, borderRadius: 12, backgroundColor: c.primary, borderWidth: 2, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
    reguaValor: { textAlign: "right", fontSize: 12.5, fontWeight: "700", color: c.primaryDark },
    atalho: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
    atalhoOn: { backgroundColor: c.primary, borderColor: c.primary },
    atalhoText: { fontSize: 11, fontWeight: "700", color: c.primaryDark },
    balaoEu: { alignSelf: "flex-end", maxWidth: "92%", backgroundColor: c.primary, borderRadius: 16, borderBottomRightRadius: 4, padding: 10 },
    balaoEuText: { color: "#fff", fontSize: 13, lineHeight: 18 },
    etapa: { flexDirection: "row", alignItems: "center", gap: 8 },
    etapaNum: { width: 20, height: 20, borderRadius: 10, backgroundColor: c.primarySoft, color: c.primaryDark, fontSize: 11, fontWeight: "800", textAlign: "center", lineHeight: 20 },
    etapaNome: { flex: 1, fontSize: 13, fontWeight: "600", color: c.text.primary },
    nome: { fontSize: 14.5, fontWeight: "700", color: c.text.primary },
    miudo: { fontSize: 12, color: c.text.secondary, marginTop: 2 },
    confirmado: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#E6F3EC", borderRadius: 10, padding: 8 },
    confirmadoText: { flex: 1, fontSize: 13, fontWeight: "600", color: "#1B5E3A" },
    balaoConcierge: { flexDirection: "row", gap: 8, backgroundColor: c.surface, borderRadius: 16, borderBottomLeftRadius: 4, padding: 10, borderWidth: 1, borderColor: c.border },
    sinoMini: { width: 26, height: 26, borderRadius: 13, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
    balaoConciergeText: { fontSize: 13, lineHeight: 18, color: c.text.primary },
    sim: { alignSelf: "flex-start", backgroundColor: c.primary, borderRadius: 999, paddingHorizontal: 18, height: 32, justifyContent: "center" },
    simText: { color: "#fff", fontWeight: "700", fontSize: 13.5 },
    qrMoldura: { padding: 10, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: c.border },
    restoLinha: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.primaryMist, borderRadius: 10, paddingHorizontal: 10, height: 38 },
    restoText: { flex: 1, fontSize: 13, fontWeight: "600", color: c.text.primary },
});
