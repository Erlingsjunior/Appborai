import { create } from "zustand";
import { criarContaNaTagged, quandoPerderSessao, restaurarSessao, signInWithTagged, signOut, type BoraiUser } from "@/services/auth/taggedAuth";

type AuthState = {
    user: BoraiUser | null;
    /** já olhou se havia uma sessão guardada no aparelho */
    restaurado: boolean;
    isLoading: boolean;
    error: string | null;
    restaurar: () => Promise<void>;
    login: (email: string, password: string) => Promise<boolean>;
    /** Cria a conta da Tagged (o login único) e já entra. */
    criarConta: (email: string, password: string, apelido: string) => Promise<boolean>;
    /** Limpa a mensagem de erro (ao trocar entre entrar e criar conta). */
    limparErro: () => void;
    logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    restaurado: false,
    isLoading: false,
    error: null,
    restaurar: async () => {
        if (get().restaurado) return;
        const user = await restaurarSessao();
        set({ user: get().user ?? user, restaurado: true });
    },
    login: async (email, password) => {
        set({ isLoading: true, error: null });
        const res = await signInWithTagged(email, password);
        if (res.ok) {
            set({ user: res.user, isLoading: false });
            return true;
        }
        set({ isLoading: false, error: res.reason });
        return false;
    },
    criarConta: async (email, password, apelido) => {
        set({ isLoading: true, error: null });
        const res = await criarContaNaTagged(email, password, apelido);
        if (res.ok) {
            set({ user: res.user, isLoading: false });
            return true;
        }
        set({ isLoading: false, error: res.reason });
        return false;
    },
    limparErro: () => set({ error: null }),
    logout: async () => {
        await signOut();
        set({ user: null });
    },
}));

// A Tagged recusou renovar (senha trocada, conta desativada): volta para a entrada.
quandoPerderSessao(() => useAuthStore.setState({ user: null }));
