/** 2 · Início — "Já decidiu o que vai conhecer hoje?" + parceiros perto. */
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Chip, DemoBadge, FirstHere, SectionTitle } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { Wordmark } from "@/components/Brand/Wordmark";
import { catalogo } from "@/services/catalogo";
import { useMotorStore } from "@/stores/motorStore";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { Region } from "@/types/borai";
import type { Foco } from "@/services/concierge/foco";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useAuthStore } from "@/stores/authStore";
import { CHAMADAS, lugaresDoTema, MIN_FAIXA, TEMAS_INICIO, type TemaKey } from "@/services/chamadas";
import type { Place } from "@/types/borai";
import { VerboQueTroca } from "@/components/VerboQueTroca";
import { dividirPergunta } from "@/services/verbos";
import { tocarSino } from "@/services/sinoSom";
import { usePrefsStore } from "@/stores/prefsStore";
import { usePerfilStore } from "@/stores/perfilStore";
import { perfilVisivel } from "@/services/perfilBorai";
import { primeiroNome } from "@/services/auth/contaTagged";
import { useArrastoSurpresa } from "@/hooks/useArrastoSurpresa";
import { pertoAtivo, usePertoStore } from "@/stores/pertoStore";
import { soDoFimDeSemana } from "@/services/perto";
import { mesmaCidade } from "@/services/cidades";
import { PedirLocalizacao } from "@/components/PedirLocalizacao";
import { ChegandoNaRegiao } from "@/components/ChegandoNaRegiao";
import { useRotuloPerto } from "@/components/ChipPerto";

const c = theme.colors;
/** recuo da pergunta, uns dois tabs, como continuação do "Bom dia, Fulano," */
const RECUO = 36;

/**
 * Atalhos: cada um abre uma conversa nova com o FOCO no topo ("Foco: Negócios ✕").
 * Não manda mensagem: o concierge dá as boas-vindas ao foco e espera a pessoa escrever.
 */
const SHORTCUTS: { key: Foco; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: "negocios", icon: "briefcase-outline" },
    { key: "cultura", icon: CATEGORY_ICON.cultura },
    { key: "lazer", icon: "sunny-outline" },
    { key: "comer", icon: CATEGORY_ICON.comer },
    { key: "beber", icon: CATEGORY_ICON.beber },
    { key: "hospedagem", icon: CATEGORY_ICON.hospedagem },
    { key: "passeios", icon: CATEGORY_ICON.passeios },
    { key: "experiencias", icon: CATEGORY_ICON.experiencias },
    { key: "bemestar", icon: CATEGORY_ICON.bemestar },
    { key: "familia", icon: "people-outline" },
    { key: "romantico", icon: "heart-outline" },
];

