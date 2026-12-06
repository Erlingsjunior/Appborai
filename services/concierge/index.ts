/**
 * Escolhe quem responde como concierge. As telas importam só `concierge`.
 *   EXPO_PUBLIC_CONCIERGE_MODO=simulado (padrão) → respostas locais
 *   EXPO_PUBLIC_CONCIERGE_MODO=botai              → motor do BotAí; se ele não responder, cai no simulado
 */
import { mockConcierge } from "./mockConcierge";
import { createBotaiConcierge } from "./botaiConcierge";
import { getSessionToken } from "@/services/auth/taggedAuth";
import { catalogo } from "@/services/catalogo";
import { conciergeComVolta } from "./comVolta";
import type { ConciergeClient } from "./types";

const MODE = process.env.EXPO_PUBLIC_CONCIERGE_MODO === "botai" ? "botai" : "simulado";

export const concierge: ConciergeClient =
    MODE === "botai" ? conciergeComVolta(createBotaiConcierge(getSessionToken), mockConcierge, (id) => !!catalogo.place(id)) : mockConcierge;

export * from "./types";
