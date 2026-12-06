/**
 * 🧪 Concierge simulado — responde aqui mesmo, sem internet e sem custo.
 *
 * Lê o pedido (em pt, en ou es), acha os tipos de lugar pedidos (surf, pousada,
 * jantar caiçara…) e monta um plano com os lugares do CATÁLOGO:
 *   - modo demonstração ligado → os lugares inventados da pasta demo/;
 *   - desligado → os parceiros de verdade (enquanto não há servidor, nenhum,
 *     e o concierge convida a pessoa a ser a primeira).
 */
import { catalogo } from "@/services/catalogo";
import { t } from "@/services/i18nService";
import type { Place, Region } from "@/types/borai";
import type { ConciergeClient, ConciergeMessage, ConciergePlan, ConciergeReply, ConciergeRequest, PlanItem } from "./types";

let seq = 0;
const nextId = () => `m-${Date.now()}-${seq++}`;

const norm = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");

/** Palavras (sem acento) que apontam para cada tipo de lugar, nos três idiomas. */
const PALAVRAS: Record<string, string[]> = {
    caicara: ["caicara", "frutos do mar", "seafood", "mariscos", "peixe", "fish", "pescado", "moqueca"],
    bistro: ["bistro", "romantic", "jantar a dois", "dinner for two", "cena para dos", "degustacao", "tasting"],
    caipira: ["caipira", "fogao a lenha", "roca", "country food", "campesina"],
    pizzaria: ["pizza"],
    cafe: ["cafe com", "coffee", "cafeteria", "cafe especial", "a cafe", "um cafe"],
    barDrinques: ["drinque", "drink", "cocktail", "trago", "bar com musica", "bar with", "bar con"],
    cervejaria: ["cerveja", "beer", "cerveza", "brewery", "cerveceria"],
    barPraia: ["pe na areia", "beach bar", "bar en la arena", "quiosque"],
    vinhos: ["vinho", "wine", "vino"],
    surf: ["surf"],
    ioga: ["ioga", "yoga"],
    escalada: ["escala", "climb", "escal"],
    sup: ["stand up", "remada", "paddle"],
    culinaria: ["aula de cozinha", "cooking class", "clase de cocina", "culinaria"],
    barco: ["barco", "boat", "escuna", "lancha", "ilhas", "islands", "islas", "saveiro"],
    cachoeira: ["cachoeira", "waterfall", "cascada"],
    trilha: ["trilha", "hike", "sendero", "mirante", "lookout", "mirador"],
    rafting: ["rafting", "corredeira"],
    spa: ["spa", "ofuro"],
    massagem: ["massag", "masaje"],
    termas: ["terma", "agua mineral", "hot spring"],
    ceramica: ["ceramica", "pottery", "torno"],
    museu: ["museu", "museum", "museo"],
    centroHistorico: ["historico", "historic", "colonial"],
    pousada: ["pousada", "inn", "posada"],
    hotel: ["hotel"],
    casa: ["casa inteira", "chale", "cabin", "whole house"],
};

/** Pedidos gerais, quando a pessoa não diz o tipo exato. */
const GERAIS: Record<string, string[]> = {
    comer: ["jantar", "almoco", "comer", "dinner", "lunch", "eat", "cena", "cenar", "almuerzo", "restaurante", "restaurant"],
    beber: ["beber", "bar", "drink"],
    hospedagem: ["dormir", "hospedagem", "sleep", "stay", "alojamiento", "quarto", "room"],
};

const REGIOES: Record<Region, string[]> = {
    litoral: ["praia", "beach", "playa", "litoral", "coast", "costa"],
    serra: ["serra", "montanha", "mountain", "sierra", "montana", "lareira", "fireplace", "chimenea"],
    interior: ["interior", "countryside", "campo"],
};

const DIA_HOJE = new Set(["comer", "beber", "bemestar", "cultura", "hospedagem"]);

/** Procura cada palavra no começo de uma palavra do texto ("inn" não casa com "dinner"; "bar" não casa com "barco"). */
function firstIndex(text: string, words: string[]) {
    let best = -1;
    for (const w of words) {
        const esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const i = text.search(new RegExp(`\\b${esc}${w.length <= 3 ? "\\b" : ""}`));
        if (i >= 0 && (best < 0 || i < best)) best = i;
    }
    return best;
}

function wanted(text: string, places: Place[]): string[] {
    const found: { key: string; at: number }[] = [];
    for (const [key, words] of Object.entries(PALAVRAS)) {
        const at = firstIndex(text, words);
        if (at >= 0) found.push({ key, at });
    }
    for (const [cat, words] of Object.entries(GERAIS)) {
        const at = firstIndex(text, words);
        const already = found.some((f) => places.find((p) => p.subtype === f.key)?.category === cat);
        if (at >= 0 && !already) found.push({ key: `cat:${cat}`, at });
    }
    return found.sort((a, b) => a.at - b.at).map((f) => f.key);
}

