/**
 * 🏅 Perfil › Pontuação: os pontos e o nível do viajante, por onde ele passou,
 * as avaliações que recebeu dos parceiros e os comentários que fez dos lugares.
 * Só avalia quem teve o QR lido: tudo aqui nasce das visitas comprovadas.
 * Os números vêm prontos de GET /viajante/pontuacao (a conta é só do motor).
 * Sem motor ou sem login, a demonstração mostra números fixos.
 */
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Card, Chip, Stars } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { barraDoNivel, type DetalhesPontuacao, PONTUACAO_DEMO, pontuacaoDoMotor, type PontuacaoMotor, type PontuacaoViajante } from "@/services/pontuacao";
import { useI18n } from "@/hooks/useI18n";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useAuthStore } from "@/stores/authStore";
import { useBookingsStore } from "@/stores/bookingsStore";

const c = theme.colors;
const MARROM = "#7A4F0E";

/** Lê a pontuação no motor; sem motor ou sem login, fica com a da demonstração. */
export function usePontuacao(): { dados: PontuacaoViajante | null; erro: boolean } {
    const uid = useAuthStore((s) => s.user?.uid ?? null);
    const versao = useAtualizarStore((s) => s.versao);
    const doMotor = motorLigado && !!uid;
    const [dados, setDados] = useState<PontuacaoViajante | null>(doMotor ? null : PONTUACAO_DEMO);
    const [erro, setErro] = useState(false);
    useEffect(() => {
        if (!doMotor) {
            setDados(PONTUACAO_DEMO);
            return;
        }
        let vivo = true;
        chamarMotor<PontuacaoMotor>("/viajante/pontuacao", { login: true })
            .then((m) => vivo && (setDados(pontuacaoDoMotor(m)), setErro(false)))
            .catch(() => vivo && setErro(true));
        return () => {
            vivo = false;
        };
    }, [doMotor, uid, versao]);
    return { dados, erro };
}

