/**
 * 🏷️ Carteira de descontos do viajante (Perfil › Meus descontos), guardada no aparelho.
 * Quando o app falar com o motor, `guardar` vira `POST /viajante/descontos/:id/guardar`
 * e a lista vem de `GET /viajante/descontos`. Hoje a demonstração segue a mesma regra, sem internet.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Cupom, Desconto } from "@/types/borai";
import { guardarNaCarteira, type ResultadoGuardar } from "@/services/descontos";

const CHAVE = "borai.descontos.v1";

type DescontosState = {
    cupons: Cupom[];
    carregado: boolean;
    guardar: (desconto: Desconto, lugar: { id: string; name: string }) => ResultadoGuardar;
    hydrate: () => Promise<void>;
};

export const useDescontosStore = create<DescontosState>((set, get) => ({
    cupons: [],
    carregado: false,
    guardar: (desconto, lugar) => {
        const { cupons, resultado } = guardarNaCarteira(get().cupons, desconto, lugar, new Date());
        if (cupons !== get().cupons) {
            set({ cupons });
            AsyncStorage.setItem(CHAVE, JSON.stringify(cupons)).catch(() => {});
        }
        return resultado;
    },
    hydrate: async () => {
        if (get().carregado) return;
        try {
            const raw = await AsyncStorage.getItem(CHAVE);
            const salvos = raw ? (JSON.parse(raw) as Cupom[]) : [];
            // o que foi guardado antes de carregar fica na frente
            if (Array.isArray(salvos)) set((s) => ({ cupons: [...s.cupons, ...salvos.filter((x) => !s.cupons.some((c) => c.descontoId === x.descontoId))] }));
        } catch {
            // sem memória do aparelho: começa vazia
        }
        set({ carregado: true });
    },
}));
