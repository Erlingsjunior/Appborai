/**
 * ❤️ Favoritos do viajante, guardados no aparelho:
 *  - lugares (o coração no cartão e na página do lugar; a lista abre pelo botão do topo);
 *  - fotos marcadas com estrela (aparecem primeiro no Perfil).
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE = "borai.favoritos.v1";

type FavoritosState = {
    lugares: string[];
    fotos: string[];
    carregado: boolean;
    alternarLugar: (id: string) => void;
    alternarFoto: (chave: string) => void;
    hydrate: () => Promise<void>;
};

export const useFavoritosStore = create<FavoritosState>((set, get) => {
    const salvar = () => {
        const { lugares, fotos } = get();
        AsyncStorage.setItem(CHAVE, JSON.stringify({ lugares, fotos })).catch(() => {});
    };
    const alterna = (lista: string[], x: string) => (lista.includes(x) ? lista.filter((y) => y !== x) : [x, ...lista]);
    return {
        lugares: [],
        fotos: [],
        carregado: false,
        alternarLugar: (id) => {
            set((s) => ({ lugares: alterna(s.lugares, id) }));
            salvar();
        },
        alternarFoto: (chave) => {
            set((s) => ({ fotos: alterna(s.fotos, chave) }));
            salvar();
        },
        hydrate: async () => {
            if (get().carregado) return;
            try {
                const raw = await AsyncStorage.getItem(CHAVE);
                const j = raw ? (JSON.parse(raw) as { lugares?: string[]; fotos?: string[] }) : {};
                set((s) => ({
                    lugares: [...s.lugares, ...(j.lugares ?? []).filter((x) => !s.lugares.includes(x))],
                    fotos: [...s.fotos, ...(j.fotos ?? []).filter((x) => !s.fotos.includes(x))],
                }));
            } catch {
                // começa vazio
            }
            set({ carregado: true });
        },
    };
});
