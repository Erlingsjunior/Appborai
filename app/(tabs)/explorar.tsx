/**
 * Explorar — todos os parceiros: chamadas por assunto, busca, tipo de atividade e região. (O mapa entra depois.)
 * ?chamada=vagaAgora (vinda do Início) abre já filtrado; o número de cada chamada é contado do catálogo.
 * Cidade (C5): a mesma cidade da régua do concierge. Cidade ainda sem parceiros (C6): a tela nunca fica vazia.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Chip, DemoBadge, FirstHere } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { catalogo } from "@/services/catalogo";
import { useMotorStore } from "@/stores/motorStore";
import { BotoesTopo } from "@/components/BotoesTopo";
import { CATEGORIES, type Category, type Region } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";
import { chamada as acharChamada, chamadasComLugares, type ChamadaKey } from "@/services/chamadas";
import { dicasDaCidade, noDestino, baseTemParceiros, mesmaCidade, nomeDaCidade } from "@/services/cidades";
import { usePrefsStore } from "@/stores/prefsStore";
import { useConciergeStore } from "@/stores/conciergeStore";
import { EscolherCidade } from "@/components/EscolherCidade";
import { ChipPerto, useRotuloPerto } from "@/components/ChipPerto";
import { pertoAtivo, usePertoStore } from "@/stores/pertoStore";
import { nomeDoTipo } from "@/services/tipoDoLugar";
import { ChegandoNaRegiao } from "@/components/ChegandoNaRegiao";
import { useArrastoSurpresa } from "@/hooks/useArrastoSurpresa";
import { Button, Card } from "@/components/UI";

const c = theme.colors;
const REGIONS: Region[] = ["litoral", "serra", "interior"];

const norm = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");

export default function Explorar() {
    const atualizar = useAtualizarStore((s) => s.atualizar);
    const { t, language } = useI18n();
    const lang = language === "en" ? "en" : language === "es" ? "es" : "pt";
    const tx = useTx();
    const cidade = usePrefsStore((s) => s.cidade);
    const limparCidade = usePrefsStore((s) => s.limparCidade);
    const rascunhar = useConciergeStore((s) => s.rascunhar);
    const [escolhendo, setEscolhendo] = useState(false);
    const router = useRouter();
    const params = useLocalSearchParams<{ categoria?: Category; chamada?: ChamadaKey; regiao?: Region }>();
    const [cat, setCat] = useState<Category | "todos">(params.categoria ?? "todos");
    const [chamadaKey, setChamadaKey] = useState<ChamadaKey | undefined>(acharChamada(params.chamada)?.key);
    useEffect(() => {
        const ch = acharChamada(params.chamada);
        if (ch) {
            setChamadaKey(ch.key);
            setCat("todos");
            setRegion("todas");
            setQ("");
        }
    }, [params.chamada]);
    const [region, setRegion] = useState<Region | "todas">(() => (usePrefsStore.getState().regiao === "cidade" ? "cidade" : "todas"));
    const [q, setQ] = useState("");
    useEffect(() => {
        if (params.regiao && (params.regiao === "cidade" || REGIONS.includes(params.regiao))) setRegion(params.regiao);
    }, [params.regiao]);
    useEffect(() => {
        if (params.categoria) setCat(params.categoria);
    }, [params.categoria]);

    // parceiros de verdade chegando do motor: a tela se refaz com eles
    useMotorStore((s) => s.lugares);
    const perto = usePertoStore(pertoAtivo);
    const casa = usePertoStore((s) => s.casa);
    const pertoHoje = usePertoStore((s) => s.hoje);
    const rotuloPerto = useRotuloPerto();
    // Perto de mim com posição: os lugares até 40 km, do mais perto ao mais longe (vindos do motor)
    // tema vindo do Início sem nada no raio de hoje: mostra todos (a tela nunca fica vazia)
    const temaPerto = acharChamada(chamadaKey);
    const pertoFds = usePertoStore((s) => s.fds);
    // nada até 40 km: vale o raio do fim de semana (120 km)
    const listaPerto = pertoHoje.some((p) => !temaPerto || temaPerto.filtro(p)) ? pertoHoje : pertoFds;
    const usarPerto = perto === "gps";
    const places = usarPerto ? listaPerto : catalogo.places();
    // tema do Início ("Essa noite"...) aparece na fileira só quando a pessoa veio por ele
    const chamadas = useMemo(() => {
        const base = chamadasComLugares(places);
        const tema = acharChamada(chamadaKey);
        return tema?.tema ? [{ chamada: tema, n: places.filter(tema.filtro).length }, ...base] : base;
    }, [places, chamadaKey]);
    const ativa = acharChamada(chamadaKey);
    const list = useMemo(() => {
        const words = norm(q).split(/\s+/).filter(Boolean);
        return places
            .filter((p) => !ativa || ativa.filtro(p))
            .filter((p) => cat === "todos" || p.category === cat)
            // a cidade (ou o país) é a base; a região vale perto dela
            // sem GPS, com a cidade de casa: só os lugares dessa cidade
            .filter((p) => (usarPerto ? true : perto === "casa" && casa ? mesmaCidade(p.city, casa) : noDestino(p, cidade, region === "todas" ? "" : region)))
            .filter((p) => {
                if (!words.length) return true;
                const hay = norm([p.name, p.city, nomeDoTipo(p.subtype, t, p.category), t(`categorias.${p.category}`), ...p.tags.map(tx), ...p.menu.map((m) => tx(m.name))].join(" "));
                return words.every((w) => hay.includes(w));
            })
            .sort((a, b) => (usarPerto ? (a.pertoKm ?? 0) - (b.pertoKm ?? 0) : b.rating - a.rating || b.visits - a.visits));
    }, [places, ativa, cat, region, q, t, tx, cidade, usarPerto, perto, casa]);
    const nomeCidade = cidade ? nomeDaCidade(cidade, lang) : "";
    // Cidade escolhida sem nenhum parceiro ainda: C6.
    const cidadeVazia = !!cidade && !baseTemParceiros(places, cidade);
    const dicas = cidade && !cidade.soPais ? dicasDaCidade(cidade.cidade) : undefined;
    const comVaga = useMemo(() => [...places].sort((a, b) => b.rating - a.rating).slice(0, 3), [places]);

    const arrasto = useArrastoSurpresa();

    const clear = () => {
        setQ("");
        setCat("todos");
        setRegion("todas");
        setChamadaKey(undefined);
    };

    return (
        <View style={{ flex: 1 }}>
        <Screen onRefresh={atualizar} {...arrasto.panHandlers}>
            <View style={styles.head}>
                <Text style={styles.title}>{t("explorar.titulo")}</Text>
                <BotoesTopo />
            </View>
            <DemoBadge style={{ alignSelf: "flex-start", marginBottom: 4 }} />
            <Text style={styles.sub}>{perto ? rotuloPerto : nomeCidade ? nomeCidade : places.length ? t("explorar.sub", { n: places.length }) : t("vazio.explorarSub")}</Text>

            {chamadas.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.callRow}>
                    {chamadas.map(({ chamada: ch, n }) => {
                        const on = ch.key === chamadaKey;
                        return (
                            <Pressable
                                key={ch.key}
                                onPress={() => setChamadaKey(on ? undefined : ch.key)}
                                style={({ pressed }) => [styles.call, on && styles.callOn, pressed && styles.callPressed]}
                                accessibilityRole="button"
                                accessibilityState={{ selected: on }}
                            >
                                <View style={[styles.callIcon, on && { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                                    <Ionicons name={ch.icon as keyof typeof Ionicons.glyphMap} size={18} color={on ? "#fff" : c.primary} />
                                </View>
                                <Text style={[styles.callText, on && { color: "#fff" }]} numberOfLines={2}>
                                    {t(`chamadas.${ch.key}`)}
                                </Text>
                                <View style={styles.callFoot}>
                                    <Text style={[styles.callN, on && { color: "#fff" }]}>{t("explorar.lugaresN", { n })}</Text>
                                    <Ionicons name={on ? "close" : "chevron-forward"} size={16} color={on ? "#fff" : c.primary} />
                                </View>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            ) : null}

            <View style={styles.search}>
                <Ionicons name="search" size={18} color={c.text.secondary} />
                <TextInput
                    value={q}
                    onChangeText={setQ}
                    placeholder={t("explorar.buscar")}
                    placeholderTextColor={c.text.secondary}
                    style={styles.searchInput}
                    returnKeyType="search"
                    accessibilityLabel={t("explorar.buscar")}
                />
                {q ? (
                    <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("explorar.limpar")}>
                        <Ionicons name="close-circle" size={18} color={c.text.secondary} />
                    </Pressable>
                ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {(["todos", ...CATEGORIES, "transporte"] as const).map((k) => (
                    <Chip key={k} label={k === "todos" ? t("explorar.todos") : t(`categorias.${k}`)} selected={k === cat} onPress={() => setCat(k)} />
                ))}
            </ScrollView>
            {/* Base da busca: uma cidade ou um país (Litoral, Serra e Interior valem perto dela); sem base, qualquer lugar */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingTop: 0 }]}>
                <ChipPerto />
                <Chip icon="navigate-outline" tone="mare" label={`${nomeCidade || (perto ? t("perto.outraCidade") : region === "cidade" ? t("regua.qualquerCidade") : t("regua.qualquerLugar"))} ▾`} selected={!!cidade} onPress={() => setEscolhendo(true)} />
                {cidade ? <Chip icon="close" tone="mare" label={t("regua.qualquerLugar")} onPress={limparCidade} /> : null}
            </ScrollView>
            {/* Perto de mim: a distância já é o filtro (até 40 km); as regiões voltam quando ele desliga */}
            {usarPerto ? null : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingTop: 0 }]}>
                {(["todas", "cidade", ...REGIONS] as const).map((k) => (
                    <Chip
                        key={k}
                        icon={k === "todas" ? "map-outline" : k === "cidade" ? "business-outline" : "location-outline"}
                        tone="mare"
                        label={k === "todas" ? t("regua.todas") : k === "cidade" ? t("regua.cidade") : t(`regioes.${k}`)}
                        selected={k === region}
                        onPress={() => setRegion(k)}
                    />
                ))}
            </ScrollView>
            )}

            <EscolherCidade aberta={escolhendo} onFechar={() => setEscolhendo(false)} />

            {cidadeVazia && cidade ? (
                <View style={{ gap: 12 }}>
                    <Card style={styles.chegando}>
                        <Ionicons name="business" size={30} color={c.primary} />
                        <Text style={styles.chegandoTitulo}>{t("cidade.chegandoTitulo", { cidade: nomeCidade })}</Text>
                        <Text style={styles.chegandoTexto}>{t("cidade.chegandoTexto")}</Text>
                        <Button
                            label={t("cidade.pedir")}
                            icon="sino"
                            style={{ alignSelf: "stretch", marginTop: 4 }}
                            onPress={() => {
                                rascunhar(t("cidade.pedidoConcierge", { cidade: nomeCidade }));
                                router.push("/concierge");
                            }}
                        />
                    </Card>
                    {dicas ? (
                        <>
                            <Text style={styles.secao}>{t("cidade.jaSabe", { cidade: nomeCidade })}</Text>
                            {([["aTrabalho", dicas.trabalho], ["noiteLivre", dicas.noite]] as const).map(([k, d]) => (
                                <Card key={k} style={{ padding: 14, gap: 4 }}>
                                    <Text style={styles.dicaRotulo}>{t(`cidade.${k}`)}</Text>
                                    <Text style={styles.dicaTexto}>{tx(d)}</Text>
                                </Card>
                            ))}
                        </>
                    ) : null}
                    <Text style={styles.secao}>{t("cidade.enquanto")}</Text>
                    {comVaga.map((p) => (
                        <PlaceCard key={p.id} place={p} wide />
                    ))}
                </View>
            ) : !places.length ? (
                <ChegandoNaRegiao />
            ) : list.length ? (
                <View style={{ gap: 14 }}>
                    <View style={styles.countRow}>
                        <Text style={styles.count}>{t("explorar.achados", { n: list.length })}</Text>
                        {ativa ? (
                            <Chip label={t(`chamadas.${ativa.key}`)} icon="close" selected onPress={() => setChamadaKey(undefined)} />
                        ) : null}
                    </View>
                    {list.map((p) => (
                        <PlaceCard key={p.id} place={p} wide />
                    ))}
                </View>
            ) : (
                <FirstHere icon="search-outline" title={t("explorar.nadaTitulo")} text={t("explorar.nadaTexto")} action={t("explorar.verTudo")} onAction={clear} />
            )}
        </Screen>
        {arrasto.dica}
        </View>
    );
}

