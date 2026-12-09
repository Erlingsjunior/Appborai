/**
 * 📍 "Perto de mim": o Boraí no dia a dia, na região de quem usa (Araras primeiro, depois Limeira, Rio Claro, Leme…).
 *
 * LGPD, do jeito combinado com o motor:
 *   - só a posição aproximada (3 casas decimais, uns 100 m), arredondada aqui no app antes de sair;
 *   - a posição vai só no CORPO do pedido da vez (nunca na URL, nunca no histórico salvo da conversa);
 *   - nada de histórico de lugares: a posição fica só na memória enquanto o app está aberto;
 *   - parceiro nunca vê a posição (o motor só devolve a distância).
 * Sem a localização do celular, a pessoa diz a cidade onde mora ("casa") e ela vira a base.
 * Arquivo puro (sem React Native), coberto por __tests__/perto.test.mjs.
 */

export type Posicao = { lat: number; lng: number };

/** Raio do dia a dia (hoje) e do fim de semana, em km (os mesmos do motor). */
export const RAIO_HOJE_KM = 40;
export const RAIO_FDS_KM = 120;

/** Quanto esperar por uma posição do celular antes de desistir (sem rede/GPS o pedido podia nunca voltar). */
export const PRAZO_POSICAO_MS = 10_000;

/** A promessa, ou null se passar do prazo. */
export function comPrazo<T>(p: Promise<T>, ms: number): Promise<T | null> {
    return new Promise((resolve, reject) => {
        const t = setTimeout(() => resolve(null), ms);
        p.then(
            (v) => {
                clearTimeout(t);
                resolve(v);
            },
            (e) => {
                clearTimeout(t);
                reject(e);
            },
        );
    });
}

/** Arredonda para 3 casas (uns 100 m): a posição exata nunca sai do aparelho. */
export function arredondar(p: Posicao): Posicao {
    const r = (v: number) => Math.round(v * 1000) / 1000;
    return { lat: r(p.lat), lng: r(p.lng) };
}

export function posicaoValida(p: unknown): p is Posicao {
    const q = p as Posicao;
    return !!q && Number.isFinite(q.lat) && Number.isFinite(q.lng) && Math.abs(q.lat) <= 90 && Math.abs(q.lng) <= 180 && !(q.lat === 0 && q.lng === 0);
}

/**
 * A base do pedido ao concierge: { perto } com a posição (GPS tem prioridade), ou { casa } com a cidade onde mora.
 * Com uma cidade de viagem escolhida na régua (destino), não manda nenhum dos dois: vale o destino.
 */
export function baseDoPedido({ ligado, pos, casa, destino }: { ligado: boolean; pos: Posicao | null; casa?: string | null; destino?: unknown }): { perto?: Posicao & { raioKm: number }; casa?: string } {
    if (destino) return {};
    if (ligado && posicaoValida(pos)) return { perto: { ...arredondar(pos), raioKm: RAIO_HOJE_KM } };
    if (ligado && casa?.trim()) return { casa: casa.trim() };
    return {};
}

/** Tira a base "perto"/"casa" antes de guardar a conversa (ela vai só no pedido da vez). */
export function semBase<T extends object>(pedido: T): Omit<T, "perto" | "casa"> {
    const { perto: _p, casa: _c, ...resto } = pedido as T & { perto?: unknown; casa?: unknown };
    return resto;
}

/** Corpo de POST /lugares/perto (a posição só no corpo). */
export function corpoLugaresPerto(pos: Posicao, raioKm: number, idioma?: string) {
    return { ...arredondar(pos), raioKm, ...(idioma ? { idioma } : {}) };
}

/** Corpo de POST /concierge/dicas com a posição. */
export function corpoDicasPerto(pos: Posicao, { n = 4, ja = [], cidade, regiao }: { n?: number; ja?: string[]; cidade?: string; regiao?: string } = {}) {
    return { perto: arredondar(pos), n, ja, ...(cidade ? { cidade } : {}), ...(regiao ? { regiao } : {}) };
}

/** "800 m", "2 km", "12,5 km" (uma casa só abaixo de 10 km). */
export function textoDistancia(km: number, idioma = "pt-BR"): string {
    if (!Number.isFinite(km) || km < 0) return "";
    if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
    return `${km.toLocaleString(idioma, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

/** "Rio Claro · 30 km" (sem cidade, só a distância). */
export function cidadeEDistancia(cidade: string | undefined, km: number | undefined, idioma = "pt-BR"): string {
    const d = typeof km === "number" ? textoDistancia(km, idioma) : "";
    return [cidade?.trim(), d].filter(Boolean).join(" · ");
}

/** Do mais perto ao mais longe; empate fica com a melhor nota. */
export function ordenarPorDistancia<T extends { pertoKm?: number; rating?: number }>(lista: T[]): T[] {
    return [...lista].sort((a, b) => (a.pertoKm ?? Infinity) - (b.pertoKm ?? Infinity) || (b.rating ?? 0) - (a.rating ?? 0));
}

/** Fim de semana: o que fica além do raio de hoje (até 120 km), dos melhores para baixo. */
export function soDoFimDeSemana<T extends { id: string; pertoKm?: number; rating?: number }>(fds: T[], hoje: T[]): T[] {
    const ja = new Set(hoje.map((x) => x.id));
    return fds.filter((x) => !ja.has(x.id)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
}
