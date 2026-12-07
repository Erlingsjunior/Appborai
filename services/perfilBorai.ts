/**
 * 👤 Perfil do Boraí em cima da conta única (a mesma do Tagged).
 * - Nome, @, foto, bio e cidade vêm da conta. O Boraí nunca pede de novo o que a conta já tem.
 * - O que a pessoa muda aqui vale SÓ no Boraí (guardado no aparelho), a não ser a foto quando ela
 *   escolhe "Usar no Boraí e no Tagged".
 * - O @ é da conta única: não muda aqui.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */

/** O que a conta única traz (Firebase Auth + perfil do Tagged, quando o login de verdade ligar). */
export type ContaUnica = { uid: string; name: string; handle: string; photoURL?: string | null; bio?: string | null; city?: string | null };

/** Foto do Boraí: a da conta, ou uma ilustração (nunca rosto de pessoa real). */
export type FotoBorai = { tipo: "conta" } | { tipo: "ilustracao"; cores: [string, string] };
export type EscopoFoto = "borai" | "ambos";

/** O que a pessoa mudou no Boraí. Campo ausente = usa o da conta. */
export type AjustesBorai = {
    nome?: string;
    bio?: string;
    cidade?: string;
    foto?: FotoBorai;
    /** escolheu levar a foto para o Tagged também; fica pendente até o login de verdade gravar lá */
    fotoParaTagged?: boolean;
};

/** Ilustrações para escolher como foto (cores da marca). */
export const ILUSTRACOES: [string, string][] = [
    ["#F6D58A", "#DC8F22"],
    ["#A8DCC0", "#2E8B57"],
    ["#F0B8C8", "#B04A6A"],
    ["#C9BFEA", "#5B4B9A"],
];

const limpo = (v: string | null | undefined) => (v ?? "").trim();

/** Como o perfil aparece no Boraí: o ajuste do Boraí, senão o da conta. */
export function perfilVisivel(conta: ContaUnica | null, ajustes: AjustesBorai = {}) {
    const foto = ajustes.foto ?? { tipo: "conta" as const };
    return {
        nome: limpo(ajustes.nome) || limpo(conta?.name),
        handle: limpo(conta?.handle),
        bio: ajustes.bio !== undefined ? limpo(ajustes.bio) : limpo(conta?.bio),
        cidade: ajustes.cidade !== undefined ? limpo(ajustes.cidade) : limpo(conta?.city),
        /** URL da foto quando é a da conta; null quando é ilustração ou a conta não tem foto */
        photoURL: foto.tipo === "conta" ? (conta?.photoURL ?? null) : null,
        cores: foto.tipo === "ilustracao" ? foto.cores : null,
    };
}

/**
 * Guarda só o que ficou diferente da conta: se a pessoa deixou igual, continua seguindo a conta
 * (quando a conta mudar no Tagged, o Boraí acompanha).
 */
export function ajustesDoFormulario(conta: ContaUnica | null, form: { nome: string; bio: string; cidade: string }, antes: AjustesBorai = {}): AjustesBorai {
    const out: AjustesBorai = { ...antes };
    const nome = limpo(form.nome);
    const bio = limpo(form.bio);
    const cidade = limpo(form.cidade);
    if (nome && nome !== limpo(conta?.name)) out.nome = nome;
    else delete out.nome;
    if (bio !== limpo(conta?.bio)) out.bio = bio;
    else delete out.bio;
    if (cidade !== limpo(conta?.city)) out.cidade = cidade;
    else delete out.cidade;
    return out;
}

/** Trocou a foto: "só no Boraí" nunca marca o Tagged; "Boraí e Tagged" marca para levar. */
export function trocarFoto(antes: AjustesBorai, foto: FotoBorai, escopo: EscopoFoto): AjustesBorai {
    return { ...antes, foto, fotoParaTagged: escopo === "ambos" };
}
