/**
 * 7 · Perfil da pessoa logada: fotos, visitas e números DELA.
 * Nunca tem "Seguir" (isso é só no perfil de outro viajante): tem "Editar perfil" e "Ver no Tagged".
 * "Editar perfil" abre a página do próprio Boraí (app/perfil-editar.tsx), nunca o Tagged.
 * Nome, foto, bio e cidade: o que a pessoa ajustou no Boraí, senão o da conta única.
 * Os botões vêm de acoesDoPerfil(), coberta pelo teste __tests__/perfil.test.mjs.
 */
import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { CartaoEstrelas } from "@/components/Estrelas";
import { usePontuacao } from "@/stores/pontuacaoStore";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Avatar, Button, Card, Chip, DemoBadge, FirstHere, LanguagePicker, Photo, SegmentedTabs } from "@/components/UI";
import { Wordmark } from "@/components/Brand/Wordmark";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useTx } from "@/hooks/useTx";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { useBookingsStore } from "@/stores/bookingsStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { TRATAMENTOS } from "@/services/concierge/tratamento";
import { acoesDoPerfil, TAGGED_PERFIL_WEB, type AcaoPerfil } from "@/services/perfil";
import { perfilVisivel } from "@/services/perfilBorai";
import { usePerfilStore } from "@/stores/perfilStore";
import { BoraiEspalhar } from "@/components/BoraiEspalhar";
import { BotoesTopo } from "@/components/BotoesTopo";
import { AbaPontuacao } from "@/components/AbaPontuacao";
import { fotosDoPerfil, fotosDoViajante } from "@/services/fotos";
import { useFavoritosStore } from "@/stores/favoritosStore";
import { primeiroNome } from "@/services/auth/contaTagged";

const c = theme.colors;

