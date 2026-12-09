/**
 * 🎭 MODO DEMONSTRAÇÃO — a chave única.
 *
 * Ligado: o app mostra ~50 lugares e ~100 viajantes INVENTADOS (pasta demo/),
 * sempre os mesmos, para explorar, testar e mostrar a amigos e a donos de bares
 * e restaurantes. Um selo "Demonstração" aparece nas telas.
 *
 * Desligado: TODO dado inventado some sozinho. O app mostra só dados de verdade
 * (do servidor, quando existir) ou o convite "Seja o primeiro", nunca tela vazia.
 *
 * Como mudar (vale o primeiro que estiver definido):
 *   1. No .env:   EXPO_PUBLIC_MODO_DEMO=1   (ligado)  ou  =0  (desligado)
 *   2. Aqui:      DEMO_PADRAO (o espelho, usado quando o .env não diz nada)
 * Depois de mudar, reinicie o `npx expo start`.
 */

/** Espelho da chave. Enquanto não há servidor, a demonstração vem ligada. */
// Decisão do Erling (09/12/2026): o Boraí mostra só parceiros. A demonstração fica desligada (o código continua).
export const DEMO_PADRAO = false;

const fromEnv = process.env.EXPO_PUBLIC_MODO_DEMO;

export const MODO_DEMO: boolean = fromEnv === "1" || fromEnv === "true" ? true : fromEnv === "0" || fromEnv === "false" ? false : DEMO_PADRAO;
