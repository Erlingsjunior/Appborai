/**
 * ✏️ Editar perfil — página do próprio Boraí (nunca abre o Tagged).
 * Tudo vem preenchido da conta única (nome, @, foto, bio, cidade). O que muda aqui vale só no Boraí.
 * Foto: a padrão é a da Tagged (a mesma nos dois apps). A pessoa pode escolher uma foto só do Boraí
 * e voltar para a da Tagged quando quiser. O Boraí nunca escreve na Tagged: para mudar nos dois, troca lá.
 * Capa: uma das cores prontas ou uma foto da galeria (só no Boraí).
 */
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Avatar, Button, Photo } from "@/components/UI";
import { escolherDaGaleria } from "@/services/escolherImagem";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { usePerfilStore } from "@/stores/perfilStore";
import { ajustesDoFormulario, CAPAS, ILUSTRACOES, perfilVisivel, trocarCapa, trocarFoto, type CapaBorai, type ContaUnica, type FotoBorai } from "@/services/perfilBorai";

const c = theme.colors;

function Campo({ rotulo, dica, valor, onMudar, multiline, editavel = true }: { rotulo: string; dica?: string; valor: string; onMudar?: (v: string) => void; multiline?: boolean; editavel?: boolean }) {
    return (
        <View style={{ gap: 6 }}>
            <Text style={styles.rotulo}>{rotulo}</Text>
            <TextInput
                value={valor}
                onChangeText={onMudar}
                editable={editavel}
                placeholder={dica}
                placeholderTextColor={c.text.secondary}
                multiline={multiline}
                accessibilityLabel={rotulo}
                style={[styles.input, multiline && { height: 92, textAlignVertical: "top", paddingTop: 12 }, !editavel && styles.inputFixo]}
            />
        </View>
    );
}

