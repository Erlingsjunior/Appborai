/**
 * 🔐 "Entrar com sua conta da Tagged".
 *
 * O Boraí usa a MESMA conta da Tagged (mesmo projeto Firebase). O login fala direto com a API
 * do Firebase (REST, sem pacote novo): entra com e-mail e senha e lê o perfil da pessoa em
 * `users/{uid}` (nome, @, foto, bio, cidade). Só leitura: o Boraí nunca escreve na Tagged.
 *
 * Precisa de 2 linhas no .env (o Erling preenche, nunca vão para o git):
 *   EXPO_PUBLIC_FIREBASE_API_KEY e EXPO_PUBLIC_FIREBASE_PROJECT_ID (as mesmas da Tagged).
 * Sem elas, o login é o RASCUNHO de antes: aceita qualquer e-mail e senha e monta o nome a
 * partir do e-mail, sem sair do aparelho (para a demonstração e para o navegador de teste).
 */

import { arrobaDoEmail, nomeDoEmail } from "@/services/perfil";
import { contaDaTagged, motivoDoErro, type DocFirestore } from "./contaTagged";

export type BoraiUser = {
    uid: string;
    name: string;
    email: string;
    handle: string;
    /** foto do perfil da Tagged; o login de rascunho não tem */
    photoURL?: string | null;
    /** bio e cidade do perfil da Tagged (o rascunho não tem) */
    bio?: string | null;
    city?: string | null;
};

export type SignInResult = { ok: true; user: BoraiUser } | { ok: false; reason: "credenciais" | "tentativas" | "rede" };

const API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "";
const PROJECT_ID = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "";

/** O login de verdade está ligado? (as 2 linhas do .env preenchidas) */
export const loginDeVerdade = !!API_KEY && !!PROJECT_ID;

let tokenDaSessao: string | null = null;

async function entrarDeVerdade(email: string, senha: string): Promise<SignInResult> {
    let auth: { localId: string; email: string; displayName?: string; idToken: string };
    try {
        const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), password: senha, returnSecureToken: true }),
        });
        const j = await r.json();
        if (!r.ok) return { ok: false, reason: motivoDoErro(j?.error?.message) };
        auth = j;
    } catch {
        return { ok: false, reason: "rede" };
    }
    tokenDaSessao = auth.idToken;
    // Perfil da Tagged. Se não vier (sem rede, documento ausente), entra assim mesmo com o nome da conta.
    let doc: DocFirestore | null = null;
    try {
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(auth.localId)}`, {
            headers: { Authorization: `Bearer ${auth.idToken}` },
        });
        if (r.ok) doc = await r.json();
    } catch {
        // segue sem o perfil
    }
    return { ok: true, user: contaDaTagged(auth, doc) };
}

export async function signInWithTagged(email: string, password: string): Promise<SignInResult> {
    if (loginDeVerdade) return entrarDeVerdade(email, password);
    await new Promise((r) => setTimeout(r, 500));
    // Rascunho: nome e @ saem do e-mail digitado, nunca de uma pessoa inventada.
    const handle = arrobaDoEmail(email);
    return {
        ok: true,
        user: { uid: handle.slice(1) || "eu", name: nomeDoEmail(email), email, handle },
    };
}

export async function signOut(): Promise<void> {
    tokenDaSessao = null;
}

export async function sendPasswordReset(email: string): Promise<void> {
    if (!loginDeVerdade) return;
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestType: "PASSWORD_RESET", email: email.trim() }),
    }).catch(() => undefined);
}

/** Token da sessão para o motor conferir quem pede. Só existe com o login de verdade. */
export async function getSessionToken(): Promise<string | null> {
    return tokenDaSessao;
}
