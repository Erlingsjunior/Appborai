/**
 * ⬇️ apkInstaller: baixa o APK novo DENTRO do app (com progresso) e abre o instalador do Android.
 * Mesmo caminho da Tagged (v1.4.47 + correção v1.6.1): o download de ~100 MB pelo Chrome
 * às vezes trava em 100% e o "abrir" nunca aparece.
 *
 * Não burla a segurança: na primeira vez o Android pede para autorizar o Boraí a instalar
 * (permissão REQUEST_INSTALL_PACKAGES, no app.json) e sempre mostra "Instalar?".
 *
 * Nunca lança erro: devolve true (instalador aberto) ou false (o aviso mostra "tente de novo").
 * Na segunda falha seguida, abre o navegador como plano B, para nunca ficar pior que antes.
 */
import { Linking, Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";
import { respostaEhApk } from "@/services/appUpdate/core";

const FLAG_GRANT_READ_URI_PERMISSION = 1;
const APK_TYPE = "application/vnd.android.package-archive";
let falhasSeguidas = 0;

async function pelaWeb(apkUrl: string): Promise<boolean> {
    try {
        await Linking.openURL(apkUrl);
        return true;
    } catch {
        return false;
    }
}

export async function downloadAndInstallApk(apkUrl: string, onProgress?: (fraction: number) => void): Promise<boolean> {
    if (Platform.OS !== "android") return pelaWeb(apkUrl);
    if (falhasSeguidas >= 1) {
        falhasSeguidas = 0;
        return pelaWeb(apkUrl);
    }
    const dir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
    if (!dir) return pelaWeb(apkUrl);
    const dest = `${dir}borai-update.apk`;
    try {
        // Apaga um APK anterior: nunca instalar uma versão velha por engano.
        await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
        const download = FileSystem.createDownloadResumable(apkUrl, dest, {}, (p) => {
            const total = p.totalBytesExpectedToWrite;
            if (onProgress && total > 0) onProgress(Math.min(1, p.totalBytesWritten / total));
        });
        const result = await download.downloadAsync();
        if (!result?.uri) throw new Error("sem arquivo");

        const ctype = String(result.headers?.["content-type"] ?? result.headers?.["Content-Type"] ?? "");
        const info = await FileSystem.getInfoAsync(result.uri);
        const bytes = info.exists ? ((info as { size?: number }).size ?? 0) : 0;
        if (!respostaEhApk(result.status ?? 0, ctype, bytes)) {
            await FileSystem.deleteAsync(result.uri, { idempotent: true }).catch(() => {});
            throw new Error(`não é APK (${result.status}, ${ctype}, ${bytes} bytes)`);
        }

        // content:// pelo FileProvider do expo-file-system (já entra no manifest sozinho).
        const contentUri = await FileSystem.getContentUriAsync(result.uri);
        await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
            data: contentUri,
            type: APK_TYPE,
            flags: FLAG_GRANT_READ_URI_PERMISSION,
        });
        falhasSeguidas = 0;
        return true;
    } catch {
        falhasSeguidas += 1;
        return false;
    }
}
