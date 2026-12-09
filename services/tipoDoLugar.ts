/**
 * 🏷️ O nome do tipo do lugar ("Pousada", "Traslado de aeroporto") sem nunca mostrar a chave crua ("subtipos.").
 * Sem subtipo conhecido, vale o nome da categoria ("Hospedagem"); sem nada, fica vazio.
 * Arquivo puro (sem React Native), coberto por __tests__/tipoDoLugar.test.mjs.
 */
type T = (k: string) => string;

export function nomeDoTipo(sub: string | undefined | null, t: T, categoria?: string): string {
    if (sub?.trim()) {
        const k = `subtipos.${sub.trim()}`;
        const v = t(k);
        if (v && v !== k) return v;
    }
    if (categoria?.trim()) {
        const k = `categorias.${categoria.trim()}`;
        const v = t(k);
        if (v && v !== k) return v;
    }
    return "";
}

/** "Pousada · Ubatuba" (o que estiver vazio sai da linha). */
export function linhaDoTipo(p: { subtype?: string; category?: string; city?: string }, t: T, ...extra: (string | undefined)[]): string {
    return [nomeDoTipo(p.subtype, t, p.category), p.city, ...extra].map((x) => (x ?? "").trim()).filter(Boolean).join(" · ");
}
