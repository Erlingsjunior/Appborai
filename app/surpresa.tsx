/**
 * ✦ Saída surpresa (desenho aprovado pelo Erling): tela cheia com o sininho "preparando" e depois a revelação
 * de 2 ou 3 paradas que se encaixam. A primeira vem sem nenhuma pergunta; os chips refazem; cada parada tem
 * "trocar"; "Quero esse" leva para pedir a reserva, parada por parada. Nada é reservado sozinho.
 * Cultura pública (museu, teatro, casa de cultura) não tem reserva: só "Como chegar" e o site oficial.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Sino } from "@/components/Brand/Sino";
import { Photo } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { money, useTx } from "@/hooks/useTx";
import { useFavoritosStore } from "@/stores/favoritosStore";
import { useBookingsStore } from "@/stores/bookingsStore";
import { usePertoStore } from "@/stores/pertoStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { chamarMotor, ErroDoMotor, motorLigado } from "@/services/motor/cliente";
import { abrirRota } from "@/services/abrirRota";
import {
    CHIPS,
    aplicarChip,
    chipLigado,
    cidadeDeReferencia,
    cidadeMaisPerto,
    corpoDaSurpresa,
    faixaDeGasto,
    montarSurpresa,
    surpresaDoMotor,
    trocarParada,
    type Ajustes,
    type Chip,
    type ContextoSurpresa,
    type ParadaSurpresa,
    type Surpresa,
} from "@/services/surpresa";
import type { Txt } from "@/types/borai";
import { idDaDemonstracao } from "@/services/idDemonstracao";

/** Ids do motor para os lugares de teste vêm como "demo-<id>": no modo demonstração viram o id do catálogo. */
/** E o contrário: no modo demonstração manda os dois jeitos do id, para o motor reconhecer. */
const comDemo = (ids: string[]) => (catalogo.demo ? [...new Set(ids.flatMap((id) => [id, `demo-${id}`]))] : ids);

const doCatalogo = (s: Surpresa | null): Surpresa | null =>
    s && {
        ...s,
        paradas: s.paradas.map((p) => (p.tipo === "parceiro" ? { ...p, lugarId: idDaDemonstracao(p.lugarId, catalogo.demo, (x) => catalogo.place(x) !== undefined) } : p)),
    };

const c = theme.colors;
const MARINHO = "#0D2B3E";
const OURO = c.sun;
const MARROM = "#5A3A08";

/** Quanto tempo o sininho "prepara" (a primeira vez é a mais longa: é a graça da surpresa). */
const PREPARO_MS = { primeira: 2600, refazer: 1300 };

const CHIP_ICONE: Record<Chip, keyof typeof Ionicons.glyphMap> = {
    gastarMais: "trending-up",
    maisBarato: "trending-down",
    maisLonge: "airplane-outline",
    maisPerto: "home-outline",
    maisCalmo: "moon-outline",
    maisAgito: "musical-notes-outline",
    comAlguem: "people-outline",
    outraIdeia: "sparkles-outline",
};

