/**
 * 🪗 "Seu panorama": todas as etapas num bloco só, em sanfona.
 *  - Fechada, cada opção mostra o essencial: foto, nome, nota, "responde rápido" e o preço grande.
 *  - Aberta: fotos, por que o concierge escolheu, o que inclui, um comentário de quem foi, "Ver a página" e "Escolher".
 *  - Escolher não manda mensagem. Um botão só no fim: "Reservar os escolhidos".
 *  - Depois de reservar, cada lugar aparece "aguardando" e depois "confirmada".
 * A busca é da IA; a escolha é sempre da pessoa.
 */
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Button, Photo } from "@/components/UI";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { money, useTx } from "@/hooks/useTx";
import { catalogo } from "@/services/catalogo";
import { estadoDoPanorama, unidadeDoPreco } from "@/services/concierge/panorama";
import type { ConciergeMessage, ConciergeOption } from "@/services/concierge";
import { useBookingsStore } from "@/stores/bookingsStore";
import { useConciergeStore } from "@/stores/conciergeStore";
import { CartaoDesconto } from "@/components/CartaoDesconto";
import { cidadeEDistancia, textoDistancia } from "@/services/perto";
import { textoTrajeto } from "@/components/textoTrajeto";

const c = theme.colors;
const ESTRELA = "#B7791F";

function Preco({ o, grande = true }: { o: ConciergeOption; grande?: boolean }) {
    const { t, language } = useI18n();
    const place = catalogo.place(o.placeId);
    const valor = o.priceFrom ?? place?.priceFrom;
    if (!valor) return null;
    const unidade = unidadeDoPreco(place?.category ?? o.category);
    return (
        <View style={styles.precoBox} accessibilityLabel={`${t("lugar.aPartirCurto")} ${money(valor, language)} ${t(`concierge.opcoes.${UNIDADE[unidade]}`)}`}>
            <Text style={[styles.preco, !grande && { fontSize: 16 }]}>{money(valor, language)}</Text>
            <Text style={styles.precoUn}>{t(`concierge.opcoes.${UNIDADE[unidade]}`)}</Text>
        </View>
    );
}

/** Nome do tipo ("Traslado de aeroporto"), só quando o app conhece o tipo. */
function nomeDoTipo(sub: string | undefined, t: (k: string) => string): string {
    if (!sub) return "";
    const k = `subtipos.${sub}`;
    const v = t(k);
    return v === k ? "" : v;
}

const UNIDADE = { noite: "porNoite", pessoa: "porPessoa", trecho: "porTrecho", hora: "porHora" } as const;

/**
 * Dica de quem não é parceiro Boraí (caminho "misto, com selo"): sem preço, sem horário,
 * sem "Escolher" e sem QR. A reserva é por conta da pessoa.
 */
function OpcaoDica({ o }: { o: ConciergeOption }) {
    const { t, language } = useI18n();
    const icone = CATEGORY_ICON[o.category as keyof typeof CATEGORY_ICON] ?? "location-outline";
    return (
        <View style={[styles.opcao, styles.dica]} accessible accessibilityLabel={[o.name, o.bairro ?? o.city, t("naoParceiro.selo")].filter(Boolean).join(", ")}>
            <View style={styles.linha}>
                <View style={styles.dicaIcone}>
                    <Ionicons name={icone} size={22} color={c.text.secondary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.nome} numberOfLines={2}>
                        {o.name}
                    </Text>
                    <Text style={styles.cidade} numberOfLines={1}>
                        {[nomeDoTipo(o.subtype, t), o.bairro, o.city, typeof o.distanciaKm === "number" ? textoDistancia(o.distanciaKm, language) : ""].filter(Boolean).join(" · ")}
                        {o.trajeto ? ` · ${textoTrajeto(o.trajeto, t)}` : ""}
                    </Text>
                </View>
            </View>
            {o.reason ? <Text style={styles.porque}>{o.reason}</Text> : null}
            <View style={styles.dicaSelo}>
                <Ionicons name="information-circle-outline" size={14} color={c.text.secondary} />
                <Text style={styles.dicaSeloText}>{t("naoParceiro.selo")}</Text>
            </View>
            {o.fonte === "OpenStreetMap" ? <Text style={styles.osm}>{t("naoParceiro.osm")}</Text> : null}
        </View>
    );
}

