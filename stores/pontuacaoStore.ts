/**
 * 🏅 Pontuação e nota do viajante, lidas uma vez no motor e usadas no Perfil (estrelas e aba Pontuação).
 * Sem motor ou sem login: os números fixos da demonstração.
 */
import { useEffect } from "react";
import { create } from "zustand";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { PONTUACAO_DEMO, pontuacaoDoMotor, type PontuacaoMotor, type PontuacaoViajante } from "@/services/pontuacao";
import { useAtualizarStore } from "@/stores/atualizarStore";
import { useAuthStore } from "@/stores/authStore";

type PontuacaoState = {
    dados: PontuacaoViajante | null;
    erro: boolean;
    chave: string;
    carregar: (uid: string | null, versao: number) => Promise<void>;
};

export const usePontuacaoStore = create<PontuacaoState>((set, get) => ({
    dados: null,
    erro: false,
    chave: "",
    carregar: async (uid, versao) => {
        const chave = `${uid ?? ""}:${versao}`;
        if (get().chave === chave) return; // já buscou (ou está buscando) para este login e esta atualização
        if (!motorLigado || !uid) {
            set({ dados: PONTUACAO_DEMO, erro: false, chave });
            return;
        }
        set((s) => ({ chave, dados: s.chave.startsWith(`${uid}:`) ? s.dados : null }));
        try {
            const m = await chamarMotor<PontuacaoMotor>("/viajante/pontuacao", { login: true });
            if (get().chave === chave) set({ dados: pontuacaoDoMotor(m), erro: false });
        } catch {
            if (get().chave === chave) set({ erro: true });
        }
    },
}));

/** Lê a pontuação (e a nota) do viajante; busca de novo ao puxar para atualizar. */
export function usePontuacao(): { dados: PontuacaoViajante | null; erro: boolean } {
    const uid = useAuthStore((s) => s.user?.uid ?? null);
    const versao = useAtualizarStore((s) => s.versao);
    const dados = usePontuacaoStore((s) => s.dados);
    const erro = usePontuacaoStore((s) => s.erro);
    useEffect(() => {
        usePontuacaoStore.getState().carregar(uid, versao);
    }, [uid, versao]);
    return { dados, erro };
}
