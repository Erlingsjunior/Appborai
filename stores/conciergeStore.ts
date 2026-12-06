import { create } from "zustand";
import { concierge, type ConciergeMessage } from "@/services/concierge";
import { getLanguage, t } from "@/services/i18nService";
import { catalogo } from "@/services/catalogo";
import { useAuthStore } from "@/stores/authStore";

type ConciergeState = {
    messages: ConciergeMessage[];
    typing: boolean;
    send: (text: string) => Promise<void>;
    greet: () => void;
};

let seq = 0;

const lang = () => {
    const l = getLanguage();
    return l === "en" ? "en" : l === "es" ? "es" : "pt";
};

/** Pedidos prontos do começo da conversa. Na demonstração, as conversas da pasta demo/. */
function starters(): string[] {
    const ready = catalogo.conversations();
    if (ready.length) return ready.slice(0, 4).map((c) => c.ask[lang()]);
    return [t("concierge.exemploPedido")];
}

export const useConciergeStore = create<ConciergeState>((set, get) => ({
    messages: [],
    typing: false,
    greet: () => {
        if (get().messages.length) return;
        set({
            messages: [
                {
                    id: "boas-vindas",
                    role: "concierge",
                    text: t(catalogo.places().length ? "concierge.boasVindas" : "concierge.boasVindasSemParceiros"),
                    at: Date.now(),
                    quickReplies: starters(),
                },
            ],
        });
    },
    send: async (text) => {
        const clean = text.trim();
        if (!clean) return;
        const mine: ConciergeMessage = { id: `v-${Date.now()}-${seq++}`, role: "viajante", text: clean, at: Date.now() };
        const history = get().messages;
        set({ messages: [...history, mine], typing: true });
        try {
            const res = await concierge.send({
                conversationId: "conversa",
                travellerId: useAuthStore.getState().user?.uid ?? "visitante",
                language: getLanguage(),
                city: "Estado de São Paulo",
                text: clean,
                history,
            });
            set((s) => ({ messages: [...s.messages, ...res.messages], typing: false }));
        } catch {
            set((s) => ({
                typing: false,
                messages: [...s.messages, { id: `e-${Date.now()}`, role: "concierge", text: t("concierge.semConexao"), at: Date.now() }],
            }));
        }
    },
}));