function Opcao({ o, aberta, escolhida, travada, onAbrir, onEscolher }: { o: ConciergeOption; aberta: boolean; escolhida: boolean; travada: boolean; onAbrir: () => void; onEscolher: () => void }) {
    const { t, language } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const place = catalogo.place(o.placeId);
    if (!place) return o.parceiro === false ? <OpcaoDica o={o} /> : null;
    const pagina = catalogo.pagina(place);
    const nota = (o.rating || place.rating).toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const fotos = catalogo.gallery(place).slice(0, 3);
    const comentario = pagina.comentarios[0];
    // O concierge manda só o id e o título; o resto do desconto vem da página do lugar.
    const desconto = o.desconto ? catalogo.descontos(place).find((d) => d.id === o.desconto!.id) : undefined;
    const irParaPagina = () => router.push(`/lugar/${place.id}`);

    return (
        <View style={[styles.opcao, escolhida && styles.opcaoOn]}>
            <View style={styles.linha}>
                <Pressable onPress={irParaPagina} accessibilityRole="link" accessibilityLabel={`${t("panorama.verPagina")}: ${place.name}`} hitSlop={4}>
                    <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={56} radius={12} style={styles.thumb} />
                </Pressable>
                <Pressable
                    onPress={onAbrir}
                    style={styles.linhaTexto}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: aberta, selected: escolhida }}
                    accessibilityLabel={[place.name, `${nota} ★`, pagina.respondeRapido ? t("panorama.respondeRapido") : place.city].join(", ")}
                >
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.nome} numberOfLines={2}>
                            {place.name}
                        </Text>
                        {nomeDoTipo(o.subtype ?? place.subtype, t) ? (
                            <Text style={styles.cidade} numberOfLines={1}>
                                {nomeDoTipo(o.subtype ?? place.subtype, t)}
                            </Text>
                        ) : null}
                        <View style={styles.meta}>
                            <Text style={styles.nota}>
                                <Text style={{ color: ESTRELA }}>★</Text> {nota}
                            </Text>
                            {pagina.respondeRapido ? (
                                <View style={styles.rapido}>
                                    <Ionicons name="flash" size={11} color={c.success} />
                                    <Text style={styles.rapidoText}>{t("panorama.respondeRapido")}</Text>
                                </View>
                            ) : (
                                <Text style={styles.cidade} numberOfLines={1}>
                                    {typeof o.distanciaKm === "number" ? cidadeEDistancia(place.city, o.distanciaKm, language) : place.city}
                                </Text>
                            )}
                            {o.trajeto ? (
                                <View style={styles.trajeto}>
                                    <Ionicons name={o.trajeto.meio === "a pé" ? "walk" : "car"} size={11} color={c.primaryDark} />
                                    <Text style={styles.trajetoText}>{textoTrajeto(o.trajeto, t)}</Text>
                                </View>
                            ) : null}
                            {o.desconto ? (
                                <View style={styles.temDesconto}>
                                    <Ionicons name="pricetag" size={11} color="#7A4F0E" />
                                    <Text style={styles.temDescontoText}>{t("descontos.chip")}</Text>
                                </View>
                            ) : null}
                        </View>
                    </View>
                    <Preco o={o} />
                    <Ionicons name={escolhida && !aberta ? "checkmark-circle" : aberta ? "chevron-up" : "chevron-down"} size={18} color={escolhida ? c.success : c.text.secondary} />
                </Pressable>
            </View>

            {aberta ? (
                <View style={styles.aberta}>
                    {fotos.length ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                            {fotos.map((f, i) => (
                                <Pressable key={i} onPress={irParaPagina} accessibilityRole="link" accessibilityLabel={`${t("panorama.verPagina")}: ${place.name}`}>
                                    <Photo colors={place.colors} foto={f} height={86} radius={10} style={{ width: 118 }} />
                                </Pressable>
                            ))}
                        </ScrollView>
                    ) : null}
                    {o.reason ? (
                        <Text style={styles.porque}>
                            <Text style={{ fontWeight: "700" }}>{t("panorama.porQueEscolhi")} </Text>
                            {o.reason}
                        </Text>
                    ) : null}
                    <View style={styles.chips}>
                        {pagina.inclui.map((x) => (
                            <View key={x.pt} style={styles.chip}>
                                <Text style={styles.chipText}>{tx(x)}</Text>
                            </View>
                        ))}
                        {pagina.verificado ? (
                            <View style={[styles.chip, { backgroundColor: c.sunSoft }]}>
                                <Ionicons name="shield-checkmark" size={12} color="#8A5A12" />
                                <Text style={[styles.chipText, { color: "#7A4F0E" }]}>{t("pagina.verificado")}</Text>
                            </View>
                        ) : null}
                    </View>
                    {comentario ? (
                        <View style={styles.comentario}>
                            <Text style={styles.comentarioTexto}>“{tx(comentario.texto)}”</Text>
                            <Text style={styles.comentarioQuem}>
                                {comentario.nome} · {"★".repeat(comentario.nota)} · {t("pagina.visitaComprovada")}
                            </Text>
                        </View>
                    ) : null}
                    {desconto ? <CartaoDesconto desconto={desconto} lugar={place} compacto /> : null}
                    <View style={styles.botoes}>
                        <Pressable onPress={irParaPagina} style={styles.verPagina} accessibilityRole="link" hitSlop={6}>
                            <Text style={styles.verPaginaText}>{t("panorama.verPagina")}</Text>
                            <Ionicons name="chevron-forward" size={14} color={c.primaryDark} />
                        </Pressable>
                        {travada ? null : (
                            <Pressable
                                onPress={onEscolher}
                                style={({ pressed }) => [styles.escolher, escolhida && styles.escolhida, pressed && !escolhida && { backgroundColor: c.primaryDark }]}
                                accessibilityRole="button"
                                accessibilityState={{ selected: escolhida }}
                                accessibilityLabel={`${escolhida ? t("panorama.escolhida") : t("panorama.escolher")}: ${place.name}`}
                            >
                                <Ionicons name={escolhida ? "checkmark-circle" : "hand-left-outline"} size={15} color={escolhida ? c.primaryDark : "#fff"} />
                                <Text style={[styles.escolherText, escolhida && { color: c.primaryDark }]}>{escolhida ? t("panorama.escolhida") : t("panorama.escolher")}</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            ) : null}
        </View>
    );
}

