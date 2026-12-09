/**
 * 🔐 "Entrar com sua conta da Tagged".
 *
 * O Boraí usa a MESMA conta da Tagged (mesmo projeto Firebase). O login fala direto com a API
 * do Firebase (REST, sem pacote novo): entra com e-mail e senha e lê o perfil da pessoa em
 * `users/{uid}` (nome, @, foto, bio, cidade). Só escreve na Tagged ao CRIAR a conta (criarContaNaTagged),
 * do mesmo jeito que o cadastro do app da Tagged: o login é um só e quem cuida dele é a Tagged.
 *
 * Precisa de 2 linhas no .env (o Erling preenche, nunca vão para o git):
 *   EXPO_PUBLIC_FIREBASE_API_KEY e EXPO_PUBLIC_FIREBASE_PROJECT_ID (as mesmas da Tagged).
 * Sem elas, o login é o RASCUNHO de antes: aceita qualquer e-mail e senha e monta o nome a
 * partir do e-mail, sem sair do aparelho (para a demonstração e para o navegador de teste).
 */

import { arrobaDoEmail, nomeDoEmail } from "@/services/perfil";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { contaDaTagged, motivoDoErro, type DocFirestore } from "./contaTagged";
import { jaExistia, motivoDoCadastro, normalizarApelido, normalizarEmail, pedidoDoCadastro, pedidoDoEmail, type MotivoCadastro } from "./cadastroTagged";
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

export type CriarContaResult = { ok: true; user: BoraiUser } | { ok: false; reason: MotivoCadastro };

const FIRESTORE = () => `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

/** O documento existe? true/false; null quando não deu para saber (sem rede). Leitura pública na Tagged. */
async function existe(caminho: string): Promise<boolean | null> {
    try {
        const r = await fetch(`${FIRESTORE()}/${caminho}`);
        if (r.status === 404) return false;
        return r.ok ? true : null;
    } catch {
        return null;
    }
}

/** Apaga a conta recém-criada quando o @ ou o perfil não gravaram (como a Tagged faz), para não sobrar conta pela metade. */
async function desfazer(idToken: string) {
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
    }).catch(() => undefined);
}

/**
 * Cria a conta da Tagged (o login único de Tagged, Blimey e Boraí), do mesmo jeito que o app da Tagged:
 * confere o @ e o e-mail, cria o login, reserva o @ e cria o perfil juntos, registra o e-mail e já entra.
 */
export async function criarContaNaTagged(email: string, senha: string, apelido: string): Promise<CriarContaResult> {
    if (!loginDeVerdade) return { ok: false, reason: "rede" };
    // 1) o @ está livre? Sem rede não dá para saber: não arrisca.
    const apelidoTomado = await existe(`usernames/${encodeURIComponent(normalizarApelido(apelido))}`);
    if (apelidoTomado === null) return { ok: false, reason: "rede" };
    if (apelidoTomado) return { ok: false, reason: "apelidoUsado" };
    // 2) o e-mail já tem conta? (se a leitura falhar, o Firebase Auth barra do mesmo jeito)
    if ((await existe(`emailIndex/${encodeURIComponent(normalizarEmail(email))}`)) === true) return { ok: false, reason: "emailUsado" };

    // 3) o login (e-mail e senha)
    let auth: { localId: string; email: string; idToken: string; refreshToken: string; expiresIn: string };
    try {
        const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), password: senha, returnSecureToken: true }),
        });
        const j = await r.json();
        if (!r.ok) return { ok: false, reason: motivoDoCadastro(j?.error?.message) };
        auth = j;
    } catch {
        return { ok: false, reason: "rede" };
    }

    // 4) o @ e o perfil, juntos (ou nenhum dos dois)
    try {
        const r = await fetch(`${FIRESTORE()}:commit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.idToken}` },
            body: JSON.stringify(pedidoDoCadastro(PROJECT_ID, auth.localId, email, apelido)),
        });
        if (!r.ok) {
            const j = await r.json().catch(() => null);
            await desfazer(auth.idToken);
            return { ok: false, reason: jaExistia(r.status, j?.error?.status ?? j?.error?.message) ? "apelidoUsado" : "rede" };
        }
    } catch {
        await desfazer(auth.idToken);
        return { ok: false, reason: "rede" };
    }

    // 5) o nome da conta e o e-mail no índice: se falharem, a conta já está certa
    const nick = apelido.trim().replace(/^@/, "");
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: auth.idToken, displayName: nick, returnSecureToken: false }),
    }).catch(() => undefined);
    await fetch(`${FIRESTORE()}:commit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.idToken}` },
        body: JSON.stringify(pedidoDoEmail(PROJECT_ID, auth.localId, email)),
    }).catch(() => undefined);

    // 6) já entra
    const user: BoraiUser = { uid: auth.localId, name: nick, email: auth.email, handle: `@${nick}`, photoURL: null, bio: null, city: null };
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
