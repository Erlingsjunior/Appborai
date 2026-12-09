/**
 * ✍️ Criar a conta da Tagged pelo Boraí. Arquivo puro (sem React Native) para os testes rodarem no Node.
 *
 * O login é um só para Tagged, Blimey e Boraí, e quem cuida dele é a Tagged. Criar a conta aqui é criar a
 * conta da Tagged, do MESMO jeito que o cadastro do app da Tagged (TaggedApp/services/firebaseAuthService.ts,
 * registerUser): e-mail e senha no Firebase Auth, o @ reservado em `usernames/{@}`, o e-mail em
 * `emailIndex/{e-mail}` e o perfil em `users/{uid}`. Sem o perfil, a Tagged não deixa a pessoa entrar
 * ("Dados do usuário não encontrados"), por isso ele nasce junto, no formato que as regras dela aceitam
 * (usuário comum, sem plano nem verificado).
 *
 * Se a Tagged mudar o cadastro dela, este arquivo muda junto.
 */

/** As mesmas regras da tela de cadastro da Tagged (RegisterFormSchema). */
export const APELIDO_MIN = 3;
export const APELIDO_MAX = 30;
export const SENHA_MIN = 6;
const APELIDO_OK = /^[a-zA-Z0-9_.]+$/;

/** Perfis que toda conta nova da Tagged já segue (DEFAULT_FOLLOWING): a Tagged e o fundador. */
export const SEGUE_AO_NASCER = ["tagged-official", "8sEgvDa6cCd6wNOQGJu81ZV8oP52"];

export type MotivoCadastro = "emailUsado" | "apelidoUsado" | "senhaFraca" | "email" | "tentativas" | "rede";

/** "@Maria.Silva " → "maria.silva" (o id do índice de @ da Tagged). */
export function normalizarApelido(apelido: string): string {
    return apelido.trim().replace(/^@/, "").toLowerCase();
}

export function normalizarEmail(email: string): string {
    return email.trim().toLowerCase();
}

/** O @ que a pessoa digitou passa nas regras da Tagged? Devolve o problema, ou null se está certo. */
export function problemaNoApelido(apelido: string): "curto" | "longo" | "letras" | null {
    const a = apelido.trim().replace(/^@/, "");
    if (a.length < APELIDO_MIN) return "curto";
    if (a.length > APELIDO_MAX) return "longo";
    if (!APELIDO_OK.test(a)) return "letras";
    return null;
}

/** Erro da API de cadastro do Firebase (accounts:signUp) → o que a tela explica. */
export function motivoDoCadastro(codigo: string | undefined): MotivoCadastro {
    const c = codigo ?? "";
    if (/EMAIL_EXISTS/.test(c)) return "emailUsado";
    if (/WEAK_PASSWORD/.test(c)) return "senhaFraca";
    if (/INVALID_EMAIL|MISSING_EMAIL/.test(c)) return "email";
    if (/TOO_MANY_ATTEMPTS/.test(c)) return "tentativas";
    return "rede";
}

/** A gravação no Firestore falhou porque o @ (ou o perfil) já existia? (corrida com outra pessoa) */
export function jaExistia(status: number, mensagem: string | undefined): boolean {
    return status === 409 || /ALREADY_EXISTS|FAILED_PRECONDITION/.test(mensagem ?? "");
}

type Campo =
    | { stringValue: string }
    | { booleanValue: boolean }
    | { integerValue: string }
    | { arrayValue: { values?: Campo[] } }
    | { mapValue: { fields: Record<string, Campo> } };

const s = (v: string): Campo => ({ stringValue: v });
const lista = (vs: string[]): Campo => ({ arrayValue: vs.length ? { values: vs.map(s) } : {} });
const zero: Campo = { integerValue: "0" };

/**
 * O pedido único (commit) que reserva o @ e cria o perfil juntos: ou os dois, ou nenhum.
 * `currentDocument.exists=false` faz falhar se o @ já for de alguém.
 */
export function pedidoDoCadastro(projeto: string, uid: string, email: string, apelido: string) {
    const raiz = `projects/${projeto}/databases/(default)/documents`;
    const nick = apelido.trim().replace(/^@/, "");
    const id = normalizarApelido(apelido);
    const hora = (campo: string) => ({ fieldPath: campo, setToServerValue: "REQUEST_TIME" });
    return {
        writes: [
            {
                update: { name: `${raiz}/usernames/${id}`, fields: { userId: s(uid) } },
                currentDocument: { exists: false },
                updateTransforms: [hora("createdAt")],
            },
            {
                update: {
                    name: `${raiz}/users/${uid}`,
                    fields: {
                        id: s(uid),
                        email: s(email.trim()),
                        name: s(nick),
                        nickname: s(nick),
                        nicknameLower: s(id),
                        cpf: s(""),
                        phone: s(""),
                        verified: { booleanValue: false },
                        role: s("user"),
                        stats: { mapValue: { fields: { reportsCreated: zero, reportsSigned: zero, impactScore: zero } } },
                        following: lista(SEGUE_AO_NASCER),
                        followers: lista([]),
                        blockedUserIds: lista([]),
                        profileComplete: { booleanValue: false },
                    } as Record<string, Campo>,
                },
                currentDocument: { exists: false },
                updateTransforms: [hora("createdAt"), hora("updatedAt")],
            },
        ],
    };
}

/** O e-mail no índice da Tagged (best-effort, como lá: o Firebase Auth já garante que é único). */
export function pedidoDoEmail(projeto: string, uid: string, email: string) {
    const raiz = `projects/${projeto}/databases/(default)/documents`;
    return {
        writes: [
            {
                update: { name: `${raiz}/emailIndex/${normalizarEmail(email)}`, fields: { userId: s(uid) } },
                currentDocument: { exists: false },
                updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
            },
        ],
    };
}
