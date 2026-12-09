/**
 * 🃏 Opções do concierge: até 3 por etapa ("Onde ficar", "Jantar romântico"), até 5 etapas.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import type { ConciergeMessage, ConciergeOption } from "./types";
import { SO_PARCEIROS } from "@/services/soParceiros";
import { subtipoDoApp } from "@/services/motor/formato";

export const MAX_POR_ETAPA = 3;
/** até 5 etapas (Onde ficar, Café da manhã, Almoço, Passeio, Jantar) × 3 */
export const MAX_OPCOES = 15;

const str = (v: unknown, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : Number(v) || 0);

/** Trajeto que chegou do motor: só com minutos de verdade e meio conhecido. */
export function limparTrajeto(t: unknown): ConciergeOption["trajeto"] | undefined {
    const o = t as Record<string, unknown> | null;
    const minutos = Math.round(num(o?.minutos));
    const meio = o?.meio === "a pé" || o?.meio === "carro" ? o.meio : null;
    if (!o || minutos <= 0 || minutos > 600 || !meio) return undefined;
    const km = num(o.km);
    return { de: str(o.de, 120), minutos, meio, ...(km > 0 ? { km } : {}), estimado: o.estimado !== false };
}

/**
 * Confere as opções que chegaram: no máximo 3 por etapa e 15 no total.
 * Parceiro: só lugares que o app conhece. Quem não é parceiro (parceiro: false) entra como dica,
 * sem preço e sem horário, e nunca dá para reservar.
 */
export function limparOpcoes(raw: unknown, lugarExiste: (id: string) => boolean): ConciergeOption[] {
    if (!Array.isArray(raw)) return [];
    const porEtapa: Record<string, number> = {};
    const vistos = new Set<string>();
    const out: ConciergeOption[] = [];
    for (const o of raw) {
        const placeId = str(o?.placeId, 120);
        const group = str(o?.group, 80);
        const name = str(o?.name, 120);
        const dica = o?.parceiro === false;
        // só parceiros (services/soParceiros.ts): a dica de quem não é parceiro fica desligada
        if (dica && SO_PARCEIROS) continue;
        if (!placeId || !group || !name || (!dica && !lugarExiste(placeId))) continue;
        const chave = `${group}|${placeId}`;
        if (vistos.has(chave) || (porEtapa[group] ?? 0) >= MAX_POR_ETAPA || out.length >= MAX_OPCOES) continue;
        vistos.add(chave);
        porEtapa[group] = (porEtapa[group] ?? 0) + 1;
        const priceFrom = dica ? 0 : num(o.priceFrom);
        const trajeto = limparTrajeto(o.trajeto);
        const desconto = !dica && str(o.desconto?.id, 120) && str(o.desconto?.titulo, 160) ? { id: str(o.desconto.id, 120), titulo: str(o.desconto.titulo, 160) } : null;
        out.push({
            group,
            placeId,
            name,
            category: str(o.category, 40),
            ...(str(o.subtype, 40) ? { subtype: subtipoDoApp(str(o.subtype, 40)) } : {}),
            city: str(o.city, 80),
            region: str(o.region, 40),
            rating: num(o.rating),
            visits: num(o.visits),
            ...(priceFrom > 0 ? { priceFrom } : {}),
            description: str(o.description),
            reason: str(o.reason),
            inside: str(o.inside),
            ...(!dica && str(o.time, 8) ? { time: str(o.time, 8) } : {}),
            ...(dica ? { parceiro: false, reservavel: false, ...(str(o.fonte, 40) ? { fonte: str(o.fonte, 40) } : {}) } : {}),
            ...(str(o.bairro, 80) ? { bairro: str(o.bairro, 80) } : {}),
            ...(!dica && o.respondeNaHora === true ? { respondeNaHora: true } : {}),
            ...(trajeto ? { trajeto } : {}),
            ...(desconto ? { desconto } : {}),
            // Perto de mim: só a distância (a posição nunca volta do motor)
            ...(typeof o.distanciaKm === "number" && Number.isFinite(o.distanciaKm) && o.distanciaKm >= 0 && o.distanciaKm <= 1000 ? { distanciaKm: Math.round(o.distanciaKm * 10) / 10 } : {}),
        });
    }
    return out;
}

/** As etapas na ordem em que chegaram, cada uma com suas opções. */
export function agruparOpcoes(options: ConciergeOption[]): { group: string; items: ConciergeOption[] }[] {
    const grupos: { group: string; items: ConciergeOption[] }[] = [];
    for (const o of options) {
        const g = grupos.find((x) => x.group === o.group);
        if (g) g.items.push(o);
        else grupos.push({ group: o.group, items: [o] });
    }
    return grupos;
}

/**
 * O que a pessoa já escolheu nas opções da mensagem `indice`: olha as mensagens dela depois
 * dessa (o texto de "Escolher" é fixo, montado por `frase`). A última escolha de cada etapa vale.
 */
export function escolhas(messages: ConciergeMessage[], indice: number, frase: (o: ConciergeOption) => string): Record<string, string> {
    const options = messages[indice]?.options ?? [];
    const out: Record<string, string> = {};
    for (const m of messages.slice(indice + 1)) {
        if (m.role !== "viajante") continue;
        const o = options.find((x) => frase(x) === m.text.trim());
        if (o) out[o.group] = o.placeId;
    }
    return out;
}

/** Índice da última mensagem do concierge que trouxe opções (ou -1). */
export function ultimaComOpcoes(messages: ConciergeMessage[]): number {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].options?.length) return i;
    return -1;
}
