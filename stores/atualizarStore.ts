/**
 * 🔄 Puxar para atualizar (o mesmo gesto da Tagged): busca de novo no motor os lugares,
 * as páginas já abertas (vagas e horários), as reservas, os descontos e a pontuação.
 * As faixas de tema do Início se refazem sozinhas a partir dos lugares novos.
 * Sem motor (demonstração), só mostra a rodinha e mantém tudo como está.
 */
import { create } from "zustand";
import { useBookingsStore } from "@/stores/bookingsStore";
import { useDescontosStore } from "@/stores/descontosStore";
import { useMotorStore } from "@/stores/motorStore";
import { usePertoStore } from "@/stores/pertoStore";

type AtualizarState = {
    /** Sobe a cada atualização; quem busca algo por conta própria (ex.: pontuação) escuta. */
    versao: number;
    atualizar: () => Promise<void>;
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const useAtualizarStore = create<AtualizarState>((set) => ({
    versao: 0,
    atualizar: async () => {
        const motor = useMotorStore.getState();
        const abertas = Object.keys(motor.paginas);
        await Promise.all([
            motor.carregarLugares(),
            ...abertas.map((id) => motor.carregarLugar(id)),
            useBookingsStore.getState().sincronizar(),
            useDescontosStore.getState().sincronizar(),
            usePertoStore.getState().atualizar(),
            espera(600), // a rodinha aparece mesmo quando tudo volta na hora
        ]).catch(() => {});
        set((s) => ({ versao: s.versao + 1 }));
    },
}));
