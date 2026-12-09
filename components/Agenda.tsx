/**
 * 🗓️ Agenda (aba de Reservas). Tela dividida:
 *  · em cima, a faixa da semana (seg a dom) com um pontinho nos dias com reserva e o dia de hoje marcado;
 *  · embaixo, a linha do tempo da semana, um bloco por dia, com os cartões das reservas.
 * As duas andam juntas: tocar num dia rola até ele; rolar a linha do tempo move a marca do dia.
 * Cada cartão traz o "a fazer" (sair a tempo, levar o QR), o aviso de horário apertado e "Traçar rota".
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { theme } from "@/constants/Theme";
import { Button, Card, Photo } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { useBookingsStore } from "@/stores/bookingsStore";
import { TAB_BAR_SPACE, onScrollHideTabBar } from "@/stores/tabBarStore";
import { afazeres, chaveDoDia, diasDaSemana, emQuanto, enderecoCurto, montarAgenda, temPontoConfirmado, textoEmQuanto, type ItemAgenda } from "@/services/agenda";
import { enderecoDaReserva, rotaDaReserva } from "@/services/abrirRota";
import { pedirPermissaoDosAvisos, permissaoDosAvisos, sincronizarAvisos, type PermissaoAvisos } from "@/services/avisos";

const c = theme.colors;
const FEITOS = "borai.agenda.feitos.v1";
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** onFaixa: onde a faixa da semana está na tela (y e altura), para o arrasto de troca de aba não valer em cima dela. */
export function Agenda({ destaque, onVerQr, onFaixa }: { destaque?: string; onVerQr: (bookingId: string) => void; onFaixa?: (r: { y: number; h: number }) => void }) {
    const faixaRef = useRef<View>(null);
    const { t, language: lang } = useI18n();
    const bookings = useBookingsStore((s) => s.bookings);
    const [agora, setAgora] = useState(() => new Date());
    // o relógio da contagem ("em 2h") anda de minuto em minuto
    useFocusEffect(
        useCallback(() => {
            setAgora(new Date());
            const id = setInterval(() => setAgora(new Date()), 60_000);
            return () => clearInterval(id);
        }, []),
    );
    const itens = useMemo(() => montarAgenda(bookings, (id) => catalogo.place(id)?.category, agora), [bookings, agora]);

    // a semana mostrada começa na de hoje, ou na da reserva em destaque (veio de um aviso)
    const alvo = itens.find((i) => i.b.id === destaque);
    const [base, setBase] = useState(() => alvo?.inicio ?? new Date());
    const dias = useMemo(() => diasDaSemana(base), [base]);
    const hojeKey = chaveDoDia(agora);
    const [diaSel, setDiaSel] = useState(() => (alvo ? alvo.dia : dias.some((d) => chaveDoDia(d) === hojeKey) ? hojeKey : chaveDoDia(dias[0])));
    const porDia = useMemo(() => {
        const m = new Map<string, ItemAgenda[]>();
        for (const i of itens) m.set(i.dia, [...(m.get(i.dia) ?? []), i]);
        return m;
    }, [itens]);
    const fimDaSemana = chaveDoDia(dias[6]);
    const depois = itens.find((i) => i.dia > fimDaSemana && (i.situacao === "proxima" || i.situacao === "futura"));

    // feitos do "a fazer" (guardados no aparelho)
    const [feitos, setFeitos] = useState<Record<string, true>>({});
    useEffect(() => {
        AsyncStorage.getItem(FEITOS)
            .then((s) => s && setFeitos(JSON.parse(s)))
            .catch(() => {});
    }, []);
    const marcar = (id: string) =>
        setFeitos((f) => {
            const n = { ...f };
            if (n[id]) delete n[id];
            else n[id] = true;
            AsyncStorage.setItem(FEITOS, JSON.stringify(n)).catch(() => {});
            return n;
        });

    // avisos: pergunta na hora certa, com o motivo; e deixa agendados os que valem
    const [permissao, setPermissao] = useState<PermissaoAvisos | null>(null);
    useEffect(() => {
        permissaoDosAvisos().then(setPermissao).catch(() => setPermissao("negada"));
    }, []);
    useEffect(() => {
        if (permissao === "permitida") sincronizarAvisos();
    }, [permissao, bookings]);
    const temConfirmada = itens.some((i) => i.b.status === "confirmada" && (i.situacao === "proxima" || i.situacao === "futura"));

    // ligação entre a faixa e a linha do tempo
    const scroll = useRef<ScrollView>(null);
    const ys = useRef<Record<string, number>>({});
    const rolandoAte = useRef<string | null>(null);
    const irPara = (key: string) => {
        setDiaSel(key);
        const y = ys.current[key];
        if (y === undefined) return;
        rolandoAte.current = key;
        scroll.current?.scrollTo({ y: Math.max(0, y - 4), animated: true });
        setTimeout(() => (rolandoAte.current = null), 450);
    };
    const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        onScrollHideTabBar(e);
        if (rolandoAte.current) return;
        // o dia que ocupa o terço de cima da lista é o dia marcado
        const y = e.nativeEvent.contentOffset.y + e.nativeEvent.layoutMeasurement.height / 3;
        let atual = chaveDoDia(dias[0]);
        for (const d of dias) {
            const k = chaveDoDia(d);
            if ((ys.current[k] ?? Infinity) <= y) atual = k;
        }
        if (atual !== diaSel) setDiaSel(atual);
    };
    // Abre no dia da reserva em destaque (veio de um aviso) ou no de hoje. Se o convite dos avisos
    // está no topo, fica no topo, para a pessoa ver o convite (só no aviso é que pula direto).
    const rolouInicio = useRef(false);
    const [medido, setMedido] = useState(false);
    const medir = (key: string) => (e: LayoutChangeEvent) => {
        ys.current[key] = e.nativeEvent.layout.y;
        if (!medido) setMedido(true);
    };
    useEffect(() => {
        if (rolouInicio.current || !medido || permissao === null) return;
        rolouInicio.current = true;
        const inicial = alvo ? alvo.dia : hojeKey;
        if (inicial === chaveDoDia(dias[0])) return;
        if (!alvo && permissao === "perguntar" && temConfirmada) return;
        setTimeout(() => irPara(inicial), 200);
    }, [medido, permissao]); // eslint-disable-line react-hooks/exhaustive-deps

    const trocarSemana = (delta: number) => {
        const n = new Date(dias[0]);
        n.setDate(n.getDate() + delta * 7);
        ys.current = {};
        setBase(n);
        const ks = diasDaSemana(n).map(chaveDoDia);
        setDiaSel(ks.includes(hojeKey) ? hojeKey : ks[0]);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };

    const mes = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(dias[3]);
    const fmtSemana = new Intl.DateTimeFormat(lang, { weekday: "narrow" });
    const fmtDia = new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short" });

    return (
        <View style={{ flex: 1 }}>
            {/* ── faixa da semana ── */}
            <View ref={faixaRef} style={styles.faixa} onLayout={() => faixaRef.current?.measureInWindow((_x, y, _w, h) => onFaixa?.({ y, h }))}>
                <View style={styles.faixaTopo}>
                    <Pressable onPress={() => trocarSemana(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("agenda.semanaAnterior")} style={styles.seta}>
                        <Ionicons name="chevron-back" size={18} color={c.primaryDark} />
                    </Pressable>
                    <Text style={styles.mes}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</Text>
                    <Pressable onPress={() => trocarSemana(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("agenda.proximaSemana")} style={styles.seta}>
                        <Ionicons name="chevron-forward" size={18} color={c.primaryDark} />
                    </Pressable>
                </View>
                <View style={styles.dias}>
                    {dias.map((d) => {
                        const k = chaveDoDia(d);
                        const doDia = porDia.get(k) ?? [];
                        const sel = k === diaSel;
                        const hoje = k === hojeKey;
                        return (
                            <Pressable key={k} onPress={() => irPara(k)} style={[styles.dia, sel && styles.diaSel, !sel && hoje && styles.diaHoje]} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={`${fmtDia.format(d)}, ${t("agenda.nReservas", { n: doDia.length })}`}>
                                <Text style={[styles.diaSemana, sel && { color: "#fff" }]}>{fmtSemana.format(d).toUpperCase()}</Text>
                                <Text style={[styles.diaNum, sel && { color: "#fff" }]}>{d.getDate()}</Text>
                                <View style={styles.pontos}>
                                    {doDia.slice(0, 3).map((i) => (
                                        <View key={i.b.id} style={[styles.ponto, { backgroundColor: sel ? "#fff" : i.situacao === "feita" || i.situacao === "passou" ? c.text.disabled : i.situacao === "proxima" ? c.sun : c.primary }]} />
                                    ))}
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            {/* ── linha do tempo da semana ── */}
            <ScrollView ref={scroll} style={{ marginBottom: -TAB_BAR_SPACE }} onScroll={aoRolar} scrollEventThrottle={32} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 40, paddingTop: 6 }}>
                {permissao === "perguntar" && temConfirmada ? (
                    <Card style={styles.avisoCard}>
                        <Ionicons name="notifications-outline" size={22} color={c.primary} />
                        <View style={{ flex: 1, gap: 8 }}>
                            <Text style={styles.avisoTitulo}>{t("agenda.avisosTitulo")}</Text>
                            <Text style={styles.avisoTexto}>{t("agenda.avisosTexto")}</Text>
                            <Button compact label={t("agenda.avisosBotao")} icon="notifications" onPress={async () => setPermissao((await pedirPermissaoDosAvisos()) ? "permitida" : await permissaoDosAvisos())} style={{ alignSelf: "flex-start" }} />
                        </View>
                    </Card>
                ) : permissao === "permitida" && temConfirmada ? (
                    <View style={styles.avisoLinha}>
                        <Ionicons name="notifications" size={14} color={c.success} />
                        <Text style={styles.avisoLinhaTexto}>{t("agenda.avisosLigados")}</Text>
                    </View>
                ) : permissao === "negada" && temConfirmada ? (
                    <View style={styles.avisoLinha}>
                        <Ionicons name="notifications-off-outline" size={14} color={c.text.secondary} />
                        <Text style={styles.avisoLinhaTexto}>{t("agenda.avisosNegados")}</Text>
                    </View>
                ) : null}

                {dias.map((d) => {
                    const k = chaveDoDia(d);
                    const doDia = porDia.get(k) ?? [];
                    const rotulo = k === hojeKey ? t("comum.hoje") : k === chaveDoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1)) ? t("comum.amanha") : "";
                    return (
                        <View key={k} onLayout={medir(k)} style={styles.bloco}>
                            <Text style={[styles.blocoTitulo, k === hojeKey && { color: c.primary }]}>
                                {rotulo ? `${rotulo.charAt(0).toUpperCase() + rotulo.slice(1)} · ` : ""}
                                {fmtDia.format(d)}
                            </Text>
                            {doDia.length ? (
                                doDia.map((i) => <Cartao key={i.b.id} i={i} agora={agora} feitos={feitos} marcar={marcar} destaque={i.b.id === destaque} onVerQr={onVerQr} />)
                            ) : (
                                <View style={styles.livre}>
                                    <View style={styles.livreTraco} />
                                    <Text style={styles.livreTexto}>{t("agenda.livre")}</Text>
                                </View>
                            )}
                        </View>
                    );
                })}

                {depois?.inicio ? (
                    <Pressable onPress={() => { setBase(depois.inicio!); ys.current = {}; setDiaSel(depois.dia); scroll.current?.scrollTo({ y: 0, animated: false }); }} style={styles.depois} accessibilityRole="button">
                        <Ionicons name="arrow-forward-circle-outline" size={18} color={c.primary} />
                        <Text style={styles.depoisTexto}>
                            {t("agenda.proximaDepois", { lugar: catalogo.place(depois.b.placeId)?.name ?? "", quando: fmtDia.format(depois.inicio) })}
                        </Text>
                    </Pressable>
                ) : null}
            </ScrollView>
        </View>
    );
}

function Cartao({ i, agora, feitos, marcar, destaque, onVerQr }: { i: ItemAgenda; agora: Date; feitos: Record<string, true>; marcar: (id: string) => void; destaque: boolean; onVerQr: (id: string) => void }) {
    const { t } = useI18n();
    const place = catalogo.place(i.b.placeId);
    const [semPonto, setSemPonto] = useState(false);
    if (!place) return null;
    const apagado = i.situacao === "feita" || i.situacao === "passou";
    const proxima = i.situacao === "proxima";
    const falta = proxima && i.inicio ? emQuanto(i.inicio, agora) : null;
    const q = falta ? textoEmQuanto(falta.min) : null;
    const e = enderecoDaReserva(i.b);
    const temPonto = temPontoConfirmado(e);
    const tarefas = afazeres(i, place.category);
    const outro = i.choque ? catalogo.place(i.choque.com)?.name ?? "" : "";
    return (
        <View style={styles.linha}>
            {/* trilho com a hora */}
            <View style={styles.trilho}>
                <Text style={[styles.hora, apagado && { color: c.text.disabled }, proxima && { color: c.primaryDark }]}>{i.inicio ? hhmm(i.inicio) : "—"}</Text>
                <View style={[styles.no, apagado ? styles.noFeito : proxima ? styles.noProxima : null]}>
                    {i.situacao === "feita" ? <Ionicons name="checkmark" size={10} color="#fff" /> : null}
                </View>
                <View style={styles.trilhoLinha} />
            </View>

            <Card style={[styles.cartao, apagado && styles.cartaoApagado, proxima && styles.cartaoProxima, destaque && styles.cartaoDestaque]}>
                <View style={styles.cartaoTopo}>
                    <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={46} radius={12} style={[styles.thumb, apagado && { opacity: 0.55 }]} />
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.nome, apagado && { color: c.text.secondary }]} numberOfLines={2}>{place.name}</Text>
                        <Text style={styles.sub} numberOfLines={2}>
                            {i.b.pontoDeEncontro ? `${t("agenda.pontoDeEncontro")}: ` : ""}
                            {enderecoCurto(e) || place.city}
                        </Text>
                        <Text style={styles.sub}>{i.b.people === 1 ? t("comum.pessoa") : t("comum.pessoas", { n: i.b.people })}</Text>
                    </View>
                    {i.situacao === "feita" ? (
                        <View style={[styles.pill, { backgroundColor: "#EEEEEA" }]}>
                            <Ionicons name="checkmark-circle" size={13} color={c.text.secondary} />
                            <Text style={[styles.pillTexto, { color: c.text.secondary }]}>{t("agenda.feito")}</Text>
                        </View>
                    ) : i.situacao === "passou" ? (
                        <View style={[styles.pill, { backgroundColor: "#EEEEEA" }]}>
                            <Text style={[styles.pillTexto, { color: c.text.secondary }]}>{t("agenda.passou")}</Text>
                        </View>
                    ) : q ? (
                        <View style={[styles.pill, { backgroundColor: c.sunSoft }]}>
                            <Ionicons name="time-outline" size={13} color="#7A4F0E" />
                            <Text style={[styles.pillTexto, { color: "#7A4F0E" }]}>{t(`agenda.em.${q.chave}`, { h: q.h, m: q.m })}</Text>
                        </View>
                    ) : i.b.status === "aguardando" ? (
                        <View style={[styles.pill, { backgroundColor: c.sunSoft }]}>
                            <Text style={[styles.pillTexto, { color: "#7A4F0E" }]}>{t("reservas.aguardando")}</Text>
                        </View>
                    ) : null}
                </View>

                {i.choque ? (
                    <View style={styles.choque} accessibilityRole="alert">
                        <Ionicons name="warning-outline" size={15} color="#8A1C14" />
                        <Text style={styles.choqueTexto}>{t(i.choque.tipo === "bate" ? "agenda.bate" : "agenda.apertado", { lugar: outro })}</Text>
                    </View>
                ) : null}

                {tarefas.length ? (
                    <View style={styles.tarefas}>
                        {tarefas.map((a) => {
                            const ok = !!feitos[a.id];
                            return (
                                <Pressable key={a.id} onPress={() => marcar(a.id)} style={styles.tarefa} accessibilityRole="checkbox" accessibilityState={{ checked: ok }}>
                                    <View style={[styles.caixa, ok && styles.caixaOk]}>{ok ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}</View>
                                    <Text style={[styles.tarefaTexto, ok && styles.tarefaFeita]}>{t(`agenda.afazer.${a.chave}`, { hora: a.hora ?? "" })}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                ) : null}

                {!apagado ? (
                    <View style={styles.botoes}>
                        {temPonto ? (
                            <Button compact label={t("avisos.tracarRota")} icon="navigate" onPress={async () => setSemPonto(!(await rotaDaReserva(i.b)))} />
                        ) : null}
                        {i.b.status === "confirmada" ? <Button compact variant="suave" label={t("agenda.verQr")} icon="qr-code-outline" onPress={() => onVerQr(i.b.id)} /> : null}
                    </View>
                ) : null}
                {!apagado && (!temPonto || semPonto) ? <Text style={styles.semPonto}>{t("agenda.semPonto")}</Text> : null}
            </Card>
        </View>
    );
}

const styles = StyleSheet.create({
    faixa: { backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 10, marginBottom: 8 },
    faixaTopo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
    seta: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    mes: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    dias: { flexDirection: "row", justifyContent: "space-between" },
    dia: { flex: 1, alignItems: "center", paddingVertical: 6, marginHorizontal: 2, borderRadius: 12, gap: 1 },
    diaSel: { backgroundColor: c.primary },
    diaHoje: { borderWidth: 1.5, borderColor: c.sun },
    diaSemana: { fontSize: 11, fontWeight: "700", color: c.text.secondary },
    diaNum: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    pontos: { flexDirection: "row", gap: 3, height: 6, marginTop: 1 },
    ponto: { width: 6, height: 6, borderRadius: 3 },
    avisoCard: { flexDirection: "row", gap: 12, padding: 14, marginBottom: 10, borderColor: c.primary, borderWidth: 1 },
    avisoTitulo: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    avisoTexto: { fontSize: 13.5, lineHeight: 19, color: c.text.secondary },
    avisoLinha: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6, paddingHorizontal: 2 },
    avisoLinhaTexto: { fontSize: 12.5, color: c.text.secondary, flex: 1 },
    bloco: { marginBottom: 10 },
    blocoTitulo: { fontFamily: theme.font.title, fontSize: 14, color: c.text.primary, marginBottom: 8, marginTop: 4 },
    livre: { flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 18, paddingVertical: 4 },
    livreTraco: { width: 2, height: 18, backgroundColor: c.border, borderRadius: 1 },
    livreTexto: { fontSize: 13, color: c.text.secondary },
    linha: { flexDirection: "row", gap: 8, marginBottom: 10 },
    trilho: { width: 46, alignItems: "center" },
    hora: { fontFamily: theme.font.title, fontSize: 13, color: c.text.primary, marginTop: 12 },
    no: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.primary, backgroundColor: c.surface, marginTop: 6, alignItems: "center", justifyContent: "center" },
    noFeito: { borderColor: c.text.disabled, backgroundColor: c.text.disabled },
    noProxima: { borderColor: c.sun, backgroundColor: c.sun },
    trilhoLinha: { flex: 1, width: 2, backgroundColor: c.border, marginTop: 4, borderRadius: 1 },
    cartao: { flex: 1, padding: 12, gap: 10 },
    cartaoApagado: { backgroundColor: "#FAFAF8", borderColor: c.border },
    cartaoProxima: { borderColor: c.sun, borderWidth: 1.5 },
    cartaoDestaque: { borderColor: c.primary, borderWidth: 2 },
    cartaoTopo: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
    thumb: { width: 46 },
    nome: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary, lineHeight: 20 },
    sub: { fontSize: 12.5, color: c.text.secondary, lineHeight: 17 },
    pill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
    pillTexto: { fontSize: 12, fontWeight: "700" },
    choque: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#FDECEA", padding: 8, borderRadius: 10 },
    choqueTexto: { flex: 1, fontSize: 12.5, color: "#8A1C14", lineHeight: 17 },
    tarefas: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 },
    tarefa: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 28 },
    caixa: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: c.text.disabled, alignItems: "center", justifyContent: "center" },
    caixaOk: { backgroundColor: c.success, borderColor: c.success },
    tarefaTexto: { fontSize: 14, color: c.text.primary, flex: 1 },
    tarefaFeita: { color: c.text.secondary, textDecorationLine: "line-through" },
    botoes: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    semPonto: { fontSize: 12, color: c.text.secondary, lineHeight: 17 },
    depois: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.primarySoft, marginTop: 4 },
    depoisTexto: { flex: 1, fontSize: 13.5, color: c.primaryDark, fontWeight: "600" },
});
