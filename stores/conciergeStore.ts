import { create } from "zustand";
import { concierge, type ConciergeMessage } from "@/services/concierge";
import { getLanguage, t } from "@/services/i18nService";
import { TRAVELLER } from "@/data/sample";

type ConciergeState = {
    messages: ConciergeMessage[];
    typing: boolean;
    send: (text: string) => Promise<void>;
    greet: () => void;
};

let seq = 0;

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
                    text: t("concierge.boasVindas"),
                    at: Date.now(),
                    quickReplies: [t("concierge.exemploPedido"), t("inicio.sugestoes.bar"), t("inicio.sugestoes.barco")],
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
                conversationId: "demo",
                travellerId: "demo-ana",
                language: getLanguage(),
                city: TRAVELLER.city,
                text: clean,
                history,
            });
            set((s) => ({ messages: [...s.messages, ...res.messages], typing: false }));
        } catch {
            set((s) => ({
                typing: false,
                messages: [
                    ...s.messages,
                    { id: `e-${Date.now()}`, role: "concierge", text: t("concierge.semConexao"), at: Date.now() },
                ],
            }));
        }
    },
}));
