/**
 * 💡 Dicas do concierge vindas do motor (novas a cada vez). Sem motor ou sem resposta,
 * fica vazio e o concierge usa as conversas prontas de sempre (catalogo.conversations()).
 */
import { create } from "zustand";
import type { DemoConversation } from "@/types/borai";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { usePertoStore } from "@/stores/pertoStore";
import { corpoDicasPerto } from "@/services/perto";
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
            // Perto de mim com posição: POST com a posição no corpo (nunca na URL)
            const perto = usePertoStore.getState();
            const pos = perto.ligado && !cidade && !pais ? perto.pos : null;
            const resp = pos
                ? await chamarMotor<unknown>("/concierge/dicas", { metodo: "POST", corpo: corpoDicasPerto(pos, { n: 4, ja: get().mostradas, regiao }), ms: 6000 })
                : await chamarMotor<unknown>(caminhoDasDicas({ cidade, pais, regiao, n: 4, ja: get().mostradas }), { ms: 6000 });
            const dicas = dicasDoMotor(resp);
            if (!dicas.length) return [];
            set((s) => ({ dicas, mostradas: lembrarMostradas(s.mostradas, dicas.map((d) => d.id)) }));
            return dicas;
        } catch {
            return []; // fica com as dicas que já tinha (ou as conversas prontas)
        }
    },
}));
