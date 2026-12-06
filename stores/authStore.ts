import { create } from "zustand";
import { signInWithTagged, signOut, type BoraiUser } from "@/services/auth/taggedAuth";

type AuthState = {
    user: BoraiUser | null;
    isLoading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isLoading: false,
    error: null,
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
    logout: async () => {
        await signOut();
        set({ user: null });
    },
}));
