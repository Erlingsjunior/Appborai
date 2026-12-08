/**
 * 💡 Dicas do concierge (os chips de pedido pronto), novas a cada vez, vindas do motor:
 *   GET /concierge/dicas?cidade=São Paulo&regiao=litoral|serra|interior&n=4&ja=id1,id2
 * Sem login e sem custo de IA. "ja" leva o que o app já mostrou, para não repetir.
 * Arquivo puro (sem React Native), coberto por __tests__/dicas.test.mjs.
 */
import type { DemoConversation, Txt } from "@/types/borai";

/** Quantos ids lembrar para mandar em "ja" (os mais recentes). */
export const MAX_JA = 40;

const REGIOES_DICA = ["cidade", "litoral", "serra", "interior"];

/** Endereço da busca. regiao: cidade, litoral, serra ou interior ("Todas" não manda nada). */
export function caminhoDasDicas({ cidade, pais, regiao, n = 4, ja = [] }: { cidade?: string; pais?: string; regiao?: string; n?: number; ja?: string[] }): string {
    const q: string[] = [];
    if (cidade?.trim()) q.push(`cidade=${encodeURIComponent(cidade.trim())}`);
    else if (pais?.trim()) q.push(`pais=${encodeURIComponent(pais.trim())}`);
    if (regiao && REGIOES_DICA.includes(regiao)) q.push(`regiao=${regiao}`);
    q.push(`n=${n}`);
    const ids = ja.slice(-MAX_JA).filter(Boolean);
    if (ids.length) q.push(`ja=${ids.map(encodeURIComponent).join(",")}`);
    return `/concierge/dicas?${q.join("&")}`;
}

const txtValido = (v: unknown): v is Txt => !!v && typeof v === "object" && typeof (v as Txt).pt === "string" && !!(v as Txt).pt.trim();

/** Só as dicas completas; o que faltar em en/es fica com o texto em português. */
export function dicasDoMotor(resp: unknown): DemoConversation[] {
    const lista = (resp as { dicas?: unknown[] })?.dicas;
    if (!Array.isArray(lista)) return [];
    return lista
        .filter((d): d is { id: string; title: Txt; ask: Txt } => !!d && typeof (d as { id?: unknown }).id === "string" && txtValido((d as { title?: unknown }).title) && txtValido((d as { ask?: unknown }).ask))
        .map((d) => ({
            id: d.id,
            title: { pt: d.title.pt, en: d.title.en || d.title.pt, es: d.title.es || d.title.pt },
            ask: { pt: d.ask.pt, en: d.ask.en || d.ask.pt, es: d.ask.es || d.ask.pt },
        }));
}

/** Junta os ids novos aos já mostrados, sem repetir, guardando só os últimos. */
export function lembrarMostradas(ja: string[], novas: string[]): string[] {
    const fora = new Set(novas);
    return [...ja.filter((x) => !fora.has(x)), ...novas].slice(-MAX_JA);
}
