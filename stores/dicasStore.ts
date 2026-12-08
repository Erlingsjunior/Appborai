/**
 * 💡 Dicas do concierge vindas do motor (novas a cada vez). Sem motor ou sem resposta,
 * fica vazio e o concierge usa as conversas prontas de sempre (catalogo.conversations()).
 */
import { create } from "zustand";
import type { DemoConversation } from "@/types/borai";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { caminhoDasDicas, dicasDoMotor, lembrarMostradas } from "@/services/concierge/dicas";

type DicasState = {
    dicas: DemoConversation[];
    /** ids já mostrados (vão em "ja", para o motor não repetir) */
    mostradas: string[];
    /** devolve as dicas novas (vazio se o motor não respondeu) */
    buscar: (filtro: { cidade?: string; pais?: string; regiao?: string }) => Promise<DemoConversation[]>;
};

export const useDicasStore = create<DicasState>((set, get) => ({
    dicas: [],
    mostradas: [],
    buscar: async ({ cidade, pais, regiao }) => {
        if (!motorLigado) return [];
        try {
            const resp = await chamarMotor<unknown>(caminhoDasDicas({ cidade, pais, regiao, n: 4, ja: get().mostradas }), { ms: 6000 });
            const dicas = dicasDoMotor(resp);
            if (!dicas.length) return [];
            set((s) => ({ dicas, mostradas: lembrarMostradas(s.mostradas, dicas.map((d) => d.id)) }));
            return dicas;
        } catch {
            return []; // fica com as dicas que já tinha (ou as conversas prontas)
        }
    },
}));
