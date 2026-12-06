/**
 * 👤 Quem é quem no perfil. Arquivo puro (sem React Native) para os testes rodarem no Node.
 *
 * Regra do Erling: com login, o usuário é SEMPRE a pessoa logada (nome, @, foto e bio
 * vêm da conta Tagged). O modo demonstração só preenche os OUTROS viajantes e os lugares.
 */
import type { Traveller } from "../types/borai";

export type Pessoa = { uid: string; name: string; handle: string } | null;

/** Endereço público do perfil na Tagged (App Link: abre o app da Tagged se estiver instalado). */
export const TAGGED_PERFIL_WEB = "https://taggedapp-12645.web.app/u/";
/** Tela de editar perfil dentro do app da Tagged. */
export const TAGGED_EDITAR = "taggedapp://editProfile";

export type AcaoPerfil = "editar" | "verTagged" | "seguir" | "roteiro";

/**
 * Botões do perfil. O perfil da própria pessoa NUNCA tem "Seguir":
 * tem "Editar perfil" e "Ver no Tagged". "Seguir" só no perfil de outro viajante.
 */
export function acoesDoPerfil(quemVe: string | null | undefined, donoDoPerfil: string): AcaoPerfil[] {
    if (quemVe && quemVe === donoDoPerfil) return ["editar", "verTagged"];
    return ["seguir", "roteiro"];
}

/** "erling.junior@x.com" → "Erling Junior". Só para o login de rascunho, enquanto o Firebase não liga. */
export function nomeDoEmail(email: string): string {
    const local = (email.split("@")[0] ?? "").replace(/[0-9]+/g, " ");
    return local
        .split(/[._\-+\s]+/)
        .filter(Boolean)
        .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
}

/** "erling.junior@x.com" → "@erling.junior" */
export function arrobaDoEmail(email: string): string {
    const local = (email.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9._]/g, "");
    return local ? `@${local}` : "";
}

/**
 * O perfil da pessoa. Nome e @ sempre da conta; os números contam só o que ela fez no app
 * (visitas comprovadas e fotos dessas visitas). Nunca empresta nome nem números de outro viajante.
 */
export function perfilDaPessoa(p: Pessoa, feitas: { cidade: string }[] = []): Traveller {
    const cities = [...new Set(feitas.map((f) => f.cidade).filter(Boolean))];
    return {
        id: p?.uid ?? "visitante",
        name: p?.name ?? "",
        handle: p?.handle ?? "",
        homeCity: "",
        bio: { pt: "", en: "", es: "" },
        interests: [],
        visits: feitas.length,
        photos: feitas.length,
        advice: 0,
        followers: 0,
        cities,
        avatar: ["#7FB8C9", "#0A6E8C"],
    };
}
