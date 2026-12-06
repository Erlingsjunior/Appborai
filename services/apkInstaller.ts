/**
 * ⬇️ apkInstaller: leva o viajante até o APK novo.
 * Hoje abre o endereço do APK no navegador; o Android baixa e instala por cima
 * (reservas e favoritos ficam). Nunca lança erro.
 */
import { Linking } from "react-native";

export async function downloadAndInstallApk(apkUrl: string, _onProgress?: (fraction: number) => void): Promise<boolean> {
    try {
        await Linking.openURL(apkUrl);
        return true;
    } catch {
        return false;
    }
}
