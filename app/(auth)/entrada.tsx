/**
 * 1 · Entrada — mesmo desenho do login da Tagged (app/(auth)/login.tsx de lá),
 * com a marca do Boraí e o aviso "use sua conta da Tagged".
 * "Criar conta" abre o cadastro (criar-conta.tsx), que cria a conta da Tagged.
 */
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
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
import { lembrarEmail, lerEmailSalvo } from "@/services/auth/emailSalvo";
import { voltaSegura } from "@/services/qr";

const c = theme.colors;

export default function Entrada() {
    const { t } = useI18n();
    const router = useRouter();
    const { voltar } = useLocalSearchParams<{ voltar?: string }>();
    const { login, isLoading, error, limparErro } = useAuthStore();
    const [showPassword, setShowPassword] = useState(false);
    const [remember, setRemember] = useState(true);
    const [notice, setNotice] = useState<string | null>(null);

    const schema = z.object({
        email: z.string().trim().email(t("entrada.erroEmail")),
        password: z.string().min(6, t("entrada.erroSenha")),
    });
    type Form = z.infer<typeof schema>;

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<Form>({
        resolver: zodResolver(schema),
        mode: "onBlur",
        defaultValues: { email: "", password: "" },
    });

    // E-mail guardado da última vez (só o e-mail; a senha nunca).
    useEffect(() => {
        let vivo = true;
        lerEmailSalvo().then((email) => {
            if (vivo && email) reset({ email, password: "" });
        });
        return () => {
            vivo = false;
        };
    }, [reset]);

    const onSubmit = handleSubmit(async ({ email, password }) => {
        await lembrarEmail(email, remember);
        const ok = await login(email, password);
        // veio do QR do Boraí (guardar o desconto): volta para lá
        if (ok) router.replace((voltaSegura(voltar) ?? "/inicio") as "/inicio");
    });

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.content}>
                <View style={styles.langRow}>
                    <LanguagePicker />
                </View>

                <View style={styles.brand}>
                    <Wordmark size={52} />
                    <Text style={styles.tagline}>{t("marca.frase")}</Text>
                </View>

                <View style={styles.tagged}>
                    <View style={styles.taggedBadge}>
                        <Text style={styles.taggedT}>T</Text>
                    </View>
                    <Text style={styles.taggedText}>
                        <Text style={{ fontWeight: "700" }}>{t("entrada.taggedTitulo")}</Text> {t("entrada.taggedTexto")}
                    </Text>
                </View>

                <Text style={styles.label}>{t("entrada.email")}</Text>
                <Controller
                    control={control}
                    name="email"
                    render={({ field: { value, onChange, onBlur } }) => (
                        <TextInput
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            autoCapitalize="none"
                            keyboardType="email-address"
                            autoComplete="email"
                            placeholder="voce@email.com"
                            placeholderTextColor={c.text.secondary}
                            style={[styles.input, errors.email && { borderColor: c.error }]}
                        />
                    )}
                />
                {errors.email ? <Text style={styles.fieldError}>{errors.email.message}</Text> : null}

                <Text style={styles.label}>{t("entrada.senha")}</Text>
                <View>
                    <Controller
                        control={control}
                        name="password"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <TextInput
                                value={value}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                secureTextEntry={!showPassword}
                                autoComplete="password"
                                placeholder="••••••••"
                                placeholderTextColor={c.text.secondary}
                                onSubmitEditing={onSubmit}
                                style={[styles.input, { paddingRight: 48 }, errors.password && { borderColor: c.error }]}
                            />
                        )}
                    />
                    <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        style={styles.eye}
                        accessibilityRole="button"
                        accessibilityLabel={t("entrada.mostrarSenha")}
                        hitSlop={8}
                    >
                        <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color={c.text.secondary} />
                    </Pressable>
                </View>
                {errors.password ? <Text style={styles.fieldError}>{errors.password.message}</Text> : null}

                <View style={styles.row}>
                    <Pressable style={styles.check} onPress={() => setRemember((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: remember }}>
                        <View style={[styles.box, remember && { backgroundColor: c.primary, borderColor: c.primary }]}>
                            {remember ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                        </View>
                        <Text style={styles.checkText}>{t("entrada.salvarEmail")}</Text>
                    </Pressable>
                    <Pressable onPress={() => setNotice(t("entrada.esqueciAviso"))} hitSlop={8}>
                        <Text style={styles.link}>{t("entrada.esqueci")}</Text>
                    </Pressable>
                </View>

                {error ? (
                    <View style={styles.erro} accessibilityRole="alert">
                        <Ionicons name="alert-circle" size={18} color={c.error} />
                        <Text style={styles.erroText}>{t(`entrada.erroLogin.${error}`)}</Text>
                    </View>
                ) : null}

                <Button label={t("entrada.entrarComTagged")} onPress={onSubmit} loading={isLoading} style={{ marginTop: 8 }} />
                <Button label={t("entrada.criarConta")} variant="contorno" onPress={() => {
                        limparErro();
                        router.push({ pathname: "/criar-conta", params: voltar ? { voltar } : {} });
                    }}
                    style={{ marginTop: 12 }}
                />
                {/* entrar é opcional: dá para ver o app primeiro e criar a conta depois */}
                <Pressable
                    onPress={() => {
                        limparErro();
                        if (router.canGoBack()) router.back();
                        else router.replace("/inicio");
                    }}
                    style={styles.agoraNao}
                    accessibilityRole="button"
                    hitSlop={8}
                >
                    <Text style={styles.agoraNaoTexto}>{t("entrada.agoraNao")}</Text>
                </Pressable>

                {notice ? (
                    <View style={styles.notice}>
                        <Ionicons name="information-circle" size={18} color={c.primary} />
                        <Text style={styles.noticeText}>{notice}</Text>
                    </View>
                ) : null}

                <Text style={styles.family}>Tagged · Blimey · Boraí</Text>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    agoraNao: { alignSelf: "center", marginTop: 18, paddingVertical: 6, paddingHorizontal: 12 },
    agoraNaoTexto: { color: c.primaryDark, fontWeight: "700", fontSize: 15, textDecorationLine: "underline" },
    content: { flex: 1, paddingHorizontal: 24, justifyContent: "center" },
    langRow: { position: "absolute", top: 12, right: 16 },
    brand: { alignItems: "center", marginBottom: 24 },
    tagline: { fontFamily: theme.font.medium, fontSize: 15, color: c.text.secondary, marginTop: 2 },
    tagged: {
        flexDirection: "row",
        gap: 12,
        alignItems: "center",
        backgroundColor: c.primarySoft,
        padding: 14,
        borderRadius: theme.borderRadius.md,
        marginBottom: 20,
    },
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
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 },
    check: { flexDirection: "row", alignItems: "center", gap: 8 },
    box: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: c.text.disabled, alignItems: "center", justifyContent: "center" },
    checkText: { fontSize: 14, color: c.text.primary },
    link: { color: c.primary, fontWeight: "600", fontSize: 14 },
    erro: { flexDirection: "row", gap: 8, alignItems: "center", padding: 12, borderRadius: theme.borderRadius.md, backgroundColor: "#FDECEA", marginBottom: 4 },
    erroText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: "#8A1C14" },
    notice: { flexDirection: "row", gap: 8, marginTop: 14, padding: 12, borderRadius: theme.borderRadius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    noticeText: { flex: 1, fontSize: 13, color: c.text.secondary, lineHeight: 18 },
    family: { textAlign: "center", color: c.text.secondary, fontSize: 12, marginTop: 24, letterSpacing: 0.5 },
});
