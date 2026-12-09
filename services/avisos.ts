/**
 * 🔔 Avisos da agenda: 1 h, 30 min e 15 min antes de cada reserva confirmada.
 * São notificações LOCAIS, agendadas no próprio celular: chegam sem internet e sem o motor.
 * Reserva que muda de horário é reagendada; cancelada ou recusada, o aviso some.
 * O aviso tem o botão "Traçar rota": um toque abre o Waze ou o Google Maps (é o único "sim" da pessoa).
 */
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { t } from "@/services/i18nService";
import { catalogo } from "@/services/catalogo";
import { montarAgenda, planejarAvisos, textoEmQuanto } from "@/services/agenda";
import { vocativo, TRATAMENTOS } from "@/services/concierge/tratamento";
import { usePrefsStore } from "@/stores/prefsStore";
import { useAuthStore } from "@/stores/authStore";
import type { Booking } from "@/types/borai";

const CANAL = "avisos-reserva";
const CATEGORIA = "aviso-reserva";
export const ACAO_ROTA = "rota";
const PREFIXO = "borai-aviso:";

let preparado = false;

/** Canal (Android) e o botão "Traçar rota". Uma vez por abertura do app. */
export async function prepararAvisos() {
    if (preparado || Platform.OS === "web") return;
    preparado = true;
    Notifications.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    try {
        if (Platform.OS === "android") {
            await Notifications.setNotificationChannelAsync(CANAL, {
                name: t("avisos.canal"),
                importance: Notifications.AndroidImportance.HIGH,
                vibrationPattern: [0, 250, 150, 250],
            });
        }
        await Notifications.setNotificationCategoryAsync(CATEGORIA, [
            { identifier: ACAO_ROTA, buttonTitle: t("avisos.tracarRota"), options: { opensAppToForeground: true } },
        ]);
    } catch {
        // sem o canal/botão o aviso ainda chega, só sem o botão
    }
}

export type PermissaoAvisos = "permitida" | "negada" | "perguntar";

export async function permissaoDosAvisos(): Promise<PermissaoAvisos> {
    if (Platform.OS === "web") return "negada";
    const p = await Notifications.getPermissionsAsync();
    if (p.granted) return "permitida";
    return p.canAskAgain ? "perguntar" : "negada";
}

/** A pessoa tocou em "Quero os avisos": pede a permissão (nunca sozinho, sem explicar). */
export async function pedirPermissaoDosAvisos(): Promise<boolean> {
    if (Platform.OS === "web") return false;
    await prepararAvisos();
    const p = await Notifications.requestPermissionsAsync();
    if (p.granted) await sincronizarAvisos();
    return p.granted;
}

const palavras = () => Object.fromEntries(TRATAMENTOS.filter((k) => k !== "nome").map((k) => [k, t(`sino.palavras.${k}`)]));

function textoDoAviso(b: Booking, min: number, inicio: Date) {
    const place = catalogo.place(b.placeId);
    const prefs = usePrefsStore.getState();
    const trat = vocativo(prefs.tratamento, palavras(), useAuthStore.getState().user?.name ?? "", prefs.tratamentoComNome);
    const q = textoEmQuanto(min);
    const quanto = t(`agenda.em.${q.chave}`, { h: q.h, m: q.m });
    const hora = `${String(inicio.getHours()).padStart(2, "0")}:${String(inicio.getMinutes()).padStart(2, "0")}`;
    return {
        title: t("avisos.titulo", { trat }),
        body: t("avisos.texto", { quanto, lugar: place?.name ?? t("agenda.reserva"), hora }),
    };
}

let rodando: Promise<void> | null = null;

/** Deixa agendados exatamente os avisos que devem existir (cancela os que sobraram). */
export function sincronizarAvisos(): Promise<void> {
    if (Platform.OS === "web") return Promise.resolve();
    if (rodando) return rodando.then(() => sincronizarAvisos());
    rodando = (async () => {
        try {
            const p = await Notifications.getPermissionsAsync();
            if (!p.granted) return;
            await prepararAvisos();
            const agora = new Date();
            const reservas = (await import("@/stores/bookingsStore")).useBookingsStore.getState().bookings;
            const plano = planejarAvisos(montarAgenda(reservas, (id) => catalogo.place(id)?.category, agora), agora);
            const querIds = new Set(plano.map((a) => a.id));
            const agendados = await Notifications.getAllScheduledNotificationsAsync();
            const temIds = new Set<string>();
            for (const n of agendados) {
                if (!n.identifier.startsWith(PREFIXO)) continue;
                if (querIds.has(n.identifier)) temIds.add(n.identifier);
                else await Notifications.cancelScheduledNotificationAsync(n.identifier);
            }
            for (const a of plano) {
                if (temIds.has(a.id)) continue;
                const b = reservas.find((x) => x.id === a.bookingId);
                if (!b) continue;
                await Notifications.scheduleNotificationAsync({
                    identifier: a.id,
                    content: { ...textoDoAviso(b, a.min, a.inicio), data: { bookingId: b.id, tipo: "aviso-reserva" }, categoryIdentifier: CATEGORIA },
                    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.quando, channelId: CANAL },
                });
            }
        } catch {
            // um aviso que não agendou agora tenta de novo na próxima mudança das reservas
        } finally {
            rodando = null;
        }
    })();
    return rodando;
}

/** Quantos avisos estão agendados (para a tela da agenda dizer "3 avisos ligados"). */
export async function avisosAgendados(): Promise<number> {
    if (Platform.OS === "web") return 0;
    try {
        return (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(PREFIXO)).length;
    } catch {
        return 0;
    }
}
