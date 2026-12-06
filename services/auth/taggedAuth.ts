/**
 * 🔐 "Entrar com sua conta da Tagged" — RASCUNHO (stub).
 *
 * O Boraí usa a MESMA conta da Tagged e do Blimey (login unificado T.I.Sunami,
 * Firebase Auth). Hoje esta função só finge: aceita qualquer e-mail e senha
 * com formato válido e devolve a viajante de exemplo. Nada sai do aparelho.
 *
 * O QUE FALTA para virar login de verdade (detalhes em docs/LOGIN-TAGGED.md):
 *  1. O Erling decidir: usar o MESMO projeto Firebase da Tagged (recomendado,
 *     porque é isso que faz a conta ser a mesma) ou criar um projeto novo.
 *  2. Registrar o app Boraí nesse projeto (Android com o pacote app.borai,
 *     iOS, e Web) e baixar os arquivos de configuração — eles NÃO vão para o git.
 *  3. Preencher o .env (veja .env.example).
 *  4. Instalar @react-native-firebase/app e /auth (como na Tagged) e trocar o
 *     corpo de `signInWithTagged` por signInWithEmailAndPassword.
 *  5. Copiar da Tagged: stores/authStore.ts, services/firebaseAuthService.ts e
 *     utils/pendingRoute.ts (só trocando marca e rotas).
 *  6. "Esqueci a senha" e "Criar conta" passam a usar o mesmo serviço.
 */

export type BoraiUser = {
    uid: string;
    name: string;
    email: string;
    handle: string;
};

export type SignInResult = { ok: true; user: BoraiUser } | { ok: false; reason: "credenciais" | "rede" };

export async function signInWithTagged(email: string, _password: string): Promise<SignInResult> {
    await new Promise((r) => setTimeout(r, 500));
    return {
        ok: true,
        user: { uid: "demo-ana", name: "Ana Ribeiro", email, handle: "@ana.viaja" },
    };
}

export async function signOut(): Promise<void> {
    // Com Firebase: auth().signOut()
}

export async function sendPasswordReset(_email: string): Promise<void> {
    // Com Firebase: auth().sendPasswordResetEmail(email)
}

/** Token da sessão para o motor conferir quem pede. Sem Firebase ainda: nenhum. */
export async function getSessionToken(): Promise<string | null> {
    return null;
}
