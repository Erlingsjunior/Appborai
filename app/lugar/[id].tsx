/**
 * 4 · Página do parceiro (vale para todo tipo de lugar), no jeito de rede social:
 * galeria, quem recebe falando de si e do lugar, o que oferece com preços "a partir de",
 * o que inclui, horários, acessibilidade, idiomas, onde fica (aproximado), selos e comentários
 * de quem teve o QR Code lido. Mesmo formato da `Pagina` do app Boraí Parceiro.
 * Descontos do lugar: um toque guarda na carteira (Perfil › Meus descontos), com o QR para o caixa.
 * A reserva vai como pedido ao lugar ("aguardando" até ele aceitar).
 */
import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NotaDoLugar } from "@/components/Estrelas";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Avatar, Button, Card, Chip, DemoBadge, FirstHere, Photo, Stars } from "@/components/UI";
import { MoreIdeas, NextIdea } from "@/components/NextIdea";
import { Gallery } from "@/components/Gallery";
import { catalogo } from "@/services/catalogo";
import { useMotorStore } from "@/stores/motorStore";
import { idDaDemonstracao } from "@/services/idDemonstracao";
import { Coracao } from "@/components/Coracao";
import { pontosDoParceiroDemo } from "@/services/pontuacao";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import type { Booking, Place } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";
import { money, useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import { useBookingsStore } from "@/stores/bookingsStore";
import { CartaoDesconto } from "@/components/CartaoDesconto";
import { unidadeDoPreco } from "@/services/concierge/panorama";
import { CartaoDoQr } from "@/components/CartaoDoQr";
import { linhaDoTipo } from "@/services/tipoDoLugar";
import { codigoValido } from "@/services/qr";
import { horarioValido, horariosParaReservar } from "@/services/horarios";
import { textoDistancia } from "@/services/perto";

const c = theme.colors;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function BookingSheet({ place, open, onClose }: { place: Place; open: boolean; onClose: () => void }) {
    const { t, language } = useI18n();
    const router = useRouter();
    const add = useBookingsStore((s) => s.add);
    const [day, setDay] = useState<Booking["dayLabelKey"]>("hoje");
    // parceiro sem horários publicados: horários comuns (o lugar confirma ou sugere outro)
    const horarios = horariosParaReservar(place);
    const [slot, setSlot] = useState<string | undefined>(place.slots.length ? horarios[0] : undefined);
    const [people, setPeople] = useState(2);
    // Só o preço por pessoa multiplica pelas pessoas (noite, trecho e hora, não).
    const total = place.priceFrom * (unidadeDoPreco(place.category) === "pessoa" ? people : 1);

    const confirm = () => {
        if (!horarioValido(slot)) return;
        add({
            placeId: place.id,
            dayLabelKey: day,
            dateLabel: day === "data" ? "20/12" : undefined,
            time: slot,
            people,
        });
        onClose();
        router.push("/reservas");
    };

    return (
        <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalRoot}>
                <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t("comum.voltar")} />
                <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheet} bounces={false}>
                    <View style={styles.grip} />
                    <Text style={styles.sheetTitle}>{t("reservar.titulo", { lugar: place.name })}</Text>

                    <Text style={styles.sheetLabel}>{t("reservar.dia")}</Text>
                    <View style={styles.row}>
                        {(["hoje", "amanha", "data"] as const).map((d) => (
                            <Chip
                                key={d}
                                label={d === "data" ? "20/12" : cap(t(d === "hoje" ? "comum.hoje" : "comum.amanha"))}
                                selected={day === d}
                                onPress={() => setDay(d)}
                            />
                        ))}
                    </View>

                    <Text style={styles.sheetLabel}>{t("reservar.horario")}</Text>
                    <View style={styles.row}>
                        {horarios.map((s) => (
                            <Chip key={s} label={s} selected={slot === s} onPress={() => setSlot(s)} />
                        ))}
                    </View>

                    <Text style={styles.sheetLabel}>{t("reservar.pessoas")}</Text>
                    <View style={styles.counter}>
                        <Pressable
                            onPress={() => setPeople((n) => Math.max(1, n - 1))}
                            style={styles.counterBtn}
                            accessibilityRole="button"
                            accessibilityLabel="-"
                        >
                            <Ionicons name="remove" size={20} color={c.primary} />
                        </Pressable>
                        <Text style={styles.counterNum}>{people}</Text>
                        <Pressable
                            onPress={() => setPeople((n) => Math.min(12, n + 1))}
                            style={styles.counterBtn}
                            accessibilityRole="button"
                            accessibilityLabel="+"
                        >
                            <Ionicons name="add" size={20} color={c.primary} />
                        </Pressable>
                    </View>

                    <View style={styles.estimate}>
                        <Text style={styles.estimateText}>
                            {t(place.category === "hospedagem" ? "reservar.estimativaNoite" : "reservar.estimativa", { valor: money(total, language) })}
                        </Text>
                        <Text style={styles.estimateFree}>{t("reservas.semCobranca")}</Text>
                    </View>

                    {!horarioValido(slot) ? <Text style={styles.estimateFree}>{t("reservar.escolhaHorario")}</Text> : null}
                    <Button label={t("reservar.confirmar")} icon="checkmark-circle" onPress={confirm} disabled={!horarioValido(slot)} />
                </ScrollView>
            </View>
        </Modal>
    );
}