const SELO_ICONE: Record<string, keyof typeof Ionicons.glyphMap> = {
    novidade: "sparkles",
    favorito: "heart",
    musica: "musical-notes",
    semPressa: "cafe-outline",
    cultura: "library-outline",
    material: "construct-outline",
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SaidaSurpresa() {
    const router = useRouter();
    const { t, language } = useI18n();
    const tx = useTx();
    const txt = (v: Txt | string | undefined) => (typeof v === "string" ? v : tx(v));
    const favoritos = useFavoritosStore((s) => s.lugares);
    const bookings = useBookingsStore((s) => s.bookings);
    const pos = usePertoStore((s) => s.pos);
    const casa = usePertoStore((s) => s.casa);
    const cidadeEscolhida = usePrefsStore((s) => s.cidade);

    const [fase, setFase] = useState<"preparando" | "pronta" | "vazia">("preparando");
    const [surpresa, setSurpresa] = useState<Surpresa | null>(null);
    const [ajustes, setAjustes] = useState<Ajustes>({});
    const [aviso, setAviso] = useState<string | null>(null);
    // o motor respondeu que ainda não há parceiros suficientes por perto (a frase vem dele)
    const [semParceiros, setSemParceiros] = useState<string | null>(null);
    const vistos = useRef<string[]>([]);
    // reservas que já existiam ao abrir: as novas, destes lugares, aparecem como "reserva pedida"
    const antes = useRef(new Set(useBookingsStore.getState().bookings.map((b) => b.id)));

    const contexto = useCallback(
        (a: Ajustes): ContextoSurpresa => ({
            agora: new Date(),
            // sem Perto de mim nem cidade escolhida, fica vazio: a surpresa parte da cidade dos favoritos e das reservas
            cidade: cidadeEscolhida?.cidade ?? casa ?? cidadeMaisPerto(pos) ?? undefined,
            favoritos,
            reservados: bookings.map((b) => b.placeId),
            faixa: faixaDeGasto(bookings.map((b) => catalogo.place(b.placeId)?.priceFrom ?? 0)),
            ajustes: a,
            excluir: a.sorte ? vistos.current : [],
        }),
        [bookings, casa, cidadeEscolhida, favoritos, pos],
    );

    const gerar = useCallback(
        async (a: Ajustes, primeira: boolean) => {
            setFase("preparando");
            setAviso(null);
            setSemParceiros(null);
            const ctx = contexto(a);
            const pedir = async (): Promise<Surpresa | null> => {
                if (motorLigado) {
                    // o motor precisa de um lugar: a posição, a cidade escolhida ou, sem elas, a cidade do histórico
                    const cidade = pos ? ctx.cidade : (ctx.cidade ?? cidadeDeReferencia(catalogo.places(), ctx));
                    try {
                        const r = await chamarMotor<unknown>("/surpresa", { metodo: "POST", corpo: corpoDaSurpresa({ ...ctx, cidade, pos, lang: language, subtipoDe: (id) => catalogo.place(id)?.subtype, favoritos: comDemo(ctx.favoritos), excluir: comDemo(ctx.excluir ?? []) }), ms: 10000 });
                        const s = doCatalogo(surpresaDoMotor(r, a));
                        if (s) return s;
                    } catch (e) {
                        if (e instanceof ErroDoMotor && e.status === 404) {
                            setSemParceiros(e.message);
                            return null;
                        }
                        // sem conexão, ou sem lugar (400): monta no aparelho
                    }
                }
                return montarSurpresa(catalogo.places(), ctx);
            };
            const [s] = await Promise.all([pedir(), espera(primeira ? PREPARO_MS.primeira : PREPARO_MS.refazer)]);
            if (s) vistos.current = [...new Set([...vistos.current, ...s.paradas.map((p) => p.lugarId)])];
            setSurpresa(s);
            setFase(s ? "pronta" : "vazia");
        },
        [contexto, language, pos],
    );

    useEffect(() => {
        gerar({}, true);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const tocarChip = (chip: Chip) => {
        const a = aplicarChip(ajustes, chip);
        setAjustes(a);
        gerar(a, false);
    };

    const trocar = async (i: number) => {
        if (!surpresa) return;
        setAviso(null);
        let nova: Surpresa | null = null;
        if (surpresa.origem === "motor") {
            try {
                const r = await chamarMotor<unknown>(`/surpresa/${encodeURIComponent(surpresa.id)}/trocar?parada=${i}`, { ms: 10000 });
                nova = doCatalogo(surpresaDoMotor(r, ajustes));
            } catch (e) {
                // 404: a surpresa ficou velha no motor, então monta outra
                if (e instanceof ErroDoMotor && e.status === 404) {
                    gerar(ajustes, false);
                    return;
                }
                nova = null; // 409 (sem outra opção) ou sem conexão
            }
        } else nova = trocarParada(catalogo.places(), surpresa, i, { ...contexto(ajustes), excluir: vistos.current });
        if (!nova || nova.paradas[i]?.lugarId === surpresa.paradas[i]?.lugarId) {
            setAviso(t("surpresa.semTroca"));
            return;
        }
        vistos.current = [...new Set([...vistos.current, ...nova.paradas.map((p) => p.lugarId)])];
        setSurpresa(nova);
    };

    const pedida = (p: ParadaSurpresa) => bookings.some((b) => b.placeId === p.lugarId && !antes.current.has(b.id) && b.status !== "feita");
    const reservaveis = surpresa?.paradas.filter((p) => p.tipo === "parceiro" && p.reservavel) ?? [];
    const proxima = reservaveis.find((p) => !pedida(p));
    const iProxima = proxima ? reservaveis.indexOf(proxima) + 1 : 0;

    const quero = () => {
        if (!proxima) {
            router.push({ pathname: "/reservas", params: { aba: "agenda" } });
            return;
        }
        router.push({ pathname: "/lugar/[id]", params: { id: proxima.lugarId, reservar: "1" } });
    };

    if (fase === "preparando") return <Preparando />;

    return (
        <View style={{ flex: 1, backgroundColor: c.background }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
                <SafeAreaView edges={["top"]} style={styles.topo}>
                    <View style={styles.topoLinha}>
                        <View style={styles.tag}>
                            <Ionicons name="sparkles" size={13} color={MARINHO} />
                            <Text style={styles.tagTexto}>{t(surpresa?.quando === "amanha" ? "surpresa.tagAmanha" : "surpresa.tag")}</Text>
                        </View>
                        {CHIPS.filter((k) => chipLigado(ajustes, k)).map((k) => (
                            <View key={k} style={styles.ajuste}>
                                <Ionicons name={CHIP_ICONE[k]} size={12} color="#fff" />
                                <Text style={styles.ajusteTexto}>{t(`surpresa.chips.${k}`)}</Text>
                            </View>
                        ))}
                        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.fechar} accessibilityRole="button" accessibilityLabel={t("surpresa.fechar")}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </Pressable>
                    </View>
                    {surpresa ? (
                        <>
                            <Text style={styles.titulo}>{txt(surpresa.titulo)}</Text>
                            {txt(surpresa.convite) ? (
                                <View style={styles.convite}>
                                    <View style={styles.conviteSino}>
                                        <Sino size={17} color={MARINHO} strokeWidth={2.2} />
                                    </View>
                                    <Text style={styles.conviteTexto}>{txt(surpresa.convite)}</Text>
                                </View>
                            ) : null}
                            <View style={styles.resumo}>
                                {surpresa.gastoEstimado > 0 ? <Text style={styles.resumoItem}>{t("surpresa.porPessoa", { valor: money(surpresa.gastoEstimado, language) })}</Text> : null}
                                <Text style={styles.resumoItem}>{surpresa.paradas.length === 1 ? t("surpresa.umaParada") : t("surpresa.nParadas", { n: surpresa.paradas.length })}</Text>
                                {surpresa.paradas.length > 1 ? <Text style={styles.resumoItem}>{surpresa.raioM <= 1500 ? t("surpresa.aPe") : t("surpresa.ateKm", { km: Math.ceil(surpresa.raioM / 1000) })}</Text> : null}
                            </View>
                        </>
                    ) : (
                        <>
                            <Text style={styles.titulo}>{semParceiros ? t("surpresa.semParceiros") : t("surpresa.vazia")}</Text>
                            <Text style={[styles.conviteTexto, { marginTop: 10 }]}>{semParceiros ?? t("surpresa.vaziaTexto")}</Text>
                        </>
                    )}
                </SafeAreaView>

                {surpresa ? (
                    <View style={styles.paradas}>
                        {surpresa.paradas.map((p, i) => (
                            <CartaoParada key={`${p.lugarId}-${i}`} p={p} ultima={i === surpresa.paradas.length - 1} pedida={pedida(p)} onTrocar={() => trocar(i)} />
                        ))}
                        {aviso ? <Text style={styles.aviso}>{aviso}</Text> : null}
                    </View>
                ) : null}

                <View style={styles.outroJeito}>
                    <Text style={styles.outroTitulo}>{t("surpresa.outroJeito")}</Text>
                    <Text style={styles.outroDica}>{t("surpresa.toqueRefaz")}</Text>
                    <View style={styles.chips}>
                        {CHIPS.map((k) => {
                            const on = chipLigado(ajustes, k);
                            return (
                                <Pressable key={k} onPress={() => tocarChip(k)} style={({ pressed }) => [styles.chip, on && styles.chipOn, !surpresa && semParceiros && k === "maisLonge" && styles.chipDestaque, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                                    <Ionicons name={CHIP_ICONE[k]} size={14} color={on ? "#fff" : MARROM} />
                                    <Text style={[styles.chipTexto, on && { color: "#fff" }]}>{t(`surpresa.chips.${k}`)}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                    <Text style={styles.longe}>{t("surpresa.longeDica")}</Text>
                    {!surpresa ? (
                        <Pressable onPress={() => router.push("/concierge")} style={styles.linkConcierge} accessibilityRole="button">
                            <Text style={styles.linkConciergeTexto}>{t("surpresa.falarConcierge")}</Text>
                        </Pressable>
                    ) : null}
                </View>
            </ScrollView>

            {surpresa && reservaveis.length ? (
                <SafeAreaView edges={["bottom"]} style={styles.rodape}>
                    <Pressable onPress={quero} style={({ pressed }) => [styles.quero, pressed && { backgroundColor: c.primaryDark }]} accessibilityRole="button">
                        <Text style={styles.queroTexto}>
                            {!proxima ? t("surpresa.tudoPedido") : iProxima > 1 ? t("surpresa.queroProxima", { i: iProxima, n: reservaveis.length }) : t("surpresa.quero")}
                        </Text>
                    </Pressable>
                    <Text style={styles.nota}>{t("surpresa.notaQuero")}</Text>
                </SafeAreaView>
            ) : null}
        </View>
    );
}

function distancia(m: number | undefined, t: (k: string, v?: Record<string, string | number>) => string) {
    if (m === undefined) return null;
    if (m < 1000) return t("surpresa.distM", { n: Math.max(50, Math.round(m / 50) * 50) });
    const km = m / 1000;
    return t("surpresa.distKm", { n: km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km) });
}

function duracao(min: number, t: (k: string, v?: Record<string, string | number>) => string) {
    if (min < 60) return t("surpresa.minutos", { n: min });
    const h = Math.floor(min / 60);
    const m = min % 60;
    return t("surpresa.horas", { h, m: m ? String(m).padStart(2, "0") : "" });
}

function CartaoParada({ p, ultima, pedida, onTrocar }: { p: ParadaSurpresa; ultima: boolean; pedida: boolean; onTrocar: () => void }) {
    const router = useRouter();
    const { t, language } = useI18n();
    const tx = useTx();
    const lugar = p.tipo === "parceiro" ? catalogo.place(p.lugarId) : undefined;
    const chaveFoto = p.foto ?? lugar?.photoKey; // o motor pode mandar sem foto: usa a do catálogo
    const foto = chaveFoto ? (/^https?:/.test(chaveFoto) ? { source: { uri: chaveFoto }, width: 1200, height: 900 } : catalogo.photo(chaveFoto)) : undefined;
    const cultura = p.tipo === "cultura";
    const preco = cultura ? (p.gratuito ? t("surpresa.gratis") : p.precoTexto) : p.preco ? money(p.preco, language) : null;
    const info = [distancia(p.distanciaM, t), duracao(p.duracaoMin, t), preco, cultura ? p.horarioTexto : null].filter(Boolean).join(" · ");
    const porQue = typeof p.porQue === "string" ? p.porQue : tx(p.porQue);
    const abrir = () => {
        if (p.tipo === "parceiro") router.push({ pathname: "/lugar/[id]", params: { id: p.lugarId } });
    };
    return (
        <View style={styles.parada}>
            <View style={styles.trilho}>
                <Text style={styles.hora}>{p.hora}</Text>
                <View style={[styles.bolinha, pedida && { backgroundColor: c.primary }]} />
                {!ultima ? <View style={styles.fio} /> : null}
            </View>
            <Pressable onPress={abrir} disabled={cultura} style={({ pressed }) => [styles.cartao, pressed && { borderColor: c.primary }]} accessibilityRole={cultura ? undefined : "button"}>
                <Photo colors={lugar?.colors ?? ["#3E5560", "#6F8790", "#A9B9BF"]} foto={foto} icon={lugar ? CATEGORY_ICON[lugar.category] : "library-outline"} height={cultura ? 150 : 132} radius={0} style={styles.foto} />
                <View style={styles.corpo}>
                    <Text style={styles.nome} numberOfLines={2}>
                        {p.nome}
                    </Text>
                    {info ? <Text style={styles.info}>{info}</Text> : null}
                    {porQue ? (
                        <Text style={styles.porQue} numberOfLines={2}>
                            {porQue}
                        </Text>
                    ) : null}
                    {cultura && p.conferirAntes ? <Text style={styles.conferir}>{t("surpresa.conferir")}</Text> : null}
                    {cultura ? (
                        <View style={styles.culturaAcoes}>
                            {p.lat != null && p.lng != null ? (
                                <Pressable onPress={() => abrirRota(p.lat as number, p.lng as number, p.nome)} style={styles.acaoCultura} accessibilityRole="button">
                                    <Ionicons name="navigate" size={13} color={c.primary} />
                                    <Text style={styles.acaoCulturaTexto}>{t("surpresa.comoChegar")}</Text>
                                </Pressable>
                            ) : null}
                            {p.link ? (
                                <Pressable onPress={() => Linking.openURL(p.link as string).catch(() => {})} style={styles.acaoCultura} accessibilityRole="link">
                                    <Ionicons name="open-outline" size={13} color={c.primary} />
                                    <Text style={styles.acaoCulturaTexto}>{t("surpresa.siteOficial")}</Text>
                                </Pressable>
                            ) : null}
                        </View>
                    ) : null}
                    <View style={styles.acoes}>
                        {pedida ? (
                            <View style={[styles.selo, { backgroundColor: "#E8F4EC" }]}>
                                <Ionicons name="checkmark-circle" size={12} color={c.success} />
                                <Text style={[styles.seloTexto, { color: c.success }]}>{t("surpresa.pedida")}</Text>
                            </View>
                        ) : p.selo ? (
                            <View style={[styles.selo, p.selo === "novidade" && styles.seloNovo, p.selo === "cultura" && styles.seloCultura]}>
                                <Ionicons name={SELO_ICONE[p.selo]} size={11} color={p.selo === "novidade" ? "#7A4F0E" : p.selo === "cultura" ? "#3F4A3A" : c.primaryDark} />
                                <Text style={[styles.seloTexto, p.selo === "novidade" && { color: "#7A4F0E" }, p.selo === "cultura" && { color: "#3F4A3A" }]}>{t(`surpresa.selos.${p.selo}`)}</Text>
                            </View>
                        ) : (
                            <View />
                        )}
                        {!pedida ? (
                            <Pressable onPress={onTrocar} hitSlop={10} style={styles.trocar} accessibilityRole="button" accessibilityLabel={`${t("surpresa.trocar")}: ${p.nome}`}>
                                <Ionicons name="refresh" size={14} color={c.primary} />
                                <Text style={styles.trocarTexto}>{t("surpresa.trocar")}</Text>
                            </Pressable>
                        ) : null}
                    </View>
                </View>
            </Pressable>
        </View>
    );
}

/** O sininho balançando, com brilhos, enquanto a saída é montada. */
function Preparando() {
    const { t } = useI18n();
    const balanco = useRef(new Animated.Value(0)).current;
    const brilho = useRef(new Animated.Value(0)).current;
    const [passo, setPasso] = useState(0);
    useEffect(() => {
        const a = Animated.loop(
            Animated.sequence([
                Animated.timing(balanco, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(balanco, { toValue: -1, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ]),
        );
        const b = Animated.loop(Animated.sequence([Animated.timing(brilho, { toValue: 1, duration: 800, useNativeDriver: true }), Animated.timing(brilho, { toValue: 0, duration: 800, useNativeDriver: true })]));
        a.start();
        b.start();
        const id = setInterval(() => setPasso((p) => (p + 1) % 4), 700);
        return () => {
            a.stop();
            b.stop();
            clearInterval(id);
        };
    }, [balanco, brilho]);
    const rot = balanco.interpolate({ inputRange: [-1, 1], outputRange: ["-10deg", "10deg"] });
    const brilhos = useMemo(
        () => [
            { top: -40, left: -50, s: 20, d: 0 },
            { top: -60, left: 150, s: 16, d: 0.5 },
            { top: 150, left: -30, s: 14, d: 0.3 },
            { top: 130, left: 170, s: 22, d: 0.8 },
        ],
        [],
    );
    return (
        <View style={styles.prep}>
            <View>
                {brilhos.map((b, i) => (
                    <Animated.View key={i} style={{ position: "absolute", top: b.top, left: b.left, opacity: brilho.interpolate({ inputRange: [0, 1], outputRange: b.d > 0.4 ? [1, 0.2] : [0.2, 1] }) }}>
                        <Ionicons name="sparkles" size={b.s} color={OURO} />
                    </Animated.View>
                ))}
                <View style={styles.halo2}>
                    <View style={styles.halo1}>
                        <Animated.View style={[styles.sinoGrande, { transform: [{ translateY: -6 }, { rotate: rot }, { translateY: 6 }] }]}>
                            <Sino size={78} color={MARINHO} strokeWidth={2} />
                        </Animated.View>
                    </View>
                </View>
            </View>
            <Text style={styles.prepTitulo}>{t("surpresa.preparando")}</Text>
            <Text style={styles.prepPasso}>{t(`surpresa.passo${passo + 1}`)}</Text>
            <View style={styles.pontinhos}>
                {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={[styles.pontinho, i <= passo && { backgroundColor: OURO, opacity: 1 }]} />
                ))}
            </View>
            <Text style={styles.prepNada}>{t("surpresa.nadaReservado")}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    prep: { flex: 1, backgroundColor: MARINHO, alignItems: "center", justifyContent: "center", padding: 30 },
    halo2: { width: 230, height: 230, borderRadius: 115, backgroundColor: "rgba(233,162,59,0.08)", alignItems: "center", justifyContent: "center" },
    halo1: { width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(233,162,59,0.18)", alignItems: "center", justifyContent: "center" },
    sinoGrande: { width: 150, height: 150, borderRadius: 75, backgroundColor: OURO, alignItems: "center", justifyContent: "center" },
    prepTitulo: { fontFamily: theme.font.title, color: "#fff", fontSize: 24, marginTop: 40, textAlign: "center" },
    prepPasso: { color: "rgba(255,255,255,0.9)", fontSize: 15, marginTop: 12, textAlign: "center", minHeight: 22 },
    pontinhos: { flexDirection: "row", gap: 8, marginTop: 22 },
    pontinho: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#fff", opacity: 0.35 },
    prepNada: { position: "absolute", bottom: 48, color: "rgba(255,255,255,0.8)", fontSize: 13 },

    topo: { backgroundColor: MARINHO, paddingHorizontal: 18, paddingBottom: 20, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
    topoLinha: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", paddingTop: 10, paddingRight: 36 },
    fechar: { position: "absolute", right: -4, top: 6, padding: 4 },
    tag: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: OURO, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    tagTexto: { color: MARINHO, fontWeight: "700", fontSize: 12 },
    ajuste: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,255,255,0.16)", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
    ajusteTexto: { color: "#fff", fontSize: 12, fontWeight: "600" },
    titulo: { fontFamily: theme.font.title, color: "#fff", fontSize: 24, lineHeight: 30, marginTop: 12 },
    convite: { flexDirection: "row", gap: 10, marginTop: 12 },
    conviteSino: { width: 30, height: 30, borderRadius: 15, backgroundColor: OURO, alignItems: "center", justifyContent: "center" },
    conviteTexto: { flex: 1, color: "rgba(255,255,255,0.95)", fontSize: 15, lineHeight: 21 },
    resumo: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    resumoItem: { color: "#fff", fontSize: 12.5, backgroundColor: "rgba(255,255,255,0.14)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, overflow: "hidden" },

    paradas: { paddingHorizontal: 14, paddingTop: 16 },
    parada: { flexDirection: "row", gap: 10 },
    trilho: { width: 44, alignItems: "center" },
    hora: { fontSize: 13, fontWeight: "700", color: c.primaryDark },
    bolinha: { width: 13, height: 13, borderRadius: 7, borderWidth: 3, borderColor: c.primary, backgroundColor: "#fff", marginTop: 5 },
    fio: { flex: 1, width: 2, backgroundColor: "#C9D6DB", marginVertical: 4 },
    cartao: { flex: 1, backgroundColor: "#fff", borderWidth: 1, borderColor: c.border, borderRadius: 18, overflow: "hidden", marginBottom: 14 },
    foto: { width: "100%" },
    corpo: { padding: 12, gap: 4 },
    nome: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    info: { fontSize: 13, color: c.text.secondary },
    porQue: { fontSize: 14, color: c.text.primary, lineHeight: 19 },
    conferir: { fontSize: 13, color: "#7A4F0E", fontWeight: "600" },
    culturaAcoes: { flexDirection: "row", gap: 8, marginTop: 4 },
    acaoCultura: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: c.primarySoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
    acaoCulturaTexto: { color: c.primaryDark, fontWeight: "700", fontSize: 12.5 },
    acoes: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
    selo: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.primarySoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
    seloNovo: { backgroundColor: c.sunSoft },
    seloCultura: { backgroundColor: "#EEF0EC", borderWidth: 1, borderColor: "#C9D0C3" },
    seloTexto: { fontSize: 11.5, fontWeight: "700", color: c.primaryDark },
    trocar: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 4 },
    trocarTexto: { color: c.primary, fontWeight: "700", fontSize: 13 },
    aviso: { textAlign: "center", color: c.text.secondary, fontSize: 13, marginBottom: 8 },

    outroJeito: { paddingHorizontal: 18, paddingTop: 8 },
    outroTitulo: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    outroDica: { fontSize: 13.5, color: c.text.secondary, marginTop: 2, marginBottom: 12 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1.5, borderColor: "#D7A65A", backgroundColor: c.sunSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
    chipOn: { backgroundColor: MARINHO, borderColor: MARINHO },
    chipDestaque: { borderColor: MARINHO, borderWidth: 2.5 },
    chipTexto: { color: MARROM, fontWeight: "600", fontSize: 13.5 },
    longe: { fontSize: 12.5, color: c.text.secondary, lineHeight: 18, marginTop: 14 },
    linkConcierge: { marginTop: 14, alignSelf: "flex-start", backgroundColor: c.primarySoft, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
    linkConciergeTexto: { color: c.primaryDark, fontWeight: "700" },

    rodape: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8, backgroundColor: "rgba(246,246,243,0.97)", borderTopWidth: 1, borderTopColor: c.border },
    quero: { height: 54, borderRadius: 27, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
    queroTexto: { color: "#fff", fontFamily: theme.font.title, fontSize: 17 },
    nota: { textAlign: "center", color: c.text.secondary, fontSize: 12, marginTop: 6, marginBottom: 4 },
});
