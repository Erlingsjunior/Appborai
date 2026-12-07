/**
 * 💾 "Salvar meu e-mail" na Entrada. Guarda SÓ o e-mail no aparelho; a senha nunca.
 * Caixa marcada ao entrar → guarda. Desmarcada → apaga o que estava guardado.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE = "borai.emailSalvo.v1";

export async function lerEmailSalvo(): Promise<string | null> {
    try {
        return (await AsyncStorage.getItem(CHAVE)) || null;
    } catch {
        return null;
    }
}

export async function lembrarEmail(email: string, lembrar: boolean): Promise<void> {
    try {
        if (lembrar && email.trim()) await AsyncStorage.setItem(CHAVE, email.trim());
        else await AsyncStorage.removeItem(CHAVE);
    } catch {
        // sem espaço ou sem permissão: segue sem guardar
    }
}