/** Depois de reservar: cada escolhido com o estado do pedido. */
function Reservados({ ids }: { ids: string[] }) {
    const { t } = useI18n();
    const router = useRouter();
    const bookings = useBookingsStore((s) => s.bookings);
    const lista = ids.map((id) => bookings.find((b) => b.id === id)).filter((b): b is NonNullable<typeof b> => !!b);
    const aguardando = lista.filter((b) => b.status === "aguardando").length;
    return (
        <View style={styles.reservados}>
            <Text style={styles.reservadosTitulo}>{t("panorama.reservadosTitulo")}</Text>
            {lista.map((b) => {
                const place = catalogo.place(b.placeId);
                const ok = b.status !== "aguardando";
                return (
                    <View key={b.id} style={styles.reservadoLinha}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.reservadoNome} numberOfLines={2}>
                                {place?.name}
                            </Text>
                            <Text style={styles.reservadoQuando}>
                                {b.dayLabelKey === "data" ? b.dateLabel : t(b.dayLabelKey === "hoje" ? "comum.hoje" : "comum.amanha")} · {b.time} · {b.people === 1 ? t("comum.pessoa") : t("comum.pessoas", { n: b.people })}
                            </Text>
                        </View>
                        <View style={[styles.estado, ok ? styles.estadoOk : styles.estadoEspera]} accessibilityLiveRegion="polite">
                            {ok ? <Ionicons name="checkmark-circle" size={13} color={c.success} /> : <View style={styles.bolinha} />}
                            <Text style={[styles.estadoText, { color: ok ? c.success : "#7A4F0E" }]}>{ok ? t("panorama.confirmada") : t("panorama.aguardando")}</Text>
                        </View>
                    </View>
                );
            })}
            {lista.length ? <Text style={styles.reservadosNota}>{aguardando ? t("panorama.aindaAguardando", { n: aguardando }) : t("panorama.tudoConfirmado")}</Text> : null}
            <View style={styles.semPagar}>
                <Ionicons name="wallet-outline" size={15} color={c.primaryDark} />
                <Text style={styles.semPagarText}>{t("panorama.nadaPago")}</Text>
            </View>
            <Button compact label={t("panorama.verReservas")} icon="ticket" onPress={() => router.push("/reservas")} />
        </View>
    );
}

