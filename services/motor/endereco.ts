/**
 * 🧭 Endereço do motor. O túnel do PC do Erling muda quando a máquina reinicia; o site publica o atual em
 *   https://appborai.com/motor.json  →  {"motor":"https://..."}
 * O app lê esse arquivo ao abrir e ao voltar do fundo, guarda o último endereço que funcionou e usa o
 * embutido no APK (EXPO_PUBLIC_BOTAI_MOTOR_URL) como reserva. Numa falha de rede, lê de novo e tenta outra vez.
 * Só aceita https em hosts conhecidos (nunca um endereço qualquer vindo da rede).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { enderecoAceito, lerMotorJson, limpar, MOTOR_JSON } from "./enderecoRegras";
export { enderecoAceito, lerMotorJson, MOTOR_JSON };

const CHAVE = "borai.motor.v1";
const EMBUTIDO = limpar(process.env.EXPO_PUBLIC_BOTAI_MOTOR_URL);

let atual = EMBUTIDO;
let lendo: Promise<string> | null = null;

export const enderecoDoMotor = () => atual;
export const motorConfigurado = () => !!atual;

/** Ao abrir: o último que funcionou (se ainda for aceito) e já busca o motor.json. */
export async function carregarEndereco(): Promise<void> {
    try {
        const salvo = enderecoAceito(await AsyncStorage.getItem(CHAVE));
        if (salvo) atual = salvo;
    } catch {}
    void atualizarEndereco();
}

/** Lê o motor.json (uma leitura por vez). Devolve o endereço em uso depois da leitura. */
export function atualizarEndereco(): Promise<string> {
    if (!lendo) {
        lendo = (async () => {
            const controle = new AbortController();
            const relogio = setTimeout(() => controle.abort(), 6000);
            try {
                const r = await fetch(`${MOTOR_JSON}?t=${Date.now()}`, { headers: { Accept: "application/json" }, signal: controle.signal });
                const novo = r.ok ? lerMotorJson(await r.json().catch(() => null)) : null;
                if (novo) atual = novo;
            } catch {
                // sem rede ou site fora: fica com o que já tinha
            } finally {
                clearTimeout(relogio);
                lendo = null;
            }
            return atual;
        })();
    }
    return lendo;
}

/** Chamado depois de uma resposta boa do motor: esse endereço funciona. */
export function enderecoFuncionou(base: string): void {
    if (base && enderecoAceito(base)) AsyncStorage.setItem(CHAVE, base).catch(() => {});
}