export default function Perfil() {
    const atualizar = useAtualizarStore((s) => s.atualizar);
    const { t } = useI18n();
    const router = useRouter();
    const { user, logout } = useAuthStore();
    const tratamento = usePrefsStore((s) => s.tratamento);
    const setTratamento = usePrefsStore((s) => s.setTratamento);
    const comNome = usePrefsStore((s) => s.tratamentoComNome);
    const setComNome = usePrefsStore((s) => s.setTratamentoComNome);
    const somDoSino = usePrefsStore((s) => s.somDoSino);
    const setSomDoSino = usePrefsStore((s) => s.setSomDoSino);
    const viuApresentacao = usePrefsStore((s) => s.viuApresentacao);
    const setViuApresentacao = usePrefsStore((s) => s.setViuApresentacao);
    const bookings = useBookingsStore((s) => s.bookings);
    const done = bookings.filter((b) => b.status === "feita");
    const [tab, setTab] = useState<"fotos" | "visitas" | "pontuacao" | "ajustes">("fotos");
    const fotosFavoritas = useFavoritosStore((s) => s.fotos);
    const todasFotos = fotosDoViajante(bookings);
    const fotosVisiveis = fotosDoPerfil(todasFotos, fotosFavoritas);
    const tx = useTx();
    const visited = done.map((b) => catalogo.place(b.placeId)).filter((p) => p != null);
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null, visited.map((p) => ({ cidade: p.city })));
    const ajustes = usePerfilStore((s) => (user ? s.porConta[user.uid] : undefined));
    const visivel = perfilVisivel(user ? { uid: user.uid, name: user.name, handle: user.handle, photoURL: user.photoURL, bio: user.bio, city: user.city } : null, ajustes);
    const name = (user ? visivel.nome : "") || me.name || t("perfil.visitante");
    const acoes = acoesDoPerfil(user?.uid, me.id);
    const pontuacao = usePontuacao();
    const verNoTagged = () => Linking.openURL(TAGGED_PERFIL_WEB + encodeURIComponent(me.id)).catch(() => {});
    const editar = () => router.push("/perfil-editar");
    const BOTAO: Record<AcaoPerfil, React.ComponentProps<typeof Button>> = {
        editar: { label: t("perfil.editar"), icon: "create-outline", variant: "cheio", onPress: editar },
        verTagged: { label: t("perfil.verTagged"), icon: "open-outline", variant: "contorno", onPress: verNoTagged },
        seguir: { label: t("perfil.seguir"), icon: "person-add", variant: "cheio", onPress: () => {} },
        roteiro: { label: t("perfil.roteiro"), icon: "map-outline", variant: "contorno", onPress: () => router.push("/explorar") },
    };

    const stats: [number, string][] = [
        [me.visits, t("perfil.visitas")],
        [me.photos, t("perfil.fotos")],
        [me.advice, t("perfil.conselhos")],
        [me.followers, t("perfil.seguidores")],
    ];

    return (
        <Screen padded={false} onRefresh={atualizar}>
            <Photo
                colors={visivel.capaCores}
                foto={visivel.capaFoto ? { source: { uri: visivel.capaFoto.uri }, width: visivel.capaFoto.largura, height: visivel.capaFoto.altura } : undefined}
                height={120}
                radius={0}
            >
                <View style={styles.topoBtns}>
                    <BotoesTopo />
                </View>
                {user ? (
                    <Pressable onPress={editar} style={styles.capaBtn} accessibilityRole="button" accessibilityLabel={t("editarPerfil.trocarCapa")} hitSlop={6}>
                        <Ionicons name="camera-outline" size={18} color={c.primaryDark} />
                    </Pressable>
                ) : null}
            </Photo>
            <View style={styles.body}>
                <View style={styles.avatarRow}>
                    <Avatar name={name} colors={visivel.cores ?? me.avatar} size={84} ring photo={visivel.photoURL} ilustracao />
                    <LanguagePicker />
                </View>
                {name ? <Text style={styles.name}>{name}</Text> : null}
                <Text style={styles.handle}>{user ? [me.handle, t("perfil.mesmaConta")].filter(Boolean).join(" · ") : t("perfil.semLogin")}</Text>
                {!user ? <Button label={t("perfil.entrarOuCriar")} compact onPress={() => router.push("/entrada")} style={{ alignSelf: "flex-start", marginTop: 8 }} /> : null}
                <Text style={styles.bio}>{(user ? visivel.bio : "") || tx(me.bio) || t("vazio.bio")}</Text>
                {user && visivel.cidade ? (
                    <View style={styles.cidadeLinha}>
                        <Ionicons name="home-outline" size={13} color={c.text.secondary} />
                        <Text style={styles.cidadeText}>{visivel.cidade}</Text>
                    </View>
                ) : null}
                <DemoBadge style={{ marginTop: 8 }} />

                <View style={styles.stats}>
                    {stats.map(([n, l]) => (
                        <View key={l} style={styles.stat}>
                            <Text style={styles.statNum}>{n}</Text>
                            <Text style={styles.statLabel}>{l}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.actions}>
                    {acoes.map((a) => (
                        <Button key={a} {...BOTAO[a]} compact style={{ flex: 1 }} />
                    ))}
                </View>

                <View style={{ height: 16 }} />
                <CartaoEstrelas
                    nota={pontuacao.dados?.notaMedia}
                    total={pontuacao.dados?.totalAvaliacoes}
                    novo={pontuacao.dados?.novo}
                    baixa={pontuacao.dados?.baixa}
                    aviso={pontuacao.dados?.avisoNotaBaixa}
                    carregando={!pontuacao.dados && !pontuacao.erro}
                />
                <View style={{ height: 16 }} />

                <SegmentedTabs
                    tabs={[
                        { key: "fotos", label: t("perfil.abaFotos") },
                        { key: "visitas", label: t("perfil.abaVisitas") },
                        { key: "pontuacao", label: t("perfil.abaPontuacao") },
                        { key: "ajustes", label: t("perfil.abaAjustes") },
                    ]}
                    value={tab}
                    onChange={setTab}
                />

                {tab === "ajustes" ? (
                    <View style={{ marginTop: 14 }}>
                    <View style={styles.trat}>
                        <Text style={styles.tratTitulo}>{t("sino.perfilTitulo")}</Text>
                        <Text style={styles.tratDica}>{t("sino.perfilDica")}</Text>
                        <View style={styles.cities}>
                            {TRATAMENTOS.map((k) => (
                                <Chip key={k} label={t(`sino.rotulos.${k}`)} tone="resposta" selected={tratamento === k} onPress={() => setTratamento(k)} />
                            ))}
                            <Chip label={t("sino.semTratamento")} tone="resposta" selected={tratamento === ""} onPress={() => setTratamento("")} />
                        </View>
                        {/* Título e nome juntos: "Milorde Erling" */}
                        {tratamento && tratamento !== "nome" && primeiroNome(user?.name) ? (
                            <View style={styles.somLinha}>
                                <Ionicons name="person-outline" size={20} color={c.primary} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.somTitulo}>{t("sino.comNome")}</Text>
                                    <Text style={styles.tratDica}>{t("sino.comNomeExemplo", { trat: `${t(`sino.rotulos.${tratamento}`)} ${primeiroNome(user?.name)}` })}</Text>
                                </View>
                                <Switch value={comNome} onValueChange={setComNome} trackColor={{ false: "#8A949C", true: c.primary }} thumbColor="#fff" accessibilityLabel={t("sino.comNome")} />
                            </View>
                        ) : null}
                        <View style={styles.somLinha}>
                            <Ionicons name={somDoSino ? "volume-medium-outline" : "volume-mute-outline"} size={20} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.somTitulo}>{t("sino.somTitulo")}</Text>
                                <Text style={styles.tratDica}>{t("sino.somDica")}</Text>
                            </View>
                            <Switch
                                value={somDoSino}
                                onValueChange={setSomDoSino}
                                trackColor={{ false: "#8A949C", true: c.primary }}
                                thumbColor="#fff"
                                accessibilityLabel={t("sino.somTitulo")}
                            />
                        </View>
                        {/* Ligada: a apresentação "Como funciona o Boraí" aparece de novo na próxima abertura. */}
                        <View style={styles.somLinha}>
                            <Ionicons name="play-circle-outline" size={20} color={c.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.somTitulo}>{t("apresentacao.verDeNovo")}</Text>
                                <Text style={styles.tratDica}>{t("apresentacao.verDeNovoDica")}</Text>
                                <Text
                                    style={styles.verAgora}
                                    accessibilityRole="button"
                                    onPress={() => router.push({ pathname: "/apresentacao", params: { de: "perfil" } })}
                                >
                                    {t("apresentacao.verAgora")}
                                </Text>
                            </View>
                            <Switch
                                value={!viuApresentacao}
                                onValueChange={(ligada) => setViuApresentacao(!ligada)}
                                trackColor={{ false: "#8A949C", true: c.primary }}
                                thumbColor="#fff"
                                accessibilityLabel={t("apresentacao.verDeNovo")}
                            />
                        </View>
                    </View>
    
                    <BoraiEspalhar handle={user?.handle} />
    
                    <Pressable
                        onPress={() => router.push("/meus-descontos")}
                        style={({ pressed }) => [styles.comentarios, { marginBottom: 10 }, pressed && { backgroundColor: c.primarySoft }]}
                        accessibilityRole="button"
                        accessibilityLabel={t("descontos.titulo")}
                    >
                        <Ionicons name="pricetag-outline" size={20} color={c.primary} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.somTitulo}>{t("descontos.titulo")}</Text>
                            <Text style={styles.comentariosDica}>{t("descontos.dica")}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={c.text.secondary} />
                    </Pressable>
    
                    <Pressable
                        onPress={() => router.push("/meus-comentarios")}
                        style={({ pressed }) => [styles.comentarios, pressed && { backgroundColor: c.primarySoft }]}
                        accessibilityRole="button"
                        accessibilityLabel={t("comentarios.titulo")}
                    >
                        <Ionicons name="chatbubbles-outline" size={20} color={c.primary} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.somTitulo}>{t("comentarios.titulo")}</Text>
                            <Text style={styles.comentariosDica}>{t("comentarios.dica")}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={c.text.secondary} />
                    </Pressable>
                    </View>
                ) : tab === "pontuacao" ? (
                    <AbaPontuacao cidades={me.cities} />
                ) : !visited.length ? (
                    <View style={{ marginTop: 14 }}>
                        <FirstHere icon="camera-outline" title={t("vazio.perfilTitulo")} text={t("vazio.perfilTexto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
                    </View>
                ) : tab === "fotos" ? (
                    <>
                        <View style={styles.grid}>
                            {fotosVisiveis.map((f) => {
                                const p = catalogo.place(f.lugarId);
                                return (
                                    <Pressable key={f.chave} onPress={() => router.push("/fotos")} style={styles.cell} accessibilityRole="imagebutton" accessibilityLabel={`${f.lugarNome}, ${f.cidade}`}>
                                        <Photo colors={p?.colors ?? [c.primarySoft, c.primary, c.primaryDark]} foto={catalogo.photo(f.chave)} icon={p ? CATEGORY_ICON[p.category] : undefined} height={140} radius={14}>
                                            <Text style={styles.cellCity}>{f.cidade}</Text>
                                            {fotosFavoritas.includes(f.chave) ? <Ionicons name="star" size={15} color={c.sun} style={styles.cellEstrela} /> : null}
                                        </Photo>
                                    </Pressable>
                                );
                            })}
                        </View>
                        <Button compact variant="contorno" icon="images-outline" label={t("fotos.verTodas", { n: todasFotos.length })} onPress={() => router.push("/fotos")} style={{ marginTop: 12 }} />
                    </>
                ) : (
                    <View style={{ gap: 10, marginTop: 14 }}>
                        {done.map((b) => {
                            const p = catalogo.place(b.placeId);
                            if (!p) return null;
                            return (
                                <Card key={b.id} style={styles.visit}>
                                    <Photo colors={p.colors} foto={catalogo.photo(p.photoKey)} icon={CATEGORY_ICON[p.category]} height={44} radius={12} style={styles.visitThumb} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.visitName}>{p.name}</Text>
                                        <Text style={styles.visitWhen}>{b.dateLabel}</Text>
                                    </View>
                                    <Ionicons name="shield-checkmark" size={18} color={c.sun} />
                                </Card>
                            );
                        })}
                    </View>
                )}

                <View style={styles.footer}>
                    <Wordmark size={22} />
                    <Text style={styles.footerText}>{t("marca.frase")}</Text>
                    {user ? (
                        <Button
                            label={t("perfil.sair")}
                            variant="contorno"
                            compact
                            onPress={async () => {
                                await logout();
                                router.replace("/inicio");
                            }}
                            style={{ marginTop: 10, alignSelf: "stretch" }}
                        />
                    ) : null}
                </View>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    capaBtn: { position: "absolute", right: 12, bottom: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" },
    body: { paddingHorizontal: 16 },
    avatarRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: -42 },
    name: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, marginTop: 10, letterSpacing: -0.3 },
    handle: { fontSize: 13, color: c.text.secondary },
    bio: { fontSize: 15, color: c.text.primary, marginTop: 8, lineHeight: 21 },
    stats: { flexDirection: "row", marginTop: 16, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, paddingVertical: 12 },
    stat: { flex: 1, alignItems: "center" },
    statNum: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    statLabel: { fontSize: 12, color: c.text.secondary },
    actions: { flexDirection: "row", gap: 10, marginTop: 14 },
    cities: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 16 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    cell: { width: "48.5%" },
    cellEstrela: { position: "absolute", top: 8, right: 8 },
    topoBtns: { position: "absolute", top: 6, right: 8, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 24 },
    cellCity: { color: "#fff", fontWeight: "700", fontSize: 13, padding: 10, textShadowColor: "rgba(0,0,0,0.25)", textShadowRadius: 4 },
    visit: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
    visitThumb: { width: 44, height: 44, borderRadius: 12 },
    visitName: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    visitWhen: { fontSize: 13, color: c.text.secondary },
    footer: { alignItems: "center", marginTop: 28, gap: 2 },
    trat: { gap: 4, marginBottom: 16 },
    cidadeLinha: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
    cidadeText: { fontSize: 13, color: c.text.secondary },
    tratTitulo: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    tratDica: { fontSize: 13, color: c.text.secondary, marginBottom: 6 },
    somLinha: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
    comentarios: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: theme.borderRadius.lg, padding: 12, marginBottom: 16 },
    comentariosDica: { fontSize: 13, color: c.text.secondary },
    verAgora: { fontSize: 13.5, fontWeight: "700", color: c.primaryDark, textDecorationLine: "underline", alignSelf: "flex-start", paddingVertical: 4 },
    somTitulo: { fontSize: 14, fontWeight: "600", color: c.text.primary },
    footerText: { fontSize: 13, color: c.text.secondary },
});
