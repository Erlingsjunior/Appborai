/**
 * 🔑 Sessão do login da Tagged: guarda o token de renovação e troca o token de acesso antes de vencer.
 *
 * O Firebase dá dois tokens no login:
 *   - idToken: o que o motor confere (Authorization: Bearer). Vale 1 hora.
 *   - refreshToken: serve só para pedir um idToken novo, sem a senha.
 * Guardamos os dois no aparelho (AsyncStorage, como o próprio Firebase faz no React Native)
 * para o app continuar entrando depois de fechar e para o motor não recusar depois de 1 hora.
 * A senha nunca é guardada.
 */

export type Sessao<U = unknown> = {
    idToken: string;
    refreshToken: string;
    /** quando o idToken vence (ms desde 1970) */
    expiraEm: number;
    user: U;
};

/** Renova 5 minutos antes de vencer, para nenhuma chamada sair com token vencido. */
export const MARGEM_MS = 5 * 60 * 1000;

export function precisaRenovar(s: Pick<Sessao, "expiraEm">, agora = Date.now()): boolean {
    return agora >= s.expiraEm - MARGEM_MS;
}

/** expires_in vem em segundos, como texto ("3600"). */
export function expiraEmDe(expiresIn: string | number | undefined, agora = Date.now()): number {
    const s = Number(expiresIn);
    return agora + (Number.isFinite(s) && s > 0 ? s : 3600) * 1000;
}

/** Resposta do securetoken.googleapis.com (campos em snake_case). */
export type RespostaRenovacao = { id_token: string; refresh_token: string; expires_in: string };

export function sessaoRenovada<U>(s: Sessao<U>, r: RespostaRenovacao, agora = Date.now()): Sessao<U> {
    return { ...s, idToken: r.id_token, refreshToken: r.refresh_token || s.refreshToken, expiraEm: expiraEmDe(r.expires_in, agora) };
}

/** Erros da renovação que querem dizer "entre de novo" (conta desativada, senha trocada…). */
export function renovacaoRecusada(mensagem?: string): boolean {
    return /TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH_TOKEN|PROJECT_NUMBER_MISMATCH/.test(mensagem ?? "");
}