export default function Inicio() {
    const atualizar = useAtualizarStore((s) => s.atualizar);
    const { t, tList } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const send = useConciergeStore((s) => s.send);
    const nova = useConciergeStore((s) => s.nova);
    const chamar = useConciergeStore((s) => s.chamar);
    const focar = useConciergeStore((s) => s.focar);
    const rascunhar = useConciergeStore((s) => s.rascunhar);
    const [text, setText] = useState("");
    const { width } = useWindowDimensions();
    const pergunta = dividirPergunta(t("inicio.pergunta"));
    const arrasto = useArrastoSurpresa();
    const verbos = tList("inicio.verbos");
    // A 1ª linha da pergunta ("Já decidiu o que vai") cabe inteira depois do recuo, em qualquer língua:
    // em tela estreita a letra diminui um pouco (até 20), em vez de sobrar uma palavra sozinha embaixo.
    const tamTitulo = Math.max(20, Math.min(theme.size.screenTitle, Math.floor((width - 32 - RECUO - 4) / (pergunta.antes.length * 0.54))));
    const estiloTitulo = [styles.title, { fontSize: tamTitulo, lineHeight: Math.round(tamTitulo * 1.3) }];
    const [regioes, setRegioes] = useState(false);
    // Saudação com o primeiro nome da pessoa logada: o do perfil do Boraí, senão o da conta da Tagged.
    // Sem conta (demonstração), "Bom dia," sozinho.
    const ajustes = usePerfilStore((s) => (user ? s.porConta[user.uid] : undefined));
    const first = user ? primeiroNome(perfilVisivel({ uid: user.uid, name: user.name, handle: user.handle }, ajustes).nome) : "";

    // parceiros de verdade chegando do motor: a tela se refaz com eles
    useMotorStore((s) => s.lugares);
    const places = catalogo.places();
    // Perto de mim (com a localização): os lugares até 40 km e, no fim de semana, até 120 km, vindos do motor
    const perto = usePertoStore(pertoAtivo);
    const pertoHoje = usePertoStore((s) => s.hoje);
    const pertoFds = usePertoStore((s) => s.fds);
    const usarPerto = perto === "gps" && pertoHoje.length > 0;
    const casa = usePertoStore((s) => s.casa);
    const rotuloPerto = useRotuloPerto();
    // Perto de você: com a localização, o que está até 40 km (nada? até 120 km); sem ela, com a cidade de casa,
    // os lugares dessa cidade; sem nenhum dos dois, a vitrine de antes
    const near = useMemo(
        () =>
            perto === "gps"
                ? (pertoHoje.length ? pertoHoje : pertoFds).slice(0, 8)
                : perto === "casa" && casa
                  ? places.filter((p) => mesmaCidade(p.city, casa)).slice(0, 8)
                  : places.filter((p) => p.region !== "cidade" && p.origem !== "motor" && p.distanceKm > 0).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6),
        [places, perto, casa, pertoHoje, pertoFds],
    );
    // Faixas de tema: só as que têm várias opções (nunca uma sozinha). Com o Perto de mim, primeiro o que tem perto.
    const faixas = useMemo(
        () =>
            TEMAS_INICIO.map((key) => {
                const pertinho = usarPerto ? lugaresDoTema(pertoHoje, key) : [];
                return { key, lugares: pertinho.length >= MIN_FAIXA ? pertinho : lugaresDoTema(places, key) };
            }).filter((f) => f.lugares.length >= MIN_FAIXA),
        [places, usarPerto, pertoHoje],
    );
    const fimDeSemana = useMemo(() => (perto === "gps" ? soDoFimDeSemana(pertoFds, pertoHoje).slice(0, 8) : []), [perto, pertoFds, pertoHoje]);
    const ready = catalogo.conversations();
    const comVaga = useMemo(() => places.filter(CHAMADAS[0].filtro).length, [places]);

    /** Pedido pronto: abre o chat com o texto no campo, sem enviar (a pessoa ajusta e manda). */
    const preparar = (q: string) => {
        rascunhar(q);
        router.push("/concierge");
    };

    const ask = (q: string) => {
        nova();
        send(q);
        setText("");
        router.push("/concierge");
    };

    return (
        // Campo do concierge fixo no alto enquanto a tela rola (2º filho do ScrollView)
        <View style={{ flex: 1 }}>
        <Screen stickyHeaderIndices={[1]} onRefresh={atualizar} {...arrasto.panHandlers}>
            <View>
            {/* Topo: tudo aqui faz algo ao toque. Marca à esquerda, conversa com o concierge à direita. */}
            <View style={styles.top}>
                <Wordmark size={26} />
                <Pressable
                    onPress={() => {
                        tocarSino(usePrefsStore.getState().somDoSino);
                        chamar();
                        router.push("/concierge");
                    }}
                    style={({ pressed }) => [styles.chatBtn, pressed && { backgroundColor: c.primarySoft }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("inicio.abrirConcierge")}
                    hitSlop={6}
                >
                    <Sino size={26} color={c.primary} />
                </Pressable>
            </View>
            <View style={styles.subTop}>
                <Pressable
                    onPress={() => setRegioes((v) => !v)}
                    style={({ pressed }) => [styles.city, pressed && { backgroundColor: c.primarySoft }]}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: regioes }}
                >
                    <Ionicons name="location" size={14} color={c.primary} />
                    <Text style={styles.cityText}>{perto ? rotuloPerto : t("inicio.regiao")}</Text>
                    <Ionicons name={regioes ? "chevron-up" : "chevron-down"} size={14} color={c.primary} />
                </Pressable>
                <DemoBadge />
            </View>
            {regioes ? (
                <View style={styles.regionRow}>
                    {(["cidade", "litoral", "serra", "interior"] as Region[]).map((r) => (
                        <Chip
                            key={r}
                            label={t(`regioes.${r}`)}
                            icon={r === "cidade" ? "business-outline" : "location-outline"}
                            tone="mare"
                            onPress={() => {
                                setRegioes(false);
                                router.push({ pathname: "/explorar", params: { regiao: r } });
                            }}
                        />
                    ))}
                </View>
            ) : null}

            <View style={styles.titleBox}>
                {/* Tom de carta: "Bom dia, Erling," e a pergunta logo abaixo, recuada, como continuação. */}
                <Text style={[styles.title, styles.hello]}>{(first ? t("inicio.bomDia", { nome: first }) : t("inicio.bomDiaSemNome")).replace(/^¡/, "").replace(/[!.,]?$/, ",")}</Text>
                <View style={styles.recuo}>
                    {/* key: mudou o tamanho da letra ou a língua, o verbo mede as palavras de novo */}
                    <VerboQueTroca key={`${tamTitulo}|${verbos.join("|")}`} {...pergunta} verbos={verbos} style={StyleSheet.flatten(estiloTitulo)} />
                </View>
            </View>

            </View>

            <View style={styles.askFixo}>
            <View style={styles.askBox}>
                <Sino size={20} color={c.primary} />
                <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={t("inicio.campo")}
                    placeholderTextColor={c.text.secondary}
                    style={styles.askInput}
                    onSubmitEditing={() => text.trim() && ask(text)}
                    returnKeyType="send"
                />
                <Pressable
                    onPress={() => (text.trim() ? ask(text) : ask(ready[0] ? tx(ready[0].ask) : t("concierge.exemploPedido")))}
                    style={styles.send}
                    accessibilityRole="button"
                    accessibilityLabel={t("concierge.enviar")}
                >
                    <Ionicons name="arrow-up" size={18} color="#fff" />
                </Pressable>
            </View>
            </View>

            {/* Saída surpresa: uma saída pronta para agora, sem perguntas (também abre arrastando a tela para a direita) */}
            <Pressable
                onPress={() => router.push("/surpresa")}
                style={({ pressed }) => [styles.surpresa, pressed && { opacity: 0.92 }]}
                accessibilityRole="button"
                accessibilityHint={t("surpresa.botaoDica")}
            >
                <View style={styles.surpresaSino}>
                    <Sino size={26} color="#0D2B3E" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.surpresaTitulo}>{t("surpresa.botao")}</Text>
                    <Text style={styles.surpresaDica}>{t("surpresa.botaoDica")}</Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color="#fff" />
            </Pressable>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {ready.length
                    ? ready.map((r) => <Chip key={r.id} label={tx(r.title)} tone="resposta" icon="chatbubble-ellipses-outline" onPress={() => preparar(tx(r.ask))} />)
                    : [<Chip key="ex" label={t("inicio.sugestoes.jantar")} tone="resposta" icon="chatbubble-ellipses-outline" onPress={() => preparar(t("concierge.exemploPedido"))} />]}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.shortcutsScroll} contentContainerStyle={styles.shortcuts}>
                {SHORTCUTS.map((s) => (
                    <Pressable
                        key={s.key}
                        style={({ pressed }) => [styles.shortcut, pressed && { backgroundColor: c.primarySoft }]}
                        onPress={() => {
                            focar(s.key);
                            router.push("/concierge");
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t("foco.selo", { foco: t(`foco.rotulos.${s.key}`) })}
                    >
                        <View style={styles.shortcutIcon}>
                            <Ionicons name={s.icon} size={22} color={c.primary} />
                        </View>
                        <Text style={styles.shortcutText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                            {t(`foco.rotulos.${s.key}`)}
                        </Text>
                    </Pressable>
                ))}
            </ScrollView>

            {comVaga ? (
                <Pressable
                    style={({ pressed }) => [styles.pulse, pressed && styles.pulsePressed]}
                    onPress={() => router.push({ pathname: "/explorar", params: { chamada: "vagaAgora" } })}
                    accessibilityRole="button"
                >
                    <View style={styles.pulseDot} />
                    <Text style={styles.pulseText}>{t("inicio.agora", { n: comVaga })}</Text>
                    <Text style={styles.pulseVer}>{t("inicio.ver")}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#7A4F0E" />
                </Pressable>
            ) : (
                <View style={styles.pulse}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.pulseText}>{t("vazio.inicioPulso")}</Text>
                </View>
            )}

            <PedirLocalizacao />

            {places.length ? (
                <>
                    {faixas.slice(0, 1).map((f) => (
                        <Faixa key={f.key} tema={f.key} lugares={f.lugares} />
                    ))}
                    {near.length ? (
                        <>
                            <SectionTitle title={t("inicio.perto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                                {near.map((p) => (
                                    <PlaceCard key={p.id} place={p} />
                                ))}
                            </ScrollView>
                        </>
                    ) : null}
                    {fimDeSemana.length >= 2 ? (
                        <View style={[styles.faixa, { marginTop: 24 }]}>
                            <View style={styles.faixaTopo}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.faixaTitulo}>{t("perto.fdsTitulo")}</Text>
                                    <Text style={styles.faixaDica}>{t("perto.fdsDica")}</Text>
                                </View>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                                {fimDeSemana.map((p) => (
                                    <PlaceCard key={p.id} place={p} />
                                ))}
                            </ScrollView>
                        </View>
                    ) : null}
                    {faixas.slice(1).map((f) => (
                        <Faixa key={f.key} tema={f.key} lugares={f.lugares} topo />
                    ))}
                </>
            ) : (
                <ChegandoNaRegiao />
            )}
        </Screen>
        {arrasto.dica}
        </View>
    );
}

