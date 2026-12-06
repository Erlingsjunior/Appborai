/**
 * 🚀 appUpdateService: a ponte entre o app e a lógica pura (services/appUpdate/core.ts).
 * Lê o versionCode instalado (vem do app.json → android.versionCode) e o idioma do app.
 * Só roda no Android instalado: no web e no Expo Go não há APK para atualizar.
 */
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import { checkForUpdate as checar, type AppUpdateInfo, type Idioma } from "./appUpdate/core";

export type { AppUpdateInfo } from "./appUpdate/core";

/** versionCode instalado (embutido no build pelo app.json). 0 = ilegível. */
export function getInstalledVersionCode(): number {
    const code = Constants.expoConfig?.android?.versionCode;
    return typeof code === "number" ? code : 0;
}

const idiomaDe = (language: string): Idioma => (language.startsWith("en") ? "en" : language.startsWith("es") ? "es" : "pt");

export async function checkForUpdate(language: string): Promise<AppUpdateInfo | null> {
    if (Platform.OS !== "android") return null;
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null; // Expo Go
    return checar({ instalado: getInstalledVersionCode(), idioma: idiomaDe(language) });
}