export function PanoramaConcierge({ m, escolhidasAntigas }: { m: ConciergeMessage; escolhidasAntigas?: Record<string, string> }) {
    const { t } = useI18n();
    const escolher = useConciergeStore((s) => s.escolher);
    const reservar = useConciergeStore((s) => s.reservarEscolhidos);
    const options = m.options ?? [];
    const escolhidas = m.escolhidas ?? escolhidasAntigas ?? {};
    const estado = estadoDoPanorama(options, escolhidas);
    const travada = !!m.reservas;
    const [aberta, setAberta] = useState<string | null>(null);
    const cidade = options[0]?.city;

    return (
        <View style={styles.box}>
            <View style={styles.topo}>
                <Text style={styles.titulo}>{t("panorama.titulo")}</Text>
                {cidade ? <Text style={styles.sub}>{cidade}</Text> : null}
            </View>
            {estado.etapas.map((e, n) => {
                const feita = e.items.some((o) => o.placeId === escolhidas[e.group]);
                return (
                    <View key={e.group} style={styles.etapa}>
                        <View style={styles.etapaHead}>
                            <Text style={styles.etapaNome}>
                                {n + 1} · {e.group}
                            </Text>
                            {feita ? (
                                <View style={styles.etapaOk}>
                                    <Ionicons name="checkmark" size={13} color={c.success} />
                                    <Text style={styles.etapaOkText}>{t("panorama.escolhidaEtapa")}</Text>
                                </View>
                            ) : (
                                <Text style={styles.etapaQtd}>{e.items.length === 1 ? t("panorama.umaOpcao") : t("panorama.opcoes", { n: e.items.length })}</Text>
                            )}
                        </View>
                        {e.items
                            .filter((o) => !travada || o.placeId === escolhidas[e.group])
                            .map((o) => {
                                const chave = `${e.group}|${o.placeId}`;
                                return (
                                    <Opcao
                                        key={chave}
                                        o={o}
                                        aberta={aberta === chave}
                                        escolhida={escolhidas[e.group] === o.placeId}
                                        travada={travada}
                                        onAbrir={() => setAberta((a) => (a === chave ? null : chave))}
                                        onEscolher={() => {
                                            escolher(m.id, e.group, o.placeId);
                                            // escolheu: fecha esta e segue para a próxima etapa
                                            if (escolhidas[e.group] !== o.placeId) setAberta(null);
                                        }}
                                    />
                                );
                            })}
                    </View>
                );
            })}

            {travada ? (
                <Reservados ids={m.reservas ?? []} />
            ) : (
                <View style={styles.barra}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.barraDica} numberOfLines={2}>
                            {estado.feitas === 0 ? t("panorama.escolhaUm") : estado.falta ? t("panorama.falta", { etapa: estado.falta }) : t("panorama.tudoEscolhido")}
                        </Text>
                        <Text style={styles.barraConta}>{t("panorama.conta", { n: estado.feitas, total: estado.total })}</Text>
                    </View>
                    <Pressable
                        onPress={estado.podeReservar ? () => reservar(m.id, escolhidas) : undefined}
                        style={({ pressed }) => [styles.reservar, !estado.podeReservar && styles.reservarOff, pressed && estado.podeReservar && { backgroundColor: c.primaryDark }]}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: !estado.podeReservar }}
                        accessibilityLabel={t("panorama.reservarEscolhidos")}
                    >
                        <Text style={[styles.reservarText, !estado.podeReservar && { color: c.text.secondary }]}>{t("panorama.reservar")}</Text>
                    </Pressable>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    dica: { borderStyle: "dashed", backgroundColor: c.background },
    dicaIcone: { width: 56, height: 56, borderRadius: 12, backgroundColor: "#ECEDEA", alignItems: "center", justifyContent: "center" },
    dicaSelo: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#ECEDEA", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, marginTop: 8, alignSelf: "flex-start" },
    dicaSeloText: { fontSize: 12.5, fontWeight: "600", color: c.text.secondary, flexShrink: 1 },
    osm: { fontSize: 11.5, color: c.text.secondary, marginTop: 4 },
    trajeto: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: c.primarySoft, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
    trajetoText: { fontSize: 11.5, fontWeight: "700", color: c.primaryDark },
    temDesconto: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#FDF3E3", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
    temDescontoText: { fontSize: 11.5, fontWeight: "700", color: "#7A4F0E" },
    box: { alignSelf: "stretch", backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    topo: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4, gap: 8 },
    titulo: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    sub: { fontSize: 13, color: c.text.secondary, flexShrink: 1 },
    etapa: { paddingHorizontal: 10, paddingTop: 8, gap: 6 },
    etapaHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
    etapaNome: { fontFamily: theme.font.title, fontSize: 14, color: c.text.primary, flexShrink: 1 },
    etapaQtd: { fontSize: 12.5, color: c.text.secondary },
    etapaOk: { flexDirection: "row", alignItems: "center", gap: 3 },
    etapaOkText: { fontSize: 12.5, fontWeight: "700", color: c.success },
    opcao: { borderWidth: 1, borderColor: c.border, borderRadius: 14, backgroundColor: c.surface, overflow: "hidden" },
    opcaoOn: { borderColor: c.primary, borderWidth: 2 },
    linha: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
    thumb: { width: 56, height: 56 },
    linhaTexto: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
    nome: { fontFamily: theme.font.title, fontSize: 14.5, lineHeight: 19, color: c.text.primary },
    meta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
    nota: { fontSize: 12.5, fontWeight: "700", color: c.text.primary },
    cidade: { fontSize: 12.5, color: c.text.secondary, flexShrink: 1 },
    rapido: { flexDirection: "row", alignItems: "center", gap: 2, backgroundColor: "#E7F4EC", borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
    rapidoText: { fontSize: 11.5, fontWeight: "700", color: c.success },
    precoBox: { alignItems: "flex-end" },
    preco: { fontFamily: theme.font.title, fontSize: 18, lineHeight: 22, color: c.text.primary },
    precoUn: { fontSize: 11.5, color: c.text.secondary, marginTop: -2 },
    aberta: { paddingHorizontal: 10, paddingBottom: 10, gap: 10 },
    porque: { fontSize: 13.5, lineHeight: 19, color: "#5C3A06" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.primaryMist, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
    chipText: { fontSize: 12, fontWeight: "600", color: c.primaryDark },
    comentario: { backgroundColor: c.background, borderRadius: 12, padding: 10, gap: 4 },
    comentarioTexto: { fontSize: 13.5, lineHeight: 19, color: c.text.primary },
    comentarioQuem: { fontSize: 12, color: c.text.secondary },
    botoes: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    verPagina: { flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 6 },
    verPaginaText: { fontSize: 13.5, fontWeight: "700", color: c.primaryDark, textDecorationLine: "underline" },
    escolher: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.primary, borderRadius: 999, paddingHorizontal: 16, height: 38 },
    escolhida: { backgroundColor: c.primarySoft },
    escolherText: { color: "#fff", fontWeight: "700", fontSize: 14 },
    barra: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, marginTop: 10, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.primaryMist },
    barraDica: { fontSize: 13, fontWeight: "600", color: c.text.primary },
    barraConta: { fontSize: 12, color: c.text.secondary },
    reservar: { backgroundColor: c.primary, borderRadius: 999, paddingHorizontal: 20, height: 42, alignItems: "center", justifyContent: "center" },
    reservarOff: { backgroundColor: c.border },
    reservarText: { color: "#fff", fontWeight: "700", fontSize: 14.5 },
    reservados: { padding: 12, gap: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: c.border },
    reservadosTitulo: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    reservadoLinha: { flexDirection: "row", alignItems: "center", gap: 10 },
    reservadoNome: { fontSize: 14, fontWeight: "700", color: c.text.primary },
    reservadoQuando: { fontSize: 12.5, color: c.text.secondary },
    estado: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
    estadoOk: { backgroundColor: "#E7F4EC" },
    estadoEspera: { backgroundColor: c.sunSoft },
    estadoText: { fontSize: 12, fontWeight: "700" },
    bolinha: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.sun },
    reservadosNota: { fontSize: 13, color: c.text.secondary, lineHeight: 18 },
    semPagar: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.primaryMist, borderRadius: 10, padding: 8 },
    semPagarText: { flex: 1, fontSize: 12.5, fontWeight: "600", color: c.primaryDark },
});