function pick(key: string, places: Place[], region?: Region, city?: string, skip: string[] = []): Place | undefined {
    const pool = places.filter((p) => (key.startsWith("cat:") ? p.category === key.slice(4) : p.subtype === key) && !skip.includes(p.id));
    const by = (list: Place[]) => [...list].sort((a, b) => b.rating - a.rating || b.visits - a.visits)[0];
    return by(pool.filter((p) => city && p.city === city)) ?? by(pool.filter((p) => region && p.region === region)) ?? by(pool);
}

/**
 * Um item do plano. O primeiro escolhe o dia pelo tipo (jantar hoje, aula amanhã cedo).
 * O segundo fica no mesmo dia se o primeiro é amanhã, sempre num horário depois do primeiro.
 */
function item(p: Place, prev?: PlanItem): PlanItem {
    const own = DIA_HOJE.has(p.category) ? "hoje" : "amanha";
    const dayKey = prev?.dayKey === "amanha" ? "amanha" : own;
    const later = prev && prev.dayKey === dayKey ? p.slots.find((s) => s > prev.time) : undefined;
    return {
        placeId: p.id,
        label: `${t(`subtipos.${p.subtype}`)} · ${p.city}`,
        time: later ?? p.slots[Math.min(1, p.slots.length - 1)],
        dayLabel: t(dayKey === "hoje" ? "comum.hoje" : "comum.amanha"),
        dayKey,
    };
}

const say = (text: string, extra: Partial<ConciergeMessage> = {}): ConciergeMessage => ({ id: nextId(), role: "concierge", text, at: Date.now(), ...extra });

function peopleIn(text: string) {
    const m = text.match(/\b([2-9])\b/) ?? (/(somos dois|dos dois|two of us|para dos|somos dos|a dois|for two)/.test(text) ? ["", "2"] : null);
    return m ? Number(m[1]) : 2;
}

function reply(req: ConciergeRequest): ConciergeMessage[] {
    const places = catalogo.places();
    const raw = req.text;
    const text = norm(raw);

    if (raw === t("concierge.plano.reservarOsDois") || raw === t("concierge.plano.reservar")) {
        return [say(t("concierge.mock.planoConfirmado"))];
    }

    if (!places.length) {
        return [say(t("concierge.mock.semParceiros"))];
    }

    // Pediu um lugar pelo nome ("Quero o Bistrô Cajá Manso")
    const byName = places.find((p) => text.includes(norm(p.name)));
    if (byName) {
        return [say(t("concierge.mock.umLugar", { lugar: byName.name, cidade: byName.city }), { plan: plan([byName], peopleIn(text)) })];
    }

    const city = places.map((p) => p.city).find((c) => text.includes(norm(c)));
    const region = (Object.keys(REGIOES) as Region[]).find((r) => firstIndex(text, REGIOES[r]) >= 0);
    const keys = wanted(text, places).slice(0, 2);

    if (!keys.length) {
        return [say(t("concierge.mock.padrao"), { quickReplies: catalogo.conversations().slice(0, 3).map((c) => c.ask[lang(req)]) })];
    }

    const chosen: Place[] = [];
    for (const k of keys) {
        const ref = chosen[0];
        const p = pick(k, places, region ?? ref?.region, city ?? ref?.city, chosen.map((c) => c.id));
        if (p) chosen.push(p);
    }
    if (!chosen.length) return [say(t("concierge.mock.padrao"))];

    const others = places
        .filter((p) => p.subtype === chosen[0].subtype && !chosen.includes(p))
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 2);

    return [
        say(t(chosen.length > 1 ? "concierge.mock.planoIntro" : "concierge.mock.umLugar", { lugar: chosen[0].name, cidade: chosen[0].city }), {
            plan: plan(chosen, peopleIn(text)),
            quickReplies: others.map((o) => t("concierge.mock.queroOutro", { lugar: o.name })),
        }),
    ];
}

function plan(list: Place[], people: number): ConciergePlan {
    return {
        title: t("concierge.plano.titulo", { city: list[0].city }),
        people,
        items: list.reduce<PlanItem[]>((acc, p) => [...acc, item(p, acc[acc.length - 1])], []),
    };
}

const lang = (req: ConciergeRequest) => (req.language === "en" ? "en" : req.language === "es" ? "es" : "pt");

export const mockConcierge: ConciergeClient = {
    name: "simulado",
    async send(req: ConciergeRequest): Promise<ConciergeReply> {
        // Um respiro curto, para a conversa parecer gente e o "montando" aparecer.
        await new Promise((r) => setTimeout(r, 700));
        return { messages: reply(req) };
    },
};