const styles = StyleSheet.create({
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: c.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    search: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: c.surface,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: c.border,
        paddingHorizontal: 16,
        height: 50,
        marginTop: 14,
    },
    searchInput: { flex: 1, fontSize: 15, color: c.text.primary, height: "100%" },
    chips: { gap: 8, paddingVertical: 12, paddingRight: 16 },
    count: { fontSize: 13, color: c.text.secondary, fontWeight: "600" },
    countRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" },
    callRow: { gap: 10, paddingTop: 14, paddingRight: 16 },
    call: { width: 156, minHeight: 118, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 12, gap: 8 },
    callOn: { backgroundColor: c.primary, borderColor: c.primary },
    callPressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
    callIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    callText: { fontSize: 14, lineHeight: 19, fontWeight: "600", color: c.text.primary, flex: 1 },
    callFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    callN: { fontSize: 13, color: c.primary, fontWeight: "700" },
    chegando: { alignItems: "center", gap: 8, padding: 18, backgroundColor: c.primaryMist },
    chegandoTitulo: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary, textAlign: "center" },
    chegandoTexto: { fontSize: 14, lineHeight: 20, color: c.text.secondary, textAlign: "center" },
    secao: { fontSize: 12.5, fontWeight: "700", color: c.text.secondary, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 6 },
    dicaRotulo: { fontSize: 12.5, fontWeight: "700", color: c.text.secondary, textTransform: "uppercase", letterSpacing: 0.4 },
    dicaTexto: { fontSize: 15, lineHeight: 21, color: c.text.primary },
});
