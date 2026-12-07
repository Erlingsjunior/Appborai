/**
 * ✏️ Editar perfil — página do próprio Boraí (nunca abre o Tagged).
 * Tudo vem preenchido da conta única (nome, @, foto, bio, cidade). O que muda aqui vale só no Boraí.
 * A foto é por app: ao trocar, a pessoa escolhe "Usar só no Boraí" ou "Usar no Boraí e no Tagged".
 * Sem o login de verdade (Firebase), nada é gravado na conta do Tagged: a escolha fica anotada.
 */
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Avatar, Button } from "@/components/UI";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { usePerfilStore } from "@/stores/perfilStore";
import { ajustesDoFormulario, ILUSTRACOES, perfilVisivel, trocarFoto, type ContaUnica, type FotoBorai } from "@/services/perfilBorai";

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
    /** foto escolhida, esperando a pessoa dizer onde usar */
    const [novaFoto, setNovaFoto] = useState<FotoBorai | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);

    if (!user) {
        return (
            <SafeAreaView style={styles.safe}>
                <Text style={[styles.dica, { padding: 24 }]}>{t("editarPerfil.semLogin")}</Text>
            </SafeAreaView>
        );
    }

    const usarFoto = (escopo: "borai" | "ambos") => {
        if (!novaFoto) return;
        salvarAjustes(user.uid, trocarFoto(ajustes, novaFoto, escopo));
        setNovaFoto(null);
        setEscolhendo(false);
        // Sem o login de verdade, nada vai para o Tagged: fica anotado e a pessoa sabe disso.
        setAviso(escopo === "ambos" ? t("editarPerfil.taggedPendente") : null);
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
                        <Button label={t("editarPerfil.trocarFoto")} icon="image-outline" variant="contorno" compact onPress={() => setEscolhendo((v) => !v)} />
                    </View>
                </View>

                {escolhendo ? (
                    <View style={styles.galeria}>
                        <Pressable
                            onPress={() => setNovaFoto({ tipo: "conta" })}
                            style={styles.opcaoFoto}
                            accessibilityRole="button"
                            accessibilityLabel={t("editarPerfil.fotoDaConta")}
                        >
                            <Avatar name={visivel.nome} size={56} photo={user.photoURL} ilustracao />
                            <Text style={styles.opcaoText}>{t("editarPerfil.fotoDaConta")}</Text>
                        </Pressable>
                        {ILUSTRACOES.map((cores) => (
                            <Pressable
                                key={cores.join()}
                                onPress={() => setNovaFoto({ tipo: "ilustracao", cores })}
                                style={styles.opcaoFoto}
                                accessibilityRole="button"
                                accessibilityLabel={t("editarPerfil.ilustracao")}
                            >
                                <Avatar name="" size={56} colors={cores} ilustracao />
                                <Text style={styles.opcaoText}>{t("editarPerfil.ilustracao")}</Text>
                            </Pressable>
                        ))}
                        <Text style={styles.dica}>{t("editarPerfil.galeriaEmBreve")}</Text>
                    </View>
                ) : null}

                {aviso ? (
                    <View style={styles.aviso}>
                        <Ionicons name="information-circle-outline" size={16} color="#7A4F0E" />
                        <Text style={styles.avisoText}>{aviso}</Text>
                    </View>
                ) : null}

                <Campo rotulo={t("editarPerfil.nome")} valor={nome} onMudar={setNome} />
                <View style={{ gap: 4 }}>
                    <Campo rotulo={t("editarPerfil.arroba")} valor={visivel.handle} editavel={false} />
                    <Text style={styles.dica}>{t("editarPerfil.arrobaDica")}</Text>
                </View>
                <Campo rotulo={t("editarPerfil.bio")} dica={t("editarPerfil.bioDica")} valor={bio} onMudar={setBio} multiline />
                <Campo rotulo={t("editarPerfil.cidade")} dica={t("editarPerfil.cidadeDica")} valor={cidade} onMudar={setCidade} />

                <Button label={t("editarPerfil.salvar")} icon="checkmark-circle" onPress={salvar} />
            </ScrollView>

            {/* Trocou a foto: onde usar? Nunca muda a foto do Tagged sem esta escolha. */}
            <Modal visible={!!novaFoto} transparent animationType="fade" onRequestClose={() => setNovaFoto(null)}>
                <View style={styles.fundo}>
                    <View style={styles.folha}>
                        {novaFoto ? (
                            <Avatar
                                name={visivel.nome}
                                size={72}
                                photo={novaFoto.tipo === "conta" ? user.photoURL : null}
                                colors={novaFoto.tipo === "ilustracao" ? novaFoto.cores : undefined}
                                ilustracao
                            />
                        ) : null}
                        <Text style={styles.folhaTitulo}>{t("editarPerfil.ondeUsar")}</Text>
                        <Button label={t("editarPerfil.soBorai")} icon="phone-portrait-outline" onPress={() => usarFoto("borai")} style={{ alignSelf: "stretch" }} />
                        <Button label={t("editarPerfil.ambos")} icon="copy-outline" variant="contorno" onPress={() => usarFoto("ambos")} style={{ alignSelf: "stretch" }} />
                        <Button label={t("editarPerfil.cancelar")} variant="suave" onPress={() => setNovaFoto(null)} style={{ alignSelf: "stretch" }} />
                    </View>
                </View>
            </Modal>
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
    opcaoText: { fontSize: 11.5, color: c.text.secondary, textAlign: "center" },
    rotulo: { fontSize: 13, fontWeight: "700", color: c.text.primary },
    dica: { fontSize: 12.5, color: c.text.secondary, lineHeight: 17 },
    input: { height: 48, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 14, fontSize: 15, color: c.text.primary },
    inputFixo: { backgroundColor: c.background, color: c.text.secondary },
    aviso: { flexDirection: "row", gap: 8, backgroundColor: c.sunSoft, borderRadius: theme.borderRadius.md, padding: 12 },
    avisoText: { flex: 1, fontSize: 13, lineHeight: 18, color: "#7A4F0E" },
    fundo: { flex: 1, backgroundColor: "rgba(22,25,28,0.45)", justifyContent: "flex-end" },
    folha: { backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, alignItems: "center" },
    folhaTitulo: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary, marginBottom: 4 },
});
