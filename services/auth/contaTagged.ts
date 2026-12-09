/**
 * 🔗 Conta da Tagged → usuário do Boraí. Arquivo puro (sem React Native) para os testes rodarem no Node.
 *
 * A Tagged guarda o perfil em `users/{uid}` no Firestore: name, nickname, avatar (foto), bio e
 * location.city. Aqui o Boraí só LÊ esse documento, com o login da própria pessoa (ele nasce no
 * cadastro: cadastroTagged.ts).
 */
import type { BoraiUser } from "./taggedAuth";

/** Valor do Firestore como vem pela API REST ({ stringValue: "…" }, { mapValue: { fields } }…). */
type Valor = { stringValue?: string; mapValue?: { fields?: Record<string, Valor> } };
export type DocFirestore = { fields?: Record<string, Valor> };

const texto = (v?: Valor) => (typeof v?.stringValue === "string" ? v.stringValue.trim() : "");

/** "Erling Junior" → "Erling". Para a saudação ("Bom dia, Erling,"). */
export function primeiroNome(nome: string | null | undefined): string {
    return (nome ?? "").trim().split(/\s+/)[0] ?? "";
}

/** Monta o usuário do Boraí com o que a conta e o perfil da Tagged trazem. */
export function contaDaTagged(
    auth: { localId: string; email: string; displayName?: string },
    doc: DocFirestore | null,
): BoraiUser {
    const f = doc?.fields ?? {};
    const nome = texto(f.name) || (auth.displayName ?? "").trim() || auth.email.split("@")[0];
    const apelido = texto(f.nickname).replace(/^@/, "");
    const cidade = texto(f.location?.mapValue?.fields?.city);
    return {
        uid: auth.localId,
        name: nome,
        email: auth.email,
        handle: apelido ? `@${apelido}` : "",
        photoURL: texto(f.avatar) || null,
        bio: texto(f.bio) || null,
        city: cidade || null,
    };
}

/** Erro da API de login do Firebase → motivo que a tela entende. */
export function motivoDoErro(codigo: string | undefined): "credenciais" | "tentativas" | "rede" {
    const c = codigo ?? "";
    if (/TOO_MANY_ATTEMPTS/.test(c)) return "tentativas";
    if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|USER_DISABLED/.test(c)) return "credenciais";
    return "rede";
}
