/**
 * ✍️ Criar conta — a conta nova é a da Tagged (o login único de Tagged, Blimey e Boraí).
 * Os mesmos campos e regras do cadastro da Tagged: e-mail, @, senha e a confirmação.
 * Quem já tem conta da Tagged volta para "Entrar" e usa a mesma.
 */
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { theme } from "@/constants/Theme";
import { Wordmark } from "@/components/Brand/Wordmark";
import { Button, LanguagePicker } from "@/components/UI";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { lembrarEmail } from "@/services/auth/emailSalvo";
import { APELIDO_MAX, APELIDO_MIN, SENHA_MIN, problemaNoApelido } from "@/services/auth/cadastroTagged";
import { loginDeVerdade } from "@/services/auth/taggedAuth";
import { voltaSegura } from "@/services/qr";

const c = theme.colors;

export default function CriarConta() {
    const { t } = useI18n();
    const router = useRouter();
    const { voltar } = useLocalSearchParams<{ voltar?: string }>();
    const { criarConta, isLoading, error, limparErro } = useAuthStore();
    const [mostrar, setMostrar] = useState(false);

    useEffect(() => {
        limparErro();
    }, [limparErro]);

    const schema = z
        .object({
            email: z.string().trim().email(t("entrada.erroEmail")),
            apelido: z.string().superRefine((v, ctx) => {
                const p = problemaNoApelido(v);
                if (p) ctx.addIssue({ code: "custom", message: t(`criar.apelido.${p}`, { min: APELIDO_MIN, max: APELIDO_MAX }) });
            }),
            senha: z.string().min(SENHA_MIN, t("entrada.erroSenha")),
            confirmar: z.string(),
        })
        .refine((v) => v.senha === v.confirmar, { message: t("criar.naoConfere"), path: ["confirmar"] });
    type Form = z.infer<typeof schema>;

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<Form>({ resolver: zodResolver(schema), mode: "onBlur", defaultValues: { email: "", apelido: "", senha: "", confirmar: "" } });

    const enviar = handleSubmit(async ({ email, apelido, senha }) => {
        const ok = await criarConta(email, senha, apelido);
        if (ok) {
            await lembrarEmail(email, true);
            router.replace((voltaSegura(voltar) ?? "/inicio") as "/inicio");
        }
    });

    const voltarParaEntrar = () => {
        limparErro();
        if (router.canGoBack()) router.back();
        else router.replace("/entrada");
    };

    const campo = (name: keyof Form, props: React.ComponentProps<typeof TextInput>) => (
        <Controller
            control={control}
            name={name}
            render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholderTextColor={c.text.secondary}
                    {...props}
                    style={[styles.input, props.style, errors[name] && { borderColor: c.error }]}
                />
            )}
        />
    );

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View style={styles.topo}>
                        <Pressable onPress={voltarParaEntrar} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("criar.voltar")} style={styles.voltar}>
                            <Ionicons name="chevron-back" size={22} color={c.primaryDark} />
                        </Pressable>
                        <LanguagePicker />
                    </View>

                    <View style={styles.brand}>
                        <Wordmark size={40} />
                        <Text style={styles.titulo}>{t("criar.titulo")}</Text>
                    </View>

                    <View style={styles.tagged}>
                        <View style={styles.taggedBadge}>
                            <Text style={styles.taggedT}>T</Text>
                        </View>
                        <Text style={styles.taggedText}>{t("criar.unica")}</Text>
                    </View>

                    {!loginDeVerdade ? (
                        <View style={styles.notice}>
                            <Ionicons name="information-circle" size={18} color={c.primary} />
                            <Text style={styles.noticeText}>{t("criar.semTagged")}</Text>
                        </View>
                    ) : null}

                    <Text style={styles.label}>{t("entrada.email")}</Text>
                    {campo("email", { autoCapitalize: "none", keyboardType: "email-address", autoComplete: "email", placeholder: "voce@email.com" })}
                    {errors.email ? <Text style={styles.fieldError}>{errors.email.message}</Text> : null}

                    <Text style={styles.label}>{t("criar.apelidoRotulo")}</Text>
                    {campo("apelido", { autoCapitalize: "none", autoCorrect: false, autoComplete: "username", placeholder: "seu.apelido", maxLength: APELIDO_MAX + 1 })}
                    {errors.apelido ? <Text style={styles.fieldError}>{errors.apelido.message}</Text> : <Text style={styles.dica}>{t("criar.apelidoDica")}</Text>}

                    <Text style={styles.label}>{t("entrada.senha")}</Text>
                    <View>
                        {campo("senha", { secureTextEntry: !mostrar, autoComplete: "password-new", placeholder: t("criar.senhaDica", { n: SENHA_MIN }), style: { paddingRight: 48 } })}
                        <Pressable onPress={() => setMostrar((v) => !v)} style={styles.eye} accessibilityRole="button" accessibilityLabel={t("entrada.mostrarSenha")} hitSlop={8}>
                            <Ionicons name={mostrar ? "eye-off-outline" : "eye-outline"} size={22} color={c.text.secondary} />
                        </Pressable>
                    </View>
                    {errors.senha ? <Text style={styles.fieldError}>{errors.senha.message}</Text> : null}

                    <Text style={styles.label}>{t("criar.confirmar")}</Text>
                    {campo("confirmar", { secureTextEntry: !mostrar, autoComplete: "password-new", placeholder: "••••••••", onSubmitEditing: enviar })}
                    {errors.confirmar ? <Text style={styles.fieldError}>{errors.confirmar.message}</Text> : null}

                    {error ? (
                        <View style={styles.erro} accessibilityRole="alert">
                            <Ionicons name="alert-circle" size={18} color={c.error} />
                            <Text style={styles.erroText}>{t(`criar.erro.${error}`)}</Text>
                        </View>
                    ) : null}

                    <Button label={t("criar.botao")} onPress={enviar} loading={isLoading} disabled={!loginDeVerdade} style={{ marginTop: 8 }} />
                    <Text style={styles.termos}>{t("criar.termos")}</Text>

                    <Pressable onPress={voltarParaEntrar} style={styles.jaTenho} accessibilityRole="button">
                        <Text style={styles.jaTenhoTexto}>
                            {t("criar.jaTenho")} <Text style={styles.link}>{t("criar.entrar")}</Text>
                        </Text>
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 24, paddingBottom: 32, flexGrow: 1 },
    topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 12 },
    voltar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    brand: { alignItems: "center", marginTop: 8, marginBottom: 18 },
    titulo: { fontFamily: theme.font.brand, fontSize: 24, color: c.text.primary, marginTop: 6 },
    tagged: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: c.primarySoft, padding: 14, borderRadius: theme.borderRadius.md, marginBottom: 18 },
    taggedBadge: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#FF5722", alignItems: "center", justifyContent: "center" },
    taggedT: { color: "#fff", fontFamily: theme.font.brand, fontSize: 18 },
    taggedText: { flex: 1, color: c.primaryDark, fontSize: 14, lineHeight: 20 },
    label: { fontSize: 13, color: c.text.secondary, marginBottom: 6, fontWeight: "600" },
    input: {
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: theme.borderRadius.md,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: c.text.primary,
        marginBottom: 12,
    },
    eye: { position: "absolute", right: 14, top: 14 },
    fieldError: { color: c.error, fontSize: 12, marginTop: -6, marginBottom: 10 },
    dica: { color: c.text.secondary, fontSize: 12, marginTop: -6, marginBottom: 10 },
    erro: { flexDirection: "row", gap: 8, alignItems: "center", padding: 12, borderRadius: theme.borderRadius.md, backgroundColor: "#FDECEA", marginBottom: 4 },
    erroText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: "#8A1C14" },
    notice: { flexDirection: "row", gap: 8, marginBottom: 14, padding: 12, borderRadius: theme.borderRadius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    noticeText: { flex: 1, fontSize: 13, color: c.text.secondary, lineHeight: 18 },
    termos: { textAlign: "center", color: c.text.secondary, fontSize: 12, lineHeight: 17, marginTop: 12 },
    jaTenho: { alignItems: "center", marginTop: 18, paddingVertical: 6 },
    jaTenhoTexto: { fontSize: 14, color: c.text.primary },
    link: { color: c.primary, fontWeight: "700" },
});
