/**
 * 👤 Perfil do Boraí em cima da conta única (a mesma do Tagged).
 * - Nome, @, foto, bio e cidade vêm da conta. O Boraí nunca pede de novo o que a conta já tem.
 * - O que a pessoa muda aqui vale SÓ no Boraí (guardado no aparelho). O Boraí nunca escreve na Tagged.
 * - Foto: a padrão é a da Tagged (a mesma nos dois apps). A pessoa pode escolher uma foto só do Boraí
 *   e voltar para a da Tagged quando quiser. Trocou a foto na Tagged? O Boraí acompanha.
 * - O @ é da conta única: não muda aqui.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */

/** O que a conta única traz (Firebase Auth + perfil do Tagged, quando o login de verdade ligar). */
export type ContaUnica = { uid: string; name: string; handle: string; photoURL?: string | null; bio?: string | null; city?: string | null };

/** Foto do Boraí: a da Tagged (padrão), uma ilustração ou uma foto do celular (só no Boraí). */
export type FotoBorai = { tipo: "conta" } | { tipo: "ilustracao"; cores: [string, string] } | { tipo: "arquivo"; uri: string };

/** Capa (banner) do Perfil: uma das cores prontas ou uma foto do celular (só no Boraí). */
export type CapaBorai = { tipo: "cores"; cores: [string, string, string] } | { tipo: "arquivo"; uri: string; largura: number; altura: number };

/** Capas prontas (a primeira é a padrão, azul maré). */
export const CAPAS: [string, string, string][] = [
    ["#E6F2F6", "#7FB8C9", "#1F6F8B"],
    ["#FDF0D5", "#F6C86B", "#DC8F22"],
    ["#E3F4EA", "#8FD1AE", "#2E8B57"],
    ["#FBE4EA", "#E9A2B6", "#B04A6A"],
    ["#ECE8F8", "#B3A6E3", "#5B4B9A"],
    ["#F1ECE4", "#C9B79A", "#7A5C3A"],
];

/** O que a pessoa mudou no Boraí. Campo ausente = usa o da conta. */
export type AjustesBorai = {
    nome?: string;
    bio?: string;
    cidade?: string;
    /** ausente = a foto da Tagged */
    foto?: FotoBorai;
    /** ausente = a primeira das CAPAS */
    capa?: CapaBorai;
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
        /** URL da foto (a da Tagged ou a do celular); null quando é ilustração ou a conta não tem foto */
        photoURL: foto.tipo === "conta" ? (conta?.photoURL ?? null) : foto.tipo === "arquivo" ? foto.uri : null,
        /** a foto mostrada é a da Tagged (a mesma nos dois apps) */
        fotoDaTagged: foto.tipo === "conta",
        cores: foto.tipo === "ilustracao" ? foto.cores : null,
        /** cores da capa (sempre há, para o fundo enquanto a foto carrega) */
        capaCores: ajustes.capa?.tipo === "cores" ? ajustes.capa.cores : CAPAS[0],
        /** foto da capa, quando a pessoa escolheu uma do celular */
        capaFoto: ajustes.capa?.tipo === "arquivo" ? { uri: ajustes.capa.uri, largura: ajustes.capa.largura, altura: ajustes.capa.altura } : null,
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

/** Trocou a foto. Voltar para a da Tagged apaga a do Boraí (e o Boraí volta a seguir a Tagged). */
export function trocarFoto(antes: AjustesBorai, foto: FotoBorai): AjustesBorai {
    const { foto: _velha, ...resto } = antes as AjustesBorai & { fotoParaTagged?: boolean };
    delete (resto as { fotoParaTagged?: boolean }).fotoParaTagged;
    return foto.tipo === "conta" ? resto : { ...resto, foto };
}

/** Trocou a capa. A primeira das CAPAS é a padrão: escolher ela apaga o ajuste. */
export function trocarCapa(antes: AjustesBorai, capa: CapaBorai): AjustesBorai {
    const { capa: _velha, ...resto } = antes;
    const padrao = capa.tipo === "cores" && capa.cores.join() === CAPAS[0].join();
    return padrao ? resto : { ...resto, capa };
}
