import React, { useEffect, useState } from "react";
import { AppState, Platform, StyleSheet, View } from "react-native";
import { Stack, router } from "expo-router";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts, Poppins_500Medium, Poppins_600SemiBold, Poppins_800ExtraBold } from "@expo-google-fonts/poppins";
import { theme } from "@/constants/Theme";
import { useI18nStore } from "@/stores/i18nStore";
import { useConciergeStore } from "@/stores/conciergeStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { usePertoStore } from "@/stores/pertoStore";
import { usePerfilStore } from "@/stores/perfilStore";
import { useDescontosStore } from "@/stores/descontosStore";
import { useAuthStore } from "@/stores/authStore";
import { useBookingsStore } from "@/stores/bookingsStore";
import { useMotorStore } from "@/stores/motorStore";
import { useFavoritosStore } from "@/stores/favoritosStore";
import { UpdateModal } from "@/components/UpdateModal";
import { checkForUpdate, type AppUpdateInfo } from "@/services/appUpdateService";
import { atualizarEndereco, carregarEndereco, enderecoDoMotor } from "@/services/motor/endereco";
import { ACAO_ROTA, prepararAvisos, sincronizarAvisos } from "@/services/avisos";
import { rotaDaReserva } from "@/services/abrirRota";

/**
 * Toque num aviso de reserva: o botão "Traçar rota" abre o Waze/Maps direto;
 * tocar no aviso abre a Agenda já nessa reserva. As reservas mudaram: os avisos acompanham.
 */
function useAvisosDasReservas() {
    useEffect(() => {
        if (Platform.OS === "web") return;
        prepararAvisos();
        const abrir = (r: Notifications.NotificationResponse | null) => {
            const id = r?.notification.request.content.data?.bookingId;
            if (typeof id !== "string") return;
            const b = useBookingsStore.getState().bookings.find((x) => x.id === id);
            if (r!.actionIdentifier === ACAO_ROTA && b) {
                rotaDaReserva(b).then((ok) => {
                    if (!ok) router.push({ pathname: "/reservas", params: { reserva: id } });
                });
                return;
            }
            router.push({ pathname: "/reservas", params: { reserva: id } });
        };
        // o app estava fechado e abriu pelo aviso
        Notifications.getLastNotificationResponseAsync().then(abrir).catch(() => {});
        const sub = Notifications.addNotificationResponseReceivedListener(abrir);
        let antes = useBookingsStore.getState().bookings;
        const fim = useBookingsStore.subscribe((st) => {
            if (st.bookings === antes) return;
            antes = st.bookings;
            sincronizarAvisos();
        });
        sincronizarAvisos();
        return () => {
            sub.remove();
            fim();
        };
    }, []);
}

/** Só no web em desenvolvimento: ?aviso-update=1 (ou =obrigatorio) mostra o aviso, para conferir o visual. */
function avisoDeTeste(): AppUpdateInfo | null {
    if (!__DEV__ || Platform.OS !== "web" || typeof window === "undefined") return null;
    const m = window.location.search.match(/aviso-update=(\w+)/);
    if (!m) return null;
    return {
        version: "0.1.3",
        versionCode: 99,
        apkUrl: "https://github.com/Erlingsjunior/borai-releases/releases/latest/download/borai-latest.apk",
        mandatory: m[1] === "obrigatorio",
        notes: ["Explorar com ordem \"Para você\" e grade de fotos", "Perfil com álbuns das experiências", "Correções pequenas"],
    };
}

/**
 * 🚀 Versão nova no GitHub Releases → aviso (mesmo ritmo da Tagged): 3 tentativas
 * (3,5 s / 15 s / 45 s depois de abrir) e de novo ao voltar para o app (no máx. 1× a cada 10 min).
 * Achou, para. Falhou, o app segue: nunca mostra erro.
 */
function useAvisoDeAtualizacao(language: string) {
    const [info, setInfo] = useState<AppUpdateInfo | null>(avisoDeTeste);
    useEffect(() => {
        let achou = false;
        let ultima = 0;
        const rodar = () => {
            if (achou) return;
            ultima = Date.now();
            checkForUpdate(language)
                .then((novo) => {
                    if (novo) {
                        achou = true;
                        setInfo(novo);
                    }
                })
                .catch(() => {});
        };
        const timers = [3500, 15000, 45000].map((ms) => setTimeout(rodar, ms));
        const sub = AppState.addEventListener("change", (st) => {
            if (st === "active" && Date.now() - ultima > 10 * 60 * 1000) rodar();
        });
        return () => {
            timers.forEach(clearTimeout);
            sub.remove();
        };
    }, [language]);
    return info;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
    const [loaded] = useFonts({ Poppins_500Medium, Poppins_600SemiBold, Poppins_800ExtraBold });
    const hydrate = useI18nStore((s) => s.hydrate);
    const language = useI18nStore((s) => s.language);
    const update = useAvisoDeAtualizacao(language);
    const [updateDispensado, setUpdateDispensado] = useState(false);
    useAvisosDasReservas();

    useEffect(() => {
        hydrate();
        useConciergeStore.getState().hydrate();
        usePrefsStore.getState().hydrate();
        usePertoStore.getState().hydrate();
        usePerfilStore.getState().hydrate();
        useDescontosStore.getState().hydrate();
        useFavoritosStore.getState().hydrate();
        // login guardado no aparelho (renova o token sozinho) e a vitrine dos parceiros de verdade
        useAuthStore.getState().restaurar();
        // endereço do motor: o último que funcionou e o motor.json do site (o túnel muda quando o PC reinicia)
        carregarEndereco().finally(() => useMotorStore.getState().carregarLugares());
        // ao voltar do fundo, confere o endereço; se mudou, recarrega a vitrine
        const sub = AppState.addEventListener("change", (st) => {
            if (st !== "active") return;
            const antes = enderecoDoMotor();
            atualizarEndereco().then((agora) => {
                if (agora !== antes) useMotorStore.getState().carregarLugares();
            });
        });
        return () => sub.remove();
    }, [hydrate]);

    // Com a pessoa logada: pedidos, comentários e cupons dos parceiros de verdade.
    const uid = useAuthStore((s) => s.user?.uid);
    useEffect(() => {
        if (!uid) return;
        useBookingsStore.getState().sincronizar();
        useDescontosStore.getState().sincronizar();
    }, [uid]);

    useEffect(() => {
        if (loaded) SplashScreen.hideAsync().catch(() => {});
    }, [loaded]);

    if (!loaded) return null;

    return (
        <SafeAreaProvider>
            <StatusBar style="dark" />
            {/* No computador, o app fica do tamanho de um celular, no meio da tela. */}
            <View style={styles.outer}>
                <View style={styles.phone}>
                    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />
                    {/* "Depois" cala até a próxima abertura; versão obrigatória não tem "Depois". */}
                    {update && (update.mandatory || !updateDispensado) ? <UpdateModal info={update} onClose={() => setUpdateDispensado(true)} /> : null}
                </View>
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    outer: { flex: 1, backgroundColor: Platform.OS === "web" ? "#E9E8E3" : theme.colors.background, alignItems: "center" },
    phone: {
        flex: 1,
        width: "100%",
        maxWidth: Platform.OS === "web" ? 480 : undefined,
        backgroundColor: theme.colors.background,
        overflow: "hidden",
    },
});