/** Uma faixa de tema: título divertido, uma frase curta e "Ver todos" que abre o Explorar com o tema. */
function Faixa({ tema, lugares, topo }: { tema: TemaKey; lugares: Place[]; topo?: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const ver = () => router.push({ pathname: "/explorar", params: { chamada: tema } });
    return (
        <View style={[styles.faixa, topo && { marginTop: 24 }]}>
            <View style={styles.faixaTopo}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.faixaTitulo}>{t(`inicio.temas.${tema}.titulo`)}</Text>
                    <Text style={styles.faixaDica}>{t(`inicio.temas.${tema}.dica`)}</Text>
                </View>
                <Pressable onPress={ver} hitSlop={8} accessibilityRole="link" accessibilityLabel={`${t("inicio.verTodos")}: ${t(`inicio.temas.${tema}.titulo`)}`}>
                    <Text style={styles.faixaVer}>{t("inicio.verTodos")}</Text>
                </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                {lugares.map((p) => (
                    <PlaceCard key={p.id} place={p} />
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    faixa: { marginBottom: 24 },
    faixaTopo: { flexDirection: "row", alignItems: "flex-end", gap: 12, marginBottom: 12 },
    faixaTitulo: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary, letterSpacing: -0.3 },
    faixaDica: { fontSize: 13, lineHeight: 18, color: c.text.secondary, marginTop: 2 },
    faixaVer: { color: c.primary, fontWeight: "600", fontSize: 14, paddingBottom: 2 },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    chatBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    subTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2, marginBottom: 14 },
    city: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 8, marginLeft: -8, borderRadius: theme.borderRadius.full },
    cityText: { color: c.primary, fontWeight: "600", fontSize: 13 },
    regionRow: { flexDirection: "row", gap: 8, marginTop: -6, marginBottom: 14 },
    hello: { fontFamily: theme.font.medium, fontSize: 16, lineHeight: 26, color: c.text.secondary, letterSpacing: 0 },
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, lineHeight: 34, color: c.text.primary, letterSpacing: -0.3 },
    titleBox: { marginBottom: 16 },
    /** uns dois tabs: a pergunta continua a saudação */
    recuo: { paddingLeft: RECUO },
    /** fundo da tela atrás do campo fixo, para a lista passar por baixo sem aparecer */
    askFixo: { backgroundColor: c.background, marginHorizontal: -16, paddingHorizontal: 16, paddingVertical: 8 },
    askBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: c.surface,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: c.border,
        paddingLeft: 16,
        paddingRight: 6,
        height: 56,
    },
    askInput: { flex: 1, fontSize: 15, color: c.text.primary, height: "100%" },
    send: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
    chips: { gap: 8, paddingVertical: 14, paddingRight: 16 },
    surpresa: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#0D2B3E", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14, marginTop: 6 },
    surpresaSino: { width: 46, height: 46, borderRadius: 23, backgroundColor: c.sun, alignItems: "center", justifyContent: "center" },
    surpresaTitulo: { color: "#fff", fontFamily: theme.font.title, fontSize: 17 },
    surpresaDica: { color: "rgba(255,255,255,0.88)", fontSize: 13, marginTop: 2 },
    shortcutsScroll: { marginHorizontal: -16, marginBottom: 18, flexGrow: 0 },
    shortcuts: { flexDirection: "row", gap: 4, paddingHorizontal: 12 },
    shortcut: { alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 0, borderRadius: theme.borderRadius.md, width: 80 },
    shortcutIcon: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: "center",
        justifyContent: "center",
    },
    shortcutText: { fontSize: 12, color: c.text.primary, fontWeight: "500", textAlign: "center" },
    pulse: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.sunSoft, padding: 12, borderRadius: theme.borderRadius.md, marginBottom: 20 },
    pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun },
    pulsePressed: { backgroundColor: "#F8E2BC", transform: [{ scale: 0.99 }] },
    pulseText: { flex: 1, fontSize: 13, color: "#7A4F0E", lineHeight: 18 },
    pulseVer: { fontSize: 13, color: "#7A4F0E", fontWeight: "700" },
});
