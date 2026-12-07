/**
 * 🏷️ Carteira de descontos do viajante (Perfil › Meus descontos), guardada no aparelho.
 * Desconto de parceiro de verdade: `guardar` chama `POST /viajante/descontos/:id/guardar`
 * e a lista vem de `GET /viajante/descontos` (quem calcula validade e código é o motor).
 * Desconto da demonstração segue a mesma regra no aparelho, sem internet.
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Cupom, Desconto } from "@/types/borai";
import { guardarNaCarteira, type ResultadoGuardar } from "@/services/descontos";
import { catalogo } from "@/services/catalogo";
import { chamarMotor, ErroDoMotor, motorLigado } from "@/services/motor/cliente";
import { cupomDoMotor, juntarCupons } from "@/services/motor/formato";

const CHAVE = "borai.descontos.v1";

type DescontosState = {
    cupons: Cupom[];
    carregado: boolean;
    guardar: (desconto: Desconto, lugar: { id: string; name: string }) => Promise<ResultadoGuardar>;
    hydrate: () => Promise<void>;
    /** Lê a carteira no motor (cupons dos parceiros de verdade). */
    sincronizar: () => Promise<void>;
};

const salvar = (cupons: Cupom[]) => AsyncStorage.setItem(CHAVE, JSON.stringify(cupons)).catch(() => {});

export const useDescontosStore = create<DescontosState>((set, get) => ({
    cupons: [],
    carregado: false,
    guardar: async (desconto, lugar) => {
        if (motorLigado && catalogo.place(lugar.id)?.origem === "motor") {
            try {
                const { cupom } = await chamarMotor<{ cupom: Cupom }>(`/viajante/descontos/${encodeURIComponent(desconto.id)}/guardar`, { metodo: "POST", corpo: { nome: "" }, login: true });
                const novo = !get().cupons.some((c) => c.descontoId === cupom.descontoId);
                const cupons = [cupomDoMotor(cupom), ...get().cupons.filter((c) => c.descontoId !== cupom.descontoId)];
                set({ cupons });
                salvar(cupons);
                return { cupom: cupons[0], novo };
            } catch (e) {
                const status = e instanceof ErroDoMotor ? e.status : 0;
                return { erro: status === 409 ? "usado" : status === 404 ? "indisponivel" : "rede" };
            }
        }
        const { cupons, resultado } = guardarNaCarteira(get().cupons, desconto, lugar, new Date());
        if (cupons !== get().cupons) {
            set({ cupons });
            salvar(cupons);
        }
        return resultado;
    },
    sincronizar: async () => {
        if (!motorLigado) return;
        try {
            const { cupons } = await chamarMotor<{ cupons: Cupom[] }>("/viajante/descontos", { login: true });
            if (!Array.isArray(cupons)) return;
            const juntos = juntarCupons(get().cupons, cupons);
            set({ cupons: juntos });
            salvar(juntos);
        } catch {
            // sem login ou sem motor: fica a carteira do aparelho
        }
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
