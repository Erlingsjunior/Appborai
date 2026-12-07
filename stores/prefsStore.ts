/**
 * ⚙️ Preferências da pessoa guardadas no aparelho: como o concierge a trata e o som do sino.
 * Também a régua do chat: região e gasto máximo por item (R$ 200 a R$ 50 mil).
 * E se a pessoa já viu a apresentação (as telas de deslizar da primeira abertura).
 * O tratamento nunca é adivinhado: null = ainda não escolheu (o concierge pergunta no primeiro toque).
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Tratamento } from "@/services/concierge/tratamento";
import { GASTO_MAX, type RegiaoRegua } from "@/services/concierge/foco";

const CHAVE = "borai.prefs.v1";

type Prefs = { tratamento: Tratamento | null; somDoSino: boolean; regiao: RegiaoRegua; gastoMax: number; viuApresentacao: boolean };
type PrefsState = Prefs & {
    carregado: boolean;
    setTratamento: (t: Tratamento) => void;
    setSomDoSino: (v: boolean) => void;
    setRegiao: (r: RegiaoRegua) => void;
    setGastoMax: (v: number) => void;
    /** true = já viu (não mostra mais); false = mostra de novo na próxima abertura (chave do Perfil). */
    setViuApresentacao: (v?: boolean) => void;
    hydrate: () => Promise<void>;
};

const salvar = (p: Prefs) => AsyncStorage.setItem(CHAVE, JSON.stringify(p)).catch(() => {});

export const usePrefsStore = create<PrefsState>((set, get) => {
    const prefs = (): Prefs => { const { tratamento, somDoSino, regiao, gastoMax, viuApresentacao } = get(); return { tratamento, somDoSino, regiao, gastoMax, viuApresentacao }; };
    return {
    tratamento: null,
    somDoSino: true,
    regiao: "",
    gastoMax: GASTO_MAX,
    viuApresentacao: false,
    carregado: false,
    setTratamento: (tratamento) => {
        set({ tratamento });
        salvar({ ...prefs(), tratamento });
    },
    setSomDoSino: (somDoSino) => {
        set({ somDoSino });
        salvar({ ...prefs(), somDoSino });
    },
    setRegiao: (regiao) => {
        set({ regiao });
        salvar({ ...prefs(), regiao });
    },
    setGastoMax: (gastoMax) => {
        set({ gastoMax });
        salvar({ ...prefs(), gastoMax });
    },
    setViuApresentacao: (viuApresentacao = true) => {
        set({ viuApresentacao });
        salvar({ ...prefs(), viuApresentacao });
    },
    hydrate: async () => {
        if (get().carregado) return;
        try {
            const raw = await AsyncStorage.getItem(CHAVE);
            const p = raw ? (JSON.parse(raw) as Partial<Prefs>) : {};
            set({ tratamento: p.tratamento ?? null, somDoSino: p.somDoSino ?? true, regiao: p.regiao ?? "", gastoMax: typeof p.gastoMax === "number" && p.gastoMax > 0 ? p.gastoMax : GASTO_MAX, viuApresentacao: p.viuApresentacao === true });
        } catch {
            // sem memória do aparelho: segue com o padrão
        }
        set({ carregado: true });
    },
};
});