export default function Lugar() {
    const { id: idPedido, qr, qrDesconto, reservar } = useLocalSearchParams<{ id: string; qr?: string; qrDesconto?: string; reservar?: string }>();
    const id = idDaDemonstracao(idPedido, catalogo.demo, (x) => catalogo.place(x)?.origem !== "motor" && catalogo.place(x) !== undefined);
    // parceiro de verdade: a página completa (fotos, descontos, comentários) vem do motor
    useMotorStore((s) => s.paginas[id ?? ""]);
    useEffect(() => {
        const p = id ? catalogo.place(id) : undefined;
        if (id && (!p || p.origem === "motor")) useMotorStore.getState().carregarLugar(id);
    }, [id]);
    const place = catalogo.place(id);
    const router = useRouter();
    const { t, language } = useI18n();
    const tx = useTx();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const [sheet, setSheet] = useState(false);
    const [allReviews, setAllReviews] = useState(false);
    // o vídeo do topo só toca com o topo à vista e a tela em foco (abriu outra tela por cima: para)
    const [topoAVista, setTopoAVista] = useState(true);
    const emFoco = useIsFocused();
    // lugar de exemplo do motor: dá para ver, não dá para reservar
    const reservavel = place?.reservavel !== false;
    // veio do "Quero esse" da saída surpresa: abre direto o pedido de reserva (a pessoa ainda confere e confirma)
    useEffect(() => {
        if (reservar === "1" && place && reservavel) setSheet(true);
    }, [reservar, place?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const back = () => (router.canGoBack() ? router.back() : router.replace("/inicio"));

    if (!place) {
        return (
            <SafeAreaView style={[styles.safe, { padding: 16, gap: 16 }]}>
                <Pressable
                    onPress={back}
                    style={[styles.round, { borderWidth: 1, borderColor: c.border }]}
                    accessibilityRole="button"
                    accessibilityLabel={t("comum.voltar")}
                >
                    <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                </Pressable>
                <FirstHere
                    icon="compass-outline"
                    title={t("vazio.lugarTitulo")}
                    text={t("vazio.lugarTexto")}
                    action={t("inicio.verTodos")}
                    onAction={() => router.replace("/explorar")}
                />
                <NextIdea />
            </SafeAreaView>
        );
    }

    const pagina = catalogo.pagina(place);
    const celebrations = pagina.comentarios;
    const advice = place.reviews.filter((r) => r.kind === "conselho");
    const answered = advice.filter((r) => r.ownerReplied).length;
    const ownerReply = catalogo.ownerReply(place);
    const shown = allReviews ? celebrations : celebrations.slice(0, 3);
    const porNoite = place.category === "hospedagem";
    const unidade = t(`concierge.opcoes.${({ noite: "porNoite", pessoa: "porPessoa", trecho: "porTrecho", hora: "porHora" } as const)[unidadeDoPreco(place.category)]}`);
    const local = pagina.localAproximado;
    const descontos = catalogo.descontos(place);

    const askConcierge = () => {
        greet();
        send(t("lugar.pedidoConcierge", { lugar: place.name }));
        router.push("/concierge");
    };

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ScrollView contentContainerStyle={{ paddingBottom: 24 }} onScroll={(e) => setTopoAVista(e.nativeEvent.contentOffset.y < 140)} scrollEventThrottle={64}>
                <Gallery sources={catalogo.gallery(place)} videos={catalogo.videos(place)} tocar={topoAVista && emFoco} colors={place.colors} icon={CATEGORY_ICON[place.category]} height={280}>
                    <SafeAreaView edges={["top"]} style={styles.topBar}>
                        <Pressable onPress={back} style={styles.round} accessibilityRole="button" accessibilityLabel={t("comum.voltar")}>
                            <Ionicons name="chevron-back" size={22} color={c.text.primary} />
                        </Pressable>
                        <Coracao lugarId={place.id} nome={place.name} size={20} style={styles.round} />
                    </SafeAreaView>
                </Gallery>

                <View style={styles.body}>
                    {/* chegou pelo QR do Boraí colado aqui, e o QR tem desconto */}
                    {codigoValido(qr) && qrDesconto ? (
                        <View style={{ marginBottom: 14 }}>
                            <CartaoDoQr codigo={qr} titulo={qrDesconto} />
                        </View>
                    ) : null}
                    {place.origem !== "motor" ? <DemoBadge style={{ marginBottom: 6 }} /> : place.exemplo ? <DemoBadge style={{ marginBottom: 6 }} texto={t("lugar.exemplo")} /> : null}
                    <Text style={styles.name}>{place.name}</Text>
                    <Text style={styles.kind}>
                        {linhaDoTipo(place, t, typeof place.pertoKm === "number" ? textoDistancia(place.pertoKm, language) : "")}
                    </Text>
                    <NotaDoLugar lugar={place} />

                    {pagina.verificado || pagina.respondeRapido ? (
                        <View style={styles.selos}>
                            {/* O selo só aparece quando a equipe do Boraí marcou o parceiro como verificado. */}
                            {pagina.verificado ? (
                                <View style={[styles.selo, { backgroundColor: c.sunSoft }]}>
                                    <Ionicons name="shield-checkmark" size={14} color="#8A5A12" />
                                    <Text style={[styles.seloText, { color: "#7A4F0E" }]}>{t("pagina.parceiroVerificado")}</Text>
                                </View>
                            ) : null}
                            {pagina.respondeRapido ? (
                                <View style={[styles.selo, { backgroundColor: "#E7F4EC" }]}>
                                    <Ionicons name="flash" size={14} color={c.success} />
                                    <Text style={[styles.seloText, { color: c.success }]}>{t("panorama.respondeRapido")}</Text>
                                </View>
                            ) : null}
                        </View>
                    ) : null}

                    {/* Pontuação Boraí: nota, rapidez para responder e visitas comprovadas pelo QR (0 a 100) */}
                    {(() => {
                        // O número vem do motor (a conta é só dele); na demonstração, um número fixo.
                        const pts = place.origem === "motor" ? place.pontos : pontosDoParceiroDemo(place.id);
                        if (typeof pts !== "number") return null;
                        return (
                            <View style={styles.pontuacao} accessibilityLabel={`${t("pontuacao.parceiro")}: ${pts}/100`}>
                                <Ionicons name="ribbon" size={18} color="#7A4F0E" />
                                <View style={{ flex: 1, gap: 4 }}>
                                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                                        <Text style={styles.pontuacaoTitulo}>{t("pontuacao.parceiro")}</Text>
                                        <Text style={styles.pontuacaoNum}>{pts}/100</Text>
                                    </View>
                                    <View style={styles.pontuacaoBarra}>
                                        <View style={[styles.pontuacaoCheia, { width: `${pts}%` }]} />
                                    </View>
                                    <Text style={styles.pontuacaoDica}>{t("pontuacao.parceiroDica")}</Text>
                                </View>
                            </View>
                        );
                    })()}

                    <View style={styles.stats}>
                        <View style={styles.stat}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                                <Ionicons name="star" size={16} color={c.sun} />
                                <Text style={styles.statNum}>{place.rating.toLocaleString(language, { minimumFractionDigits: 1 })}</Text>
                            </View>
                            <Text style={styles.statLabel}>{t("lugar.nota")}</Text>
                        </View>
                        <View style={styles.statDiv} />
                        <View style={styles.stat}>
                            <Text style={styles.statNum}>{place.visits}</Text>
                            <Text style={styles.statLabel}>{t("lugar.visitasComprovadas")}</Text>
                        </View>
                        <View style={styles.statDiv} />
                        {pagina.tempoRespostaMin != null ? (
                            <View style={styles.stat}>
                                <Text style={styles.statNum}>{t("pagina.respondeEm", { n: pagina.tempoRespostaMin })}</Text>
                                <Text style={styles.statLabel}>{t("pagina.paraResponder")}</Text>
                            </View>
                        ) : (
                            <View style={styles.stat}>
                                <Text style={styles.statNum}>{money(place.priceFrom, language)}</Text>
                                <Text style={styles.statLabel}>{t(porNoite ? "lugar.aPartirNoite" : "lugar.aPartir")}</Text>
                            </View>
                        )}
                    </View>

                    <Text style={styles.desc}>{tx(place.description)}</Text>
                    <View style={styles.live}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>{tx(place.now)}</Text>
                    </View>

                    {descontos.length ? (
                        <>
                            <Text style={styles.section}>{t("descontos.secao")}</Text>
                            <View style={{ gap: 10 }}>
                                {descontos.map((d, i) => (
                                    <CartaoDesconto key={d.id} desconto={d} lugar={place} destaque={i === 0} />
                                ))}
                            </View>
                        </>
                    ) : null}

                    {pagina.anfitriao ? (
                        <>
                            <Text style={styles.section}>{t("pagina.quemRecebe")}</Text>
                            <Card style={{ padding: 14, gap: 10 }}>
                                <View style={styles.who}>
                                    {/* Sem foto de pessoa: só a inicial. */}
                                    <Avatar name={pagina.anfitriao.nome} size={42} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.whoName}>{pagina.anfitriao.nome}</Text>
                                        {pagina.anfitriao.desde ? <Text style={styles.whoWhen}>{t("pagina.desde", { ano: pagina.anfitriao.desde.slice(0, 4) })}</Text> : null}
                                    </View>
                                </View>
                                <Text style={styles.quote}>{tx(pagina.anfitriao.texto)}</Text>
                            </Card>
                        </>
                    ) : null}

                    {place.menu.length ? (
                        <>
                            <Text style={styles.section}>{t("pagina.oferece")}</Text>
                            <Card style={{ paddingHorizontal: 14 }}>
                                {place.menu.map((m, i) => (
                                    <View key={m.name.pt} style={[styles.menuRow, i > 0 && styles.menuLine]}>
                                        <Text style={styles.menuName}>{tx(m.name)}</Text>
                                        <View style={{ alignItems: "flex-end" }}>
                                            <Text style={styles.menuDe}>{t("pagina.aPartirDe")}</Text>
                                            <Text style={styles.menuPrice}>{money(m.price, language)}</Text>
                                        </View>
                                    </View>
                                ))}
                            </Card>
                        </>
                    ) : null}

                    {pagina.inclui.length ? (
                        <>
                            <Text style={styles.section}>{t("pagina.inclui")}</Text>
                            <View style={styles.tags}>
                                {pagina.inclui.map((x) => (
                                    <Chip key={x.pt} label={tx(x)} icon="checkmark" />
                                ))}
                                {place.tags.map((tag) => (
                                    <Chip key={tag.pt} label={tx(tag)} />
                                ))}
                            </View>
                        </>
                    ) : null}

                    <View style={styles.infos}>
                        <View style={styles.info}>
                            <Ionicons name="time-outline" size={18} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.infoTitulo}>{t("pagina.horarios")}</Text>
                                <Text style={styles.infoTexto}>{place.opens === "00:00" && place.closes >= "23:59" ? t("pagina.diaTodo") : t("pagina.todosOsDias", { de: place.opens, ate: place.closes })}</Text>
                            </View>
                        </View>
                        <View style={styles.info}>
                            <Ionicons name="accessibility-outline" size={18} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.infoTitulo}>{t("pagina.acessibilidade")}</Text>
                                <Text style={styles.infoTexto}>{pagina.acessibilidade ? tx(pagina.acessibilidade) : t("pagina.acessibilidadePergunte")}</Text>
                            </View>
                        </View>
                        <View style={styles.info}>
                            <Ionicons name="chatbubbles-outline" size={18} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.infoTitulo}>{t("pagina.idiomas")}</Text>
                                <Text style={styles.infoTexto}>{pagina.idiomas.map((l) => t(`pagina.idioma.${l}`)).join(", ")}</Text>
                            </View>
                        </View>
                        <View style={styles.info}>
                            <Ionicons name="location-outline" size={18} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.infoTitulo}>{t("pagina.ondeFica")}</Text>
                                <Text style={styles.infoTexto}>{[local.bairro, local.cidade, t(`regioes.${local.regiao}`)].filter(Boolean).join(" · ")}</Text>
                                <Text style={styles.infoDica}>{t("pagina.enderecoNaReserva")}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.section}>{t("pagina.comentarios")}</Text>
                    <View style={[styles.verified, { marginTop: 0, marginBottom: 10 }]}>
                        <Ionicons name="shield-checkmark" size={16} color="#8A5A12" />
                        <Text style={styles.verifiedText}>{t("lugar.soQuemVisitou")}</Text>
                    </View>
                    {shown.length ? (
                        <View style={{ gap: 10 }}>
                            {shown.map((r) => (
                                <Card key={r.id} style={{ padding: 14, gap: 8 }}>
                                    <View style={styles.who}>
                                        <Avatar name={r.nome} size={34} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.whoName}>{r.nome}</Text>
                                            <Text style={styles.whoWhen}>{r.monthsAgo === 0 ? t("lugar.esteMes") : t("lugar.mesesAtras", { n: r.monthsAgo })}</Text>
                                        </View>
                                        <Stars value={r.nota} size={13} />
                                    </View>
                                    <Text style={styles.quote}>“{tx(r.texto)}”</Text>
                                    <View style={styles.qrLinha}>
                                        <Ionicons name="qr-code-outline" size={12} color="#8A5A12" />
                                        <Text style={styles.qrLinhaText}>{t("pagina.visitaPeloQr")}</Text>
                                    </View>
                                </Card>
                            ))}
                            {celebrations.length > 3 && !allReviews ? (
                                <Button compact variant="contorno" label={t("lugar.verTodas", { n: celebrations.length })} onPress={() => setAllReviews(true)} style={{ alignSelf: "center", paddingHorizontal: 20 }} />
                            ) : null}
                        </View>
                    ) : (
                        <FirstHere icon="sparkles-outline" title={t("vazio.celebracaoTitulo")} text={t("vazio.celebracaoTexto")} />
                    )}

                    {/* Espaço das críticas: hoje a nota baixa vai só ao dono, como conselho (decisão do Erling pendente). */}
                    <Card style={{ padding: 14, gap: 6, marginTop: 10, backgroundColor: c.primaryMist }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                            <Ionicons name="chatbubble-ellipses" size={16} color={c.primary} />
                            <Text style={[styles.whoName, { color: c.primaryDark, flex: 1 }]}>
                                {advice.length ? t("lugar.conselhos", { n: answered, total: advice.length }) : t("pagina.criticas")}
                            </Text>
                        </View>
                        {advice.length ? <Text style={styles.infoDica}>{t("pagina.criticas")}</Text> : null}
                        {ownerReply ? (
                            <Text style={styles.quote}>
                                “{tx(ownerReply)}” · {t("lugar.dono")}
                            </Text>
                        ) : null}
                    </Card>

                    <View style={styles.cta}>
                        <Sino size={24} color={c.primary} />
                        <Text style={styles.ctaTitle}>{t("lugar.ctaTitulo")}</Text>
                        <Button compact label={t("lugar.ctaBotao")} onPress={askConcierge} style={{ paddingHorizontal: 20 }} />
                        {reservavel ? (
                            <Pressable onPress={() => setSheet(true)} accessibilityRole="button" style={styles.ctaLink} hitSlop={8}>
                                <Ionicons name="time-outline" size={16} color={c.primary} />
                                <Text style={styles.ctaLinkText}>{t("lugar.verHorarios")}</Text>
                            </Pressable>
                        ) : (
                            <Text style={[styles.infoDica, { textAlign: "center" }]}>{t("lugar.exemploSemReserva")}</Text>
                        )}
                    </View>

                    <View style={{ marginTop: 26 }}>
                        <MoreIdeas after={place} />
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.footLabel} numberOfLines={1}>
                        {t("lugar.aPartirCurto")}
                    </Text>
                    <Text style={styles.footPrice}>
                        {money(place.priceFrom, language)}
                        <Text style={styles.footUn}> {unidade}</Text>
                    </Text>
                </View>
                {reservavel ? (
                    <Pressable
                        onPress={() => setSheet(true)}
                        style={({ pressed }) => [styles.footRound, pressed && { backgroundColor: "#D6EAF0" }]}
                        accessibilityRole="button"
                        accessibilityLabel={t("lugar.verHorarios")}
                    >
                        <Ionicons name="calendar-outline" size={20} color={c.primary} />
                    </Pressable>
                ) : null}
                <Button compact label={t("pagina.pedirConcierge")} onPress={askConcierge} style={{ paddingHorizontal: 18 }} />
            </View>
            {reservavel ? <BookingSheet place={place} open={sheet} onClose={() => setSheet(false)} /> : null}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topBar: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        flexDirection: "row",
        justifyContent: "space-between",
        padding: 16,
    },
    round: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: "rgba(255,255,255,0.92)",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 8,
    },
    body: {
        padding: 16,
        marginTop: -18,
        backgroundColor: c.background,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
    },
    name: {
        fontFamily: theme.font.title,
        fontSize: theme.size.screenTitle,
        color: c.text.primary,
        letterSpacing: -0.3,
    },
    kind: { fontSize: 14, color: c.text.secondary, marginTop: 2 },
    desc: { fontSize: 15, color: c.text.primary, lineHeight: 22, marginTop: 10 },
    stats: {
        flexDirection: "row",
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: theme.borderRadius.lg,
        paddingVertical: 14,
        marginTop: 16,
    },
    stat: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 4 },
    statNum: {
        fontFamily: theme.font.title,
        fontSize: 17,
        color: c.text.primary,
        textAlign: "center",
    },
    statLabel: { fontSize: 12, color: c.text.secondary, textAlign: "center" },
    statDiv: { width: 1, backgroundColor: c.border },
    live: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
    liveText: { color: c.success, fontWeight: "600", fontSize: 14, flex: 1 },
    pontuacao: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.sunSoft, borderRadius: 14, padding: 12, marginTop: 12 },
    pontuacaoTitulo: { fontWeight: "700", fontSize: 14, color: "#7A4F0E" },
    pontuacaoNum: { fontWeight: "800", fontSize: 14, color: "#7A4F0E" },
    pontuacaoBarra: { height: 8, borderRadius: 4, backgroundColor: "#F4DDB4", overflow: "hidden" },
    pontuacaoCheia: { height: 8, borderRadius: 4, backgroundColor: c.sun },
    pontuacaoDica: { fontSize: 12, color: c.text.secondary },
    verified: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: c.sunSoft,
        padding: 10,
        borderRadius: theme.borderRadius.md,
        marginTop: 18,
    },
    verifiedText: { color: "#7A4F0E", fontSize: 13, fontWeight: "600", flex: 1 },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    section: {
        fontFamily: theme.font.title,
        fontSize: 17,
        color: c.text.primary,
        marginTop: 22,
        marginBottom: 10,
    },
    cta: {
        marginTop: 22,
        backgroundColor: c.primaryMist,
        borderRadius: theme.borderRadius.xl,
        borderWidth: 1,
        borderColor: c.primarySoft,
        padding: 18,
        gap: 10,
        alignItems: "center",
    },
    ctaTitle: { fontFamily: theme.font.title, fontSize: 18, lineHeight: 24, color: c.text.primary, textAlign: "center", marginBottom: 4 },
    menuRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
    },
    menuLine: { borderTopWidth: 1, borderTopColor: c.border },
    menuName: { flex: 1, fontSize: 14, color: c.text.primary, lineHeight: 20 },
    menuPrice: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
    who: { flexDirection: "row", alignItems: "center", gap: 10 },
    whoName: { fontWeight: "700", fontSize: 14, color: c.text.primary },
    whoWhen: { fontSize: 13, color: c.text.secondary },
    quote: { fontSize: 14, lineHeight: 21, color: c.text.primary },
    open: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
    openText: { color: c.success, fontWeight: "600", fontSize: 14 },
    footer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.border,
    },
    footPrice: { fontFamily: theme.font.title, fontSize: 19, color: c.text.primary },
    footUn: { fontSize: 12, color: c.text.secondary },
    selos: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
    selo: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
    seloText: { fontSize: 12.5, fontWeight: "700" },
    menuDe: { fontSize: 11, color: c.text.secondary },
    infos: { marginTop: 22, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 14, gap: 14 },
    info: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
    infoTitulo: { fontSize: 13, fontWeight: "700", color: c.text.secondary },
    infoTexto: { fontSize: 14.5, color: c.text.primary, lineHeight: 20 },
    infoDica: { fontSize: 12.5, color: c.text.secondary, lineHeight: 18 },
    qrLinha: { flexDirection: "row", alignItems: "center", gap: 4 },
    qrLinhaText: { fontSize: 12, fontWeight: "600", color: "#7A4F0E" },
    footLabel: { fontSize: 12, color: c.text.secondary },
    footRound: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    ctaLink: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6 },
    ctaLinkText: { color: c.primary, fontWeight: "600", fontSize: 14 },
    modalRoot: { flex: 1, justifyContent: "flex-end" },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(22,25,28,0.35)",
    },
    sheetScroll: {
        flexGrow: 0,
        maxHeight: "88%",
        width: "100%",
        maxWidth: 480,
        alignSelf: "center",
        backgroundColor: c.surface,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
    },
    sheet: { padding: 18, paddingBottom: 28, gap: 10 },
    grip: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: c.border,
        alignSelf: "center",
        marginBottom: 4,
    },
    sheetTitle: {
        fontFamily: theme.font.title,
        fontSize: 19,
        color: c.text.primary,
    },
    sheetLabel: {
        fontSize: 13,
        fontWeight: "700",
        color: c.text.secondary,
        marginTop: 6,
    },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    counter: { flexDirection: "row", alignItems: "center", gap: 18 },
    counterBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: c.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    counterNum: {
        fontFamily: theme.font.title,
        fontSize: 20,
        color: c.text.primary,
        minWidth: 24,
        textAlign: "center",
    },
    estimate: {
        backgroundColor: c.primaryMist,
        borderRadius: theme.borderRadius.md,
        padding: 12,
        gap: 4,
        marginVertical: 6,
    },
    estimateText: { fontSize: 14, fontWeight: "700", color: c.primaryDark },
    estimateFree: { fontSize: 12, color: c.text.secondary },
});
