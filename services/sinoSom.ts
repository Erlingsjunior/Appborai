/**
 * 🛎️ Som e toque do sino de balcão: um "plim" curto (assets/sons/sino.wav, feito aqui no projeto)
 * e uma vibração leve. O som só toca com a chave "Som do sino" ligada no Perfil.
 * - iOS: respeita a chave de silencioso do aparelho (playsInSilentMode: false).
 * - Android: segue o volume de mídia; não interrompe a música de outro app (mixWithOthers).
 * Qualquer falha de áudio é ignorada: o sino nunca trava o app.
 */
import { Platform, Vibration } from "react-native";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";

let player: AudioPlayer | null = null;
let modoPronto: Promise<void> | null = null;

function prepararModo() {
    modoPronto ??= setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers", shouldPlayInBackground: false }).catch(() => {});
    return modoPronto;
}

/** Toca o sino: vibra de leve sempre (fora da web) e faz o "plim" se `comSom`. */
export async function tocarSino(comSom: boolean) {
    if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {
            if (Platform.OS === "android") Vibration.vibrate(18);
        });
    }
    if (!comSom) return;
    try {
        await prepararModo();
        player ??= createAudioPlayer(require("@/assets/sons/sino.wav"));
        player.volume = 0.7;
        await player.seekTo(0);
        player.play();
    } catch {
        // sem áudio: segue só com a vibração
    }
}
