/**
 * 👤 O que a pessoa mudou no perfil do Boraí (por conta), guardado no aparelho.
 * O resto vem da conta única (services/perfilBorai.ts). Nada aqui grava na conta do Tagged.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AjustesBorai } from "@/services/perfilBorai";

const CHAVE = "borai.perfil.v1";

type PerfilState = {
    porConta: Record<string, AjustesBorai>;
    carregado: boolean;
    salvar: (uid: string, ajustes: AjustesBorai) => void;
    hydrate: () => Promise<void>;
};

export const usePerfilStore = create<PerfilState>((set, get) => ({
    porConta: {},
    carregado: false,
    salvar: (uid, ajustes) => {
        const porConta = { ...get().porConta, [uid]: ajustes };
        set({ porConta });
        AsyncStorage.setItem(CHAVE, JSON.stringify(porConta)).catch(() => {});
    },
    hydrate: async () => {
        if (get().carregado) return;
        try {
            const raw = await AsyncStorage.getItem(CHAVE);
            const p = raw ? JSON.parse(raw) : {};
            if (p && typeof p === "object") set({ porConta: p });
        } catch {
            // sem memória do aparelho: segue só com a conta
        }
        set({ carregado: true });
    },
}));