export function AbaPontuacao({ cidades }: { cidades: string[] }) {
    const { t } = useI18n();
    const router = useRouter();
    const bookings = useBookingsStore((s) => s.bookings);
    const rated = useBookingsStore((s) => s.rated);
    const comentarios = useBookingsStore((s) => s.comentarios);
    const feitas = bookings.filter((b) => b.status === "feita");
    const { dados, erro } = usePontuacao();
    const pontos = dados?.pontos ?? 0;
    const nivel = dados?.nivel ?? "novo";
    const n = barraDoNivel(pontos, nivel);
    const recebidas = dados?.avaliacoesRecebidas ?? [];
    const media = dados?.notaMedia ?? null;
    const meus = feitas
        .filter((b) => rated[b.id])
        .map((b) => ({ b, place: catalogo.place(b.placeId), c: comentarios[b.id] }))
        .filter((x) => x.place)
        .slice(0, 3);

    const d = dados?.detalhes;
    const linhas: [keyof DetalhesPontuacao, string][] = [
        ["reservasCumpridas", "qr-code-outline"],
        ["avaliacoesEscritas", "create-outline"],
        ["avaliacoesComFoto", "camera-outline"],
        ...(d?.faltas ? [["faltas", "alert-circle-outline"] as [keyof DetalhesPontuacao, string]] : []),
    ];

    return (
        <View style={{ gap: 14, marginTop: 14 }}>
            <Card style={styles.placar}>
                <View style={styles.placarTopo}>
                    <View style={styles.medalha}>
                        <Ionicons name="ribbon" size={26} color={MARROM} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.nivel}>{dados ? t(`pontuacao.niveis.${nivel}`) : "…"}</Text>
                        <Text style={styles.pontos}>{dados ? t("pontuacao.pontos", { n: pontos }) : erro ? t("pontuacao.semConexao") : t("pontuacao.carregando")}</Text>
                    </View>
                </View>
                <View style={styles.barra}>
                    <View style={[styles.barraCheia, { width: `${Math.round(n.progresso * 100)}%` }]} />
                </View>
                <Text style={styles.falta}>{n.proximo ? t("pontuacao.faltam", { n: n.faltam, nivel: t(`pontuacao.niveis.${n.proximo}`) }) : t("pontuacao.topo")}</Text>
                <View style={styles.conta}>
                    {linhas.map(([k, icon]) => (
                        <View key={k} style={styles.contaItem}>
                            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={18} color={k === "faltas" ? "#9A3B2C" : c.primary} />
                            <Text style={styles.contaNum}>{d ? d[k] : "–"}</Text>
                            <Text style={styles.contaRotulo}>{t(`pontuacao.conta.${k}`)}</Text>
                        </View>
                    ))}
                </View>
                <Text style={styles.falta}>{t("pontuacao.regra")}</Text>
            </Card>

            {cidades.length ? (
                <View style={{ gap: 8 }}>
                    <Text style={styles.secao}>{t("pontuacao.porOnde")}</Text>
                    <Text style={styles.dica}>{t("pontuacao.porOndeDica")}</Text>
                    <View style={styles.cidades}>
                        {cidades.map((city) => (
                            <Chip key={city} label={city} icon="shield-checkmark-outline" tone="mare" />
                        ))}
                    </View>
                </View>
            ) : null}

            <View style={{ gap: 8 }}>
                <View style={styles.secaoLinha}>
                    <Text style={styles.secao}>{t("pontuacao.recebidas")}</Text>
                    {media != null ? (
                        <View style={styles.mediaPill}>
                            <Ionicons name="star" size={13} color={c.sun} />
                            <Text style={styles.mediaTexto}>{media.toLocaleString("pt-BR")}</Text>
                        </View>
                    ) : null}
                </View>
                <Text style={styles.dica}>{t("pontuacao.recebidasDica")}</Text>
                {recebidas.length ? (
                    recebidas.slice(0, 4).map((r) => (
                        <Card key={r.id} style={styles.item}>
                            <View style={styles.itemTopo}>
                                <Text style={styles.itemLugar}>{r.lugarNome}</Text>
                                <Stars value={r.nota} size={12} />
                            </View>
                            {r.texto ? <Text style={styles.itemTexto}>“{r.texto}”</Text> : null}
                        </Card>
                    ))
                ) : (
                    <Card style={styles.item}>
                        <Text style={styles.itemTexto}>{t("pontuacao.recebidasVazio")}</Text>
                    </Card>
                )}
            </View>

            <View style={{ gap: 8 }}>
                <Text style={styles.secao}>{t("comentarios.titulo")}</Text>
                {meus.map(({ b, place, c: com }) => (
                    <Card key={b.id} style={styles.item}>
                        <View style={styles.itemTopo}>
                            <Text style={styles.itemLugar}>{place!.name}</Text>
                            <Stars value={com?.nota ?? rated[b.id]} size={12} />
                        </View>
                        {com?.texto ? <Text style={styles.itemTexto}>“{com.texto}”</Text> : null}
                    </Card>
                ))}
                <Pressable onPress={() => router.push("/meus-comentarios")} style={({ pressed }) => [styles.link, pressed && { backgroundColor: c.primarySoft }]} accessibilityRole="button">
                    <Ionicons name="chatbubbles-outline" size={18} color={c.primary} />
                    <Text style={styles.linkTexto}>{meus.length ? t("pontuacao.verComentarios") : t("comentarios.dica")}</Text>
                    <Ionicons name="chevron-forward" size={18} color={c.primary} />
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    placar: { padding: 16, gap: 10, borderColor: c.sun, borderWidth: 1.5, backgroundColor: c.sunSoft },
    placarTopo: { flexDirection: "row", alignItems: "center", gap: 12 },
    medalha: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#FBE3B8", alignItems: "center", justifyContent: "center" },
    nivel: { fontFamily: theme.font.title, fontSize: 20, color: c.text.primary },
    pontos: { fontSize: 14, color: MARROM, fontWeight: "700" },
    barra: { height: 10, borderRadius: 5, backgroundColor: "#F4DDB4", overflow: "hidden" },
    barraCheia: { height: 10, borderRadius: 5, backgroundColor: c.sun },
    falta: { fontSize: 13, color: c.text.secondary },
    conta: { flexDirection: "row", gap: 8, marginTop: 4 },
    contaItem: { flex: 1, alignItems: "center", gap: 2, backgroundColor: c.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 4 },
    contaNum: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    contaRotulo: { fontSize: 11.5, color: c.text.secondary, textAlign: "center" },
    secao: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary, letterSpacing: -0.2 },
    secaoLinha: { flexDirection: "row", alignItems: "center", gap: 8 },
    dica: { fontSize: 13, color: c.text.secondary, marginTop: -4 },
    cidades: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    mediaPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: c.sunSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
    mediaTexto: { fontWeight: "700", fontSize: 13, color: MARROM },
    item: { padding: 12, gap: 6 },
    itemTopo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    itemLugar: { flex: 1, fontWeight: "700", fontSize: 14.5, color: c.text.primary },
    itemTexto: { fontSize: 14, lineHeight: 20, color: c.text.primary },
    link: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
    linkTexto: { flex: 1, fontWeight: "600", fontSize: 14, color: c.primary },
});
