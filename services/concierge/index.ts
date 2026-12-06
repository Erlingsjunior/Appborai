/**
 * Escolhe quem responde como concierge. As telas importam só `concierge`.
 *   EXPO_PUBLIC_CONCIERGE_MODO=simulado (padrão) → respostas locais
 *   EXPO_PUBLIC_CONCIERGE_MODO=botai              → motor do BotAí
 */
import { mockConcierge } from "./mockConcierge";
import { createBotaiConcierge } from "./botaiConcierge";
import { getSessionToken } from "@/services/auth/taggedAuth";
import type { ConciergeClient } from "./types";

const MODE = process.env.EXPO_PUBLIC_CONCIERGE_MODO === "botai" ? "botai" : "simulado";

export const concierge: ConciergeClient = MODE === "botai" ? createBotaiConcierge(getSessionToken) : mockConcierge;

export * from "./types";