export default function PerfilEditar() {
    const { t } = useI18n();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const ajustes = usePerfilStore((s) => (user ? s.porConta[user.uid] : undefined)) ?? {};
    const salvarAjustes = usePerfilStore((s) => s.salvar);
    const conta: ContaUnica | null = user ? { uid: user.uid, name: user.name, handle: user.handle, photoURL: user.photoURL, bio: user.bio, city: user.city } : null;
    const visivel = useMemo(() => perfilVisivel(conta, ajustes), [conta?.uid, conta?.name, conta?.photoURL, ajustes]); // eslint-disable-line react-hooks/exhaustive-deps

    const [nome, setNome] = useState(visivel.nome);
    const [bio, setBio] = useState(visivel.bio);
    const [cidade, setCidade] = useState(visivel.cidade);
    const [escolhendo, setEscolhendo] = useState(false);
    const [escolhendoCapa, setEscolhendoCapa] = useState(false);

    if (!user) {
        return (
            <SafeAreaView style={styles.safe}>
                <Text style={[styles.dica, { padding: 24 }]}>{t("editarPerfil.semLogin")}</Text>
            </SafeAreaView>
        );
    }

    const usarFoto = (foto: FotoBorai) => {
        salvarAjustes(user.uid, trocarFoto(ajustes, foto));
        setEscolhendo(false);
    };

    const usarCapa = (capa: CapaBorai) => {
        salvarAjustes(user.uid, trocarCapa(ajustes, capa));
        setEscolhendoCapa(false);
    };
    const fotoDaGaleria = async () => {
        const img = await escolherDaGaleria([1, 1], "foto").catch(() => null);
        if (img) usarFoto({ tipo: "arquivo", uri: img.uri });
    };
    const capaDaGaleria = async () => {
        const img = await escolherDaGaleria([3, 1], "capa").catch(() => null);
        if (img) usarCapa({ tipo: "arquivo", uri: img.uri, largura: img.largura, altura: img.altura });
    };

    const salvar = () => {
        salvarAjustes(user.uid, ajustesDoFormulario(conta, { nome, bio, cidade }, ajustes));
        router.back();
    };

    return (
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
            <View style={styles.topo}>
                <Pressable onPress={() => router.back()} style={styles.voltar} accessibilityRole="button" accessibilityLabel={t("editarPerfil.voltar")} hitSlop={6}>
                    <Ionicons name="chevron-back" size={22} color={c.primaryDark} />
                </Pressable>
                <Text style={styles.titulo}>{t("editarPerfil.titulo")}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.corpo} keyboardShouldPersistTaps="handled">
                <View style={styles.conta}>
                    <Ionicons name="link-outline" size={16} color={c.primaryDark} />
                    <Text style={styles.contaText}>{t("editarPerfil.contaUnica")}</Text>
                </View>

                <View style={styles.fotoBloco}>
                    <Avatar name={visivel.nome} size={96} ring photo={visivel.photoURL} colors={visivel.cores ?? undefined} ilustracao />
                    <View style={{ flex: 1, gap: 8 }}>
                        <Text style={styles.rotulo}>{t("editarPerfil.foto")}</Text>
                        <Text style={styles.dica}>{t(visivel.fotoDaTagged ? "editarPerfil.fotoAgoraTagged" : "editarPerfil.fotoAgoraBorai")}</Text>
                        <Button label={t("editarPerfil.trocarFoto")} icon="image-outline" variant="contorno" compact onPress={() => setEscolhendo((v) => !v)} />
                    </View>
                </View>

                {escolhendo ? (
                    <View style={styles.galeria}>
                        <Text style={[styles.rotulo, styles.linhaToda]}>{t("editarPerfil.nosDois")}</Text>
                        <Pressable
                            onPress={() => usarFoto({ tipo: "conta" })}
                            style={styles.opcaoFoto}
                            accessibilityRole="button"
                            accessibilityLabel={t("editarPerfil.fotoDaConta")}
                            accessibilityState={{ selected: visivel.fotoDaTagged }}
                        >
                            <Avatar name={visivel.nome} size={56} photo={user.photoURL} ring={visivel.fotoDaTagged} ilustracao />
                            <Text style={styles.opcaoText}>{t("editarPerfil.fotoDaConta")}</Text>
                        </Pressable>
                        <Text style={[styles.dica, styles.linhaToda]}>{t("editarPerfil.nosDoisDica")}</Text>
                        <Text style={[styles.rotulo, styles.linhaToda, { marginTop: 6 }]}>{t("editarPerfil.soBorai")}</Text>
                        {ILUSTRACOES.map((cores) => (
                            <Pressable
                                key={cores.join()}
                                onPress={() => usarFoto({ tipo: "ilustracao", cores })}
                                style={styles.opcaoFoto}
                                accessibilityRole="button"
                                accessibilityLabel={t("editarPerfil.ilustracao")}
                            >
                                <Avatar name="" size={56} colors={cores} ilustracao />
                                <Text style={styles.opcaoText}>{t("editarPerfil.ilustracao")}</Text>
                            </Pressable>
                        ))}
                        <Button label={t("editarPerfil.daGaleria")} icon="images-outline" variant="suave" compact onPress={fotoDaGaleria} style={styles.linhaToda} />
                        <Text style={[styles.dica, styles.linhaToda]}>{t("editarPerfil.galeriaDica")}</Text>
                    </View>
                ) : null}

                {/* Capa do Perfil */}
                <View style={{ gap: 8 }}>
                    <Text style={styles.rotulo}>{t("editarPerfil.capa")}</Text>
                    <Photo colors={visivel.capaCores} foto={visivel.capaFoto ? { source: { uri: visivel.capaFoto.uri }, width: visivel.capaFoto.largura, height: visivel.capaFoto.altura } : undefined} height={96} radius={14} />
                    <Button label={t("editarPerfil.trocarCapa")} icon="color-palette-outline" variant="contorno" compact onPress={() => setEscolhendoCapa((v) => !v)} />
                </View>
                {escolhendoCapa ? (
                    <View style={styles.galeria}>
                        {CAPAS.map((cores) => (
                            <Pressable
                                key={cores.join()}
                                onPress={() => usarCapa({ tipo: "cores", cores })}
                                style={styles.opcaoCapa}
                                accessibilityRole="button"
                                accessibilityLabel={t("editarPerfil.capaCor")}
                                accessibilityState={{ selected: !visivel.capaFoto && visivel.capaCores.join() === cores.join() }}
                            >
                                <Photo colors={cores} height={44} radius={10} />
                                {!visivel.capaFoto && visivel.capaCores.join() === cores.join() ? <Ionicons name="checkmark-circle" size={18} color={c.primaryDark} style={styles.capaOk} /> : null}
                            </Pressable>
                        ))}
                        <Button label={t("editarPerfil.daGaleria")} icon="images-outline" variant="suave" compact onPress={capaDaGaleria} style={styles.linhaToda} />
                        <Text style={[styles.dica, styles.linhaToda]}>{t("editarPerfil.galeriaDica")}</Text>
                    </View>
                ) : null}

                <Campo rotulo={t("editarPerfil.nome")} valor={nome} onMudar={setNome} />
                <View style={{ gap: 4 }}>
                    <Campo rotulo={t("editarPerfil.arroba")} valor={visivel.handle} editavel={false} />
                    <Text style={styles.dica}>{t("editarPerfil.arrobaDica")}</Text>
                </View>
                <Campo rotulo={t("editarPerfil.email")} valor={user.email} editavel={false} />
                <Campo rotulo={t("editarPerfil.bio")} dica={t("editarPerfil.bioDica")} valor={bio} onMudar={setBio} multiline />
                <Campo rotulo={t("editarPerfil.cidade")} dica={t("editarPerfil.cidadeDica")} valor={cidade} onMudar={setCidade} />

                <Button label={t("editarPerfil.salvar")} icon="checkmark-circle" onPress={salvar} />
            </ScrollView>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
    voltar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    titulo: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    corpo: { padding: 16, gap: 16, paddingBottom: 40 },
    conta: { flexDirection: "row", gap: 8, backgroundColor: c.primarySoft, borderRadius: theme.borderRadius.md, padding: 12 },
    contaText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: c.primaryDark },
    fotoBloco: { flexDirection: "row", alignItems: "center", gap: 16 },
    galeria: { flexDirection: "row", flexWrap: "wrap", gap: 10, backgroundColor: c.surface, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: c.border, padding: 12 },
    opcaoFoto: { alignItems: "center", gap: 4, width: 72 },
    opcaoCapa: { width: "30%", flexGrow: 1 },
    capaOk: { position: "absolute", top: 4, right: 4 },
    opcaoText: { fontSize: 11.5, color: c.text.secondary, textAlign: "center" },
    rotulo: { fontSize: 13, fontWeight: "700", color: c.text.primary },
    dica: { fontSize: 12.5, color: c.text.secondary, lineHeight: 17 },
    input: { height: 48, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 14, fontSize: 15, color: c.text.primary },
    inputFixo: { backgroundColor: c.background, color: c.text.secondary },
    linhaToda: { width: "100%" },
});
