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
import AsyncStorage from "@react-native-async-storage/async-storage";
import { contaDaTagged, motivoDoErro, type DocFirestore } from "./contaTagged";
import { expiraEmDe, precisaRenovar, renovacaoRecusada, sessaoRenovada, type RespostaRenovacao, type Sessao } from "./sessao";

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

const CHAVE = "borai.sessao.v1";

/**
 * APK de TESTE (só emulador, nunca publicado): EXPO_PUBLIC_TESTE_UID entra logado como "teste:<uid>".
 * Só vale com o motor na própria máquina (localhost ou 10.0.2.2, a cópia de teste): no motor de verdade, nunca.
 */
export const loginDeTeste = modoTeste(process.env.EXPO_PUBLIC_TESTE_UID, process.env.EXPO_PUBLIC_BOTAI_MOTOR_URL);
export function modoTeste(uid: string | undefined, motor: string | undefined): string | null {
    const u = (uid ?? "").trim();
    if (!/^[A-Za-z0-9_-]{3,64}$/.test(u)) return null;
    return /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2):\d+\/?$/.test((motor ?? "").trim()) ? u : null;
}
const usuarioDeTeste = (uid: string): BoraiUser => ({ uid, name: "Viajante de teste", email: "", handle: "teste" });
let sessao: Sessao<BoraiUser> | null = null;
let renovando: Promise<string | null> | null = null;

async function guardar(s: Sessao<BoraiUser> | null) {
    sessao = s;
    try {
        if (s) await AsyncStorage.setItem(CHAVE, JSON.stringify(s));
        else await AsyncStorage.removeItem(CHAVE);
    } catch {
        // sem armazenamento (raro): a sessão vale só enquanto o app está aberto
    }
}

/** Ao abrir o app: devolve a pessoa da sessão guardada (ou null se precisa entrar de novo). */
export async function restaurarSessao(): Promise<BoraiUser | null> {
    if (loginDeTeste) return usuarioDeTeste(loginDeTeste);
    if (!loginDeVerdade) return null;
    try {
        const txt = await AsyncStorage.getItem(CHAVE);
        sessao = txt ? (JSON.parse(txt) as Sessao<BoraiUser>) : null;
    } catch {
        sessao = null;
    }
    if (!sessao?.refreshToken) return null;
    // vencido: tenta renovar já; sem rede, entra assim mesmo e renova na próxima chamada ao motor
    if (precisaRenovar(sessao) && (await renovar()) === null && !sessao) return null;
    return sessao.user;
}

/** Pede um idToken novo com o token de renovação. null quando a conta precisa entrar de novo. */
async function renovar(): Promise<string | null> {
    if (renovando) return renovando;
    renovando = (async () => {
        const atual = sessao;
        if (!atual) return null;
        try {
            const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(atual.refreshToken)}`,
            });
            const j = await r.json();
            if (!r.ok) {
                if (renovacaoRecusada(j?.error?.message)) {
                    await guardar(null);
                    aoPerderSessao?.();
                }
                return null;
            }
            const nova = sessaoRenovada(atual, j as RespostaRenovacao);
            await guardar(nova);
            return nova.idToken;
        } catch {
            return null; // sem rede: tenta de novo na próxima chamada
        } finally {
            renovando = null;
        }
    })();
    return renovando;
}

/** Quem quer saber quando a conta precisa entrar de novo (o authStore manda para a entrada). */
let aoPerderSessao: (() => void) | null = null;
export function quandoPerderSessao(fn: () => void) {
    aoPerderSessao = fn;
}

async function entrarDeVerdade(email: string, senha: string): Promise<SignInResult> {
    let auth: { localId: string; email: string; displayName?: string; idToken: string; refreshToken: string; expiresIn: string };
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
    const user = contaDaTagged(auth, doc);
    await guardar({ idToken: auth.idToken, refreshToken: auth.refreshToken, expiraEm: expiraEmDe(auth.expiresIn), user });
    return { ok: true, user };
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
    await guardar(null);
}

export async function sendPasswordReset(email: string): Promise<void> {
    if (!loginDeVerdade) return;
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestType: "PASSWORD_RESET", email: email.trim() }),
    }).catch(() => undefined);
}

/** Token da sessão para o motor conferir quem pede. Só existe com o login de verdade. Renova sozinho perto de vencer. */
export async function getSessionToken(): Promise<string | null> {
    if (loginDeTeste) return `teste:${loginDeTeste}`;
    if (!sessao) return null;
    if (!precisaRenovar(sessao)) return sessao.idToken;
    const novo = await renovar();
    // sem rede para renovar: manda o atual se ainda não venceu de fato
    return novo ?? (sessao && Date.now() < sessao.expiraEm ? sessao.idToken : null);
}
