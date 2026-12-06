/**
 * ⚙️ Preferências da pessoa guardadas no aparelho: como o concierge a trata e o som do sino.
 * O tratamento nunca é adivinhado: null = ainda não escolheu (o concierge pergunta no primeiro toque).
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Tratamento } from "@/services/concierge/tratamento";

const CHAVE = "borai.prefs.v1";

type Prefs = { tratamento: Tratamento | null; somDoSino: boolean };
type PrefsState = Prefs & {
    carregado: boolean;
    setTratamento: (t: Tratamento) => void;
    setSomDoSino: (v: boolean) => void;
    hydrate: () => Promise<void>;
};

const salvar = (p: Prefs) => AsyncStorage.setItem(CHAVE, JSON.stringify(p)).catch(() => {});

export const usePrefsStore = create<PrefsState>((set, get) => ({
    tratamento: null,
    somDoSino: true,
    carregado: false,
    setTratamento: (tratamento) => {
        set({ tratamento });
        salvar({ tratamento, somDoSino: get().somDoSino });
    },
    setSomDoSino: (somDoSino) => {
        set({ somDoSino });
        salvar({ tratamento: get().tratamento, somDoSino });
    },
    hydrate: async () => {
        if (get().carregado) return;
        try {
            const raw = await AsyncStorage.getItem(CHAVE);
            const p = raw ? (JSON.parse(raw) as Partial<Prefs>) : {};
            set({ tratamento: p.tratamento ?? null, somDoSino: p.somDoSino ?? true });
        } catch {
            // sem memória do aparelho: segue com o padrão
        }
        set({ carregado: true });
    },
}));
