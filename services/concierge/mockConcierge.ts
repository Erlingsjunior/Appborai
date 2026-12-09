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
import { melhorDesconto } from "@/services/descontos";
import { t } from "@/services/i18nService";
import { dicasDaCidade, guiaDemo, mesmaCidade, noDestino, baseTemParceiros, nomeDaCidade } from "@/services/cidades";
import type { Place, Region } from "@/types/borai";
import type { ConciergeClient, ConciergeMessage, ConciergeOption, ConciergePlan, ConciergeReply, ConciergeRequest, PlanItem, Trajeto } from "./types";
import { agruparOpcoes, escolhas, ultimaComOpcoes } from "./opcoes";
import { linhaDoTipo } from "@/services/tipoDoLugar";
import { horariosParaReservar } from "@/services/horarios";
import { BUSCA_DO_FOCO, dentroDaRegua, ehFoco, type RegiaoRegua } from "./foco";

/** O texto que o botão "Escolher" manda. O mesmo texto é lido de volta para saber o que foi escolhido. */
export const fraseEscolha = (o: Pick<ConciergeOption, "name" | "group">) => t("concierge.opcoes.escolho", { lugar: o.name, etapa: o.group });

/** Viagem ou fim de semana: o concierge oferece onde ficar primeiro. */
const VIAGEM = ["fim de semana", "final de semana", "weekend", "fin de semana", "viagem", "trip", "viaje", "feriado", "holiday", "dormir", "noites", "nights", "noches"];

const ETAPA: Record<string, string> = { transporte: "transporte", hospedagem: "ondeFicar", comer: "ondeComer", beber: "ondeBeber", experiencias: "oQueFazer", passeios: "passeio", bemestar: "bemEstar", cultura: "cultura" };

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
    van: ["van", "transfer em grupo", "shuttle"],
    aluguelCarro: ["alugar carro", "aluguel de carro", "rent a car", "car rental", "alquiler de auto"],
    travessia: ["travessia", "balsa", "ferry", "taxi boat", "barco para a ilha"],
    churrascaria: ["churrasc", "picanha", "rodizio", "steakhouse", "parrilla", "asado"],
    japones: ["japones", "sushi", "japanese", "ramen", "liberdade"],
    italiano: ["italian", "massa", "pasta", "cantina", "bixiga"],
    padaria: ["padaria", "bakery", "panaderia", "pao na chapa"],
    hamburgueria: ["hamburg", "burger", "lanche"],
    pub: ["pub", "boteco", "happy hour", "chopp", "chope"],
    barJazz: ["jazz", "musica ao vivo", "live music", "musica en vivo"],
    rooftop: ["rooftop", "terraco", "vista da cidade", "skyline", "azotea"],
    passeio: ["paulista", "passeio a pe", "walking tour", "caminhada", "paseo"],
    feira: ["feira", "street market", "mercadillo", "antiguidades"],
    parque: ["parque", "park", "piquenique", "picnic"],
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
    barbearia: ["barbearia", "barber", "barberia", "barba", "beard", "haircut", "corte de cabelo", "corte de pelo"],
    hotel: ["hotel"],
    casa: ["casa inteira", "chale", "cabin", "whole house"],
};

/** Pedidos gerais, quando a pessoa não diz o tipo exato. */
const GERAIS: Record<string, string[]> = {
    comer: ["mesa para", "table for", "jantar", "almoco", "comer", "dinner", "lunch", "eat", "cena", "cenar", "almuerzo", "restaurante", "restaurant"],
    beber: ["beber", "bar", "drink"],
    hospedagem: ["dormir", "hospedagem", "sleep", "stay", "alojamiento", "quarto", "room"],
};

const REGIOES: Record<Region, string[]> = {
    litoral: ["praia", "beach", "playa", "litoral", "coast", "costa"],
    serra: ["serra", "montanha", "mountain", "sierra", "montana", "lareira", "fireplace", "chimenea"],
    interior: ["interior", "countryside", "campo"],
    cidade: ["cidade grande", "capital", "big city", "gran ciudad"],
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

function wanted(text: string, places: Place[]): { key: string; at: number }[] {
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
    return found.sort((a, b) => a.at - b.at);
}

/** Pedaço da frase em volta de uma posição: "jantar caiçara hoje | e aula de surf amanhã cedo". */
const SEPARA = /,|;|\.| e | and | y | depois | then | luego /g;
function trecho(text: string, at: number) {
    let start = 0;
    let end = text.length;
    for (const m of text.matchAll(SEPARA)) {
        const i = m.index ?? 0;
        if (i < at) start = i + m[0].length;
        else if (i >= at) {
            end = i;
            break;
        }
    }
    return text.slice(start, end);
}

function pick(key: string, places: Place[], region?: Region, city?: string, skip: string[] = []): Place | undefined {
    const pool = places.filter((p) => (key.startsWith("cat:") ? p.category === key.slice(4) : p.subtype === key) && !skip.includes(p.id));
    const by = (list: Place[]) => [...list].sort((a, b) => b.rating - a.rating || b.visits - a.visits)[0];
    return by(pool.filter((p) => city && p.city === city)) ?? by(pool.filter((p) => region && p.region === region)) ?? by(pool);
}

type When = { dayKey: PlanItem["dayKey"]; dayLabel: string; dateLabel?: string; time?: string };

const DIAS: string[][] = [
    ["domingo", "sunday"],
    ["segunda", "monday", "lunes"],
    ["terca", "tuesday", "martes"],
    ["quarta", "wednesday", "miercoles"],
    ["quinta", "thursday", "jueves"],
    ["sexta", "friday", "viernes"],
    ["sabado", "saturday"],
];
const HORA = /\b(\d{1,2})(?:h|:)(\d{2})?(?!\d)|\b(\d{1,2}) ?(am|pm)\b/;

/** Quando a pessoa quer ir: "hoje", "amanhã", "sábado", "às 8h", "8 pm". */
function whenIn(text: string, language: string): When | undefined {
    const m = text.match(HORA);
    let time: string | undefined;
    if (m) {
        let h = Number(m[1] ?? m[3]);
        if (m[4] === "pm" && h < 12) h += 12;
        if (h <= 23) time = `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
    }
    const day = DIAS.findIndex((names) => firstIndex(text, names) >= 0);
    if (day >= 0) {
        const d = new Date();
        d.setDate(d.getDate() + (((day - d.getDay() + 7) % 7) || 7));
        return {
            dayKey: "data",
            dayLabel: d.toLocaleDateString(language, { weekday: "long" }),
            dateLabel: d.toLocaleDateString(language, { weekday: "short", day: "2-digit", month: "2-digit" }),
            time,
        };
    }
    if (firstIndex(text, ["amanha", "tomorrow", "manana"]) >= 0) return { dayKey: "amanha", dayLabel: t("comum.amanha"), time };
    if (firstIndex(text, ["hoje", "today", "tonight", "hoy", "esta noche"]) >= 0) return { dayKey: "hoje", dayLabel: t("comum.hoje"), time };
    return time ? { dayKey: "hoje", dayLabel: t("comum.hoje"), time } : undefined;
}

/**
 * Um item do plano. O primeiro escolhe o dia pelo tipo (jantar hoje, aula amanhã cedo).
 * O segundo fica no mesmo dia se o primeiro é amanhã, sempre num horário depois do primeiro.
 */
function item(p: Place, prev?: PlanItem, when?: When, ownWhen?: When): PlanItem {
    // ownWhen: o dia dito junto deste lugar na frase ("surf amanhã"); vale mais que tudo.
    const w = ownWhen ?? (!prev ? when : undefined);
    const own = DIA_HOJE.has(p.category) ? "hoje" : "amanha";
    const keep = !w && prev && prev.dayKey !== "hoje";
    const dayKey = w ? w.dayKey : keep ? prev.dayKey : own;
    const later = prev && prev.dayKey === dayKey && (!w || w.dayLabel === prev.dayLabel) ? horariosParaReservar(p).find((s) => s > prev.time) : undefined;
    return {
        placeId: p.id,
        label: linhaDoTipo(p, t),
        time: w?.time || later || horariosParaReservar(p)[Math.min(1, horariosParaReservar(p).length - 1)],
        dayLabel: w ? w.dayLabel : keep ? prev.dayLabel : t(dayKey === "hoje" ? "comum.hoje" : "comum.amanha"),
        dateLabel: w ? w.dateLabel : keep ? prev.dateLabel : undefined,
        dayKey,
    };
}

const say = (text: string, extra: Partial<ConciergeMessage> = {}): ConciergeMessage => ({ id: nextId(), role: "concierge", text, at: Date.now(), ...extra });

/** Quantas pessoas: "para 4", "somos dois", "casal", "sozinho". Sem dizer, dois. */
function peopleIn(text: string, fallback = 2) {
    const clean = text.replace(new RegExp(HORA.source, "g"), " ");
    const m = clean.match(/\b([1-9]|1[0-2])\b/);
    if (m) return Number(m[1]);
    if (/\b(sozinh[oa]|alone|solo|so eu)\b/.test(clean)) return 1;
    if (/\b(casal|couple|pareja|somos dois|somos duas|dos dois|two of us|para dos|somos dos|a dois|for two)\b/.test(clean)) return 2;
    if (/\b(tres|three)\b/.test(clean)) return 3;
    if (/\b(quatro|four|cuatro)\b/.test(clean)) return 4;
    return fallback;
}

/** O plano mais recente da conversa, para o concierge seguir dele ("e se for amanhã?"). */
function lastPlan(history: ConciergeMessage[]): ConciergePlan | undefined {
    for (let i = history.length - 1; i >= 0; i--) if (history[i].plan) return history[i].plan;
    return undefined;
}

const gente = (n: number) => (n === 1 ? t("comum.pessoa") : t("comum.pessoas", { n }));

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Número fixo a partir de um texto (o mesmo texto dá sempre o mesmo número). */
function hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

/** Na demonstração: de 4 a 19 minutos; até 12, a pé. Sempre estimado ("cerca de"). */
export function trajetoDemo(de: string, para: string): Trajeto {
    const minutos = 4 + (hash(`${de}→${para}`) % 16);
    const meio = minutos <= 12 ? "a pé" : "carro";
    return { de, minutos, meio, km: Math.round(minutos * (meio === "a pé" ? 0.08 : 0.4) * 10) / 10, estimado: true };
}

/** Negócios: o que organizar, lido no pedido (o cartão "Sua agenda" escreve o pedido com estas palavras). */
const NEGOCIOS: { chave: string; cat: Place["category"]; palavras: string[] }[] = [
    { chave: "hotel", cat: "hospedagem", palavras: ["hotel", "hospedagem", "onde ficar", "dormir", "stay", "alojamiento"] },
    { chave: "refeicao", cat: "comer", palavras: ["almoco", "jantar", "refeicao", "lunch", "dinner", "meal", "almuerzo", "cena", "comida"] },
    { chave: "transporte", cat: "transporte", palavras: ["transporte", "transport", "translado", "taxi", "motorista", "transfer", "traslado", "chofer", "driver"] },
    { chave: "trabalho", cat: "trabalho", palavras: ["coworking", "sala de reuniao", "meeting room", "sala de reunion", "lugar para trabalhar"] },
    { chave: "noite", cat: "beber", palavras: ["noite livre", "free evening", "noche libre"] },
];

function respostaNegocios(req: ConciergeRequest, text: string, pool: Place[], guia: ConciergeMessage["guia"]): ConciergeMessage[] | null {
    const comp = req.negocios?.compromisso;
    if (!comp) return null;
    const l = lang(req);
    const chaves = NEGOCIOS.filter((n) => firstIndex(text, n.palavras) >= 0 || (n.chave === "noite" && req.negocios?.noiteLivre));
    const etapas = chaves.length ? chaves : NEGOCIOS.slice(0, 2);
    const almoco = firstIndex(text, ["almoco", "lunch", "almuerzo"]) >= 0 && firstIndex(text, ["jantar", "dinner", "cena"]) < 0;
    const perto = comp.local?.trim() || req.destino?.cidade || "";
    const options: ConciergeOption[] = [];
    for (const n of etapas) {
        const tres = pool.filter((p) => p.category === n.cat).sort((a, b) => b.rating - a.rating || b.visits - a.visits).slice(0, 3);
        if (!tres.length) continue;
        const group = t(`negocios.etapas.${n.chave === "refeicao" ? (almoco ? "almoco" : "jantar") : n.chave}`);
        for (const p of tres) {
            const desconto = melhorDesconto(catalogo.descontos(p), new Date());
            const trajeto = perto && n.cat !== "transporte" ? trajetoDemo(perto, p.id) : undefined;
            options.push({
                group,
                placeId: p.id,
                name: p.name,
                category: p.category,
                city: p.city,
                region: p.region,
                rating: p.rating,
                visits: p.visits,
                priceFrom: p.priceFrom,
                description: p.description[l],
                reason: [p.now[l], ...p.tags.slice(0, 2).map((x) => x[l])].join(" · "),
                inside: p.description[l],
                ...(n.cat === "comer" ? { time: almoco ? "12:30" : "20:00" } : n.cat === "beber" ? { time: "21:00" } : {}),
                ...(trajeto ? { trajeto } : {}),
                ...(desconto ? { desconto: { id: desconto.id, titulo: desconto.titulo } } : {}),
            });
        }
    }
    if (!options.length) return null;
    return [say(perto ? t("negocios.mock.pronto", { local: perto }) : t("negocios.mock.prontoSemLocal"), { options, ...(guia ? { guia } : {}) })];
}

/* ───────────── Etapas do pedido: um pedaço da frase = uma etapa ───────────── */

/** Refeição dita no pedaço: muda o horário e o nome da etapa. */
const REFEICOES: { chave: "cafe" | "almoco" | "jantar"; hora: string; palavras: string[] }[] = [
    { chave: "cafe", hora: "08:30", palavras: ["cafe da manha", "breakfast", "desayuno"] },
    { chave: "almoco", hora: "12:30", palavras: ["almoco", "almocar", "lunch", "almuerzo", "almorzar"] },
    { chave: "jantar", hora: "20:00", palavras: ["jantar", "janta", "dinner", "cena", "cenar"] },
];

/** Desejos que não são um tipo de lugar: procuro nas categorias certas quem fala disso. */
const DESEJOS: { chave: string; cats: Place["category"][]; termos: string[]; palavras: string[]; hora?: string }[] = [
    { chave: "piscina", cats: ["hospedagem", "bemestar"], termos: ["piscina", "pool", "day use"], palavras: ["piscina", "nadar", "pool", "swim", "natacion"], hora: "14:00" },
    { chave: "churrasco", cats: ["comer"], termos: ["churrasc", "picanha", "carne", "parrilla", "steak", "brasa"], palavras: ["picanha", "churrasc", "rodizio", "carne", "steak", "parrilla", "asado", "costela"] },
    // "Como chegar": traslado do aeroporto, transfer, van, motorista, carro alugado, travessia de barco
    { chave: "transporte", cats: ["transporte"], termos: [], palavras: ["como chegar", "aeroporto", "airport", "aeropuerto", "transfer", "traslado", "translado", "van", "motorista", "driver", "chofer", "alugar carro", "aluguel de carro", "alugar um carro", "rent a car", "car rental", "alquilar auto", "alquiler de auto", "travessia", "balsa", "ferry", "how to get", "como llegar"] },
    { chave: "pub", cats: ["beber"], termos: ["pub", "cerveja", "chopp", "beer", "drinque"], palavras: ["pub", "boteco", "happy hour", "chopp", "chope"], hora: "21:00" },
];

/** "Como chegar": o jeito pedido (aluguel, van, barco…) vira os termos que escolhem o parceiro certo. */
const JEITOS_DE_CHEGAR: { palavras: string[]; termos: string[] }[] = [
    { palavras: ["alugar carro", "aluguel de carro", "alugar um carro", "rent a car", "car rental", "alquilar auto", "alquiler de auto"], termos: ["aluguel", "rental", "alquiler"] },
    { palavras: ["van", "shuttle", "transfer em grupo"], termos: ["van"] },
    { palavras: ["travessia", "balsa", "ferry", "barco"], termos: ["travessia", "barco", "boat"] },
    { palavras: ["aeroporto", "airport", "aeropuerto", "traslado", "translado", "transfer"], termos: ["aeroporto", "airport", "aeropuerto"] },
    { palavras: ["motorista", "driver", "chofer"], termos: ["motorista", "driver", "chofer"] },
];

type EtapaPedido = { key: string; group: string; time?: string; cats?: Place["category"][]; termos?: string[] };

/** Divide o pedido em pedaços ("picanha no almoço, piscina e jantar num pub") e acha a etapa de cada um. */
export function etapasDoPedido(text: string, places: Place[]): EtapaPedido[] {
    const pedacos = text.split(SEPARA).map((x) => x.trim()).filter(Boolean);
    const out: EtapaPedido[] = [];
    for (const p of pedacos) {
        const ref = REFEICOES.find((r) => firstIndex(p, r.palavras) >= 0);
        const desejo = DESEJOS.find((d) => firstIndex(p, d.palavras) >= 0);
        const tipo = Object.entries(PALAVRAS).find(([, w]) => firstIndex(p, w) >= 0)?.[0];
        const geral = Object.entries(GERAIS).find(([, w]) => firstIndex(p, w) >= 0)?.[0];
        const nomeRef = ref ? t(`concierge.etapas.${ref.chave}`) : "";
        let e: EtapaPedido | null = null;
        if (desejo) {
            const nomeDesejo = t(`concierge.etapas.${desejo.chave}`);
            const comer = desejo.cats.includes("comer");
            const termos = desejo.chave === "transporte" ? JEITOS_DE_CHEGAR.filter((j) => firstIndex(`${p} `, j.palavras) >= 0).flatMap((j) => j.termos) : desejo.termos;
            e = { key: `desejo:${desejo.chave}`, cats: desejo.cats, termos, group: ref ? (comer ? `${nomeRef} · ${nomeDesejo}` : `${nomeRef} · ${nomeDesejo}`) : nomeDesejo, time: ref?.hora ?? desejo.hora };
        } else if (tipo) {
            e = { key: tipo, group: ref ? `${nomeRef} · ${t(`subtipos.${tipo}`)}` : t(`subtipos.${tipo}`), time: ref?.hora };
        } else if (ref) {
            e = { key: "cat:comer", group: nomeRef, time: ref.hora };
        } else if (geral) {
            e = { key: `cat:${geral}`, group: t(`concierge.etapas.${ETAPA[geral] ?? "oQueFazer"}`) };
        }
        if (e && !out.some((x) => x.group === e!.group)) out.push(e);
    }
    // Ninguém fica de fora por falta de lugar parecido: a etapa só entra se há onde ir.
    return out.filter((e) => places.some((p) => (e.cats ? e.cats.includes(p.category) : e.key.startsWith("cat:") ? p.category === e.key.slice(4) : p.subtype === e.key))).slice(0, 4);
}

/** Lugares de uma etapa: quem combina com o desejo primeiro, depois a nota. */
function opcoesDaEtapa(e: EtapaPedido, places: Place[], region?: Region, city?: string, skip: string[] = []): Place[] {
    const doTipo = places.filter((p) => !skip.includes(p.id) && (e.cats ? e.cats.includes(p.category) : e.key.startsWith("cat:") ? p.category === e.key.slice(4) : p.subtype === e.key));
    // Bar de noite não é balada da madrugada.
    const ordenado = e.key === "desejo:pub" ? doTipo.filter((p) => p.subtype !== "balada").concat(doTipo.filter((p) => p.subtype === "balada")) : doTipo;
    // Almoço só com quem abre no almoço; jantar, com quem abre à noite (se houver algum assim).
    const naHora = e.time ? ordenado.filter((p) => p.slots.some((x) => Math.abs(minutos(x) - minutos(e.time!)) <= 90)) : ordenado;
    let pool = naHora.length ? naHora : ordenado;
    // 1º o desejo (piscina é piscina, mesmo que seja em outra cidade); 2º a cidade; 3º a região.
    const texto = (p: Place) => norm(JSON.stringify([p.name, p.description, p.tags, p.menu]));
    const combina = pool.filter((p) => (e.termos ?? []).some((w) => texto(p).includes(w)));
    if (combina.length) pool = combina;
    const naCidade = city ? pool.filter((p) => p.city === city) : [];
    const naRegiao = region ? pool.filter((p) => p.region === region) : [];
    if (naCidade.length) pool = naCidade;
    else if (naRegiao.length) pool = naRegiao;
    // Pediu pub: pub de verdade na frente, depois outros bares, balada por último.
    const bar = (p: Place) => (e.key !== "desejo:pub" ? 0 : p.subtype === "pub" ? 2 : p.subtype !== "balada" ? 1 : 0);
    return [...pool].sort((a, b) => bar(b) - bar(a) || b.rating - a.rating || b.visits - a.visits).slice(0, 3);
}

const minutos = (h: string) => {
    const [a, b] = h.split(":").map(Number);
    return (a || 0) * 60 + (b || 0);
};

/** O horário do lugar mais perto do que a pessoa quer (o lugar só aceita os horários dele). */
export function horarioPerto(slots: string[], quer: string): string | undefined {
    if (!slots.length) return undefined;
    return [...slots].sort((a, b) => Math.abs(minutos(a) - minutos(quer)) - Math.abs(minutos(b) - minutos(quer)))[0];
}

function reply(req: ConciergeRequest): ConciergeMessage[] {
    // A régua (região e gasto por item) vale para tudo o que o concierge oferece.
    const todos = catalogo.places();
    // a cidade (ou o país) é a base; Litoral, Serra e Interior valem perto dela
    const destino = req.destino && (req.destino.cidade || req.destino.soPais) ? req.destino : undefined;
    const places = destino
        ? todos.filter((p) => noDestino(p, destino, req.region ?? "") && dentroDaRegua(p, "", req.budgetMax))
        : todos.filter((p) => dentroDaRegua(p, (req.region ?? "") as RegiaoRegua, req.budgetMax));
    const raw = req.text;
    let text = norm(raw);
    // Respondeu "Em que cidade?": junto a resposta ao pedido de antes.
    const ultimaDoConcierge = [...req.history].reverse().find((m) => m.role === "concierge");
    const respondeuCidade = ultimaDoConcierge?.text === t("concierge.mock.qualCidade");
    if (respondeuCidade) {
        const antes = [...req.history].reverse().find((m) => m.role === "viajante")?.text ?? "";
        text = norm(antes) + (norm(raw) === norm(t("concierge.mock.tantoFaz")) ? "" : ` em ${norm(raw)}`);
    }
    const guia = destino ? guiaDemo(destino, lang(req)) : undefined;

    // Cidade grande sem nenhum parceiro: o concierge fala só da cidade, sem citar estabelecimento.
    if (destino && !baseTemParceiros(todos, destino) && todos.length) {
        const cidade = nomeDaCidade(destino, lang(req));
        const dicas = dicasDaCidade(destino.cidade);
        const dica = dicas ? ` ${(req.focus === "negocios" ? dicas.trabalho : dicas.noite)[lang(req)]}` : "";
        return [say(t("cidade.mock.semParceiros", { cidade }) + dica, { semParceiros: true, ...(guia ? { guia } : {}) })];
    }

    // Negócios com o compromisso marcado: tudo perto dele e no horário (hotel, refeição, transporte, sala, noite).
    if (req.focus === "negocios" && req.negocios?.compromisso) {
        // Sem cidade escolhida, a agenda de negócios fica na cidade grande que tem parceiros.
        const naCidade = places.filter((p) => p.region === "cidade");
        const pool = destino || !naCidade.length ? places : naCidade;
        const r = respostaNegocios(req, text, pool, guia);
        if (r) return r;
    }

    if (raw === t("concierge.plano.reservarOsDois") || raw === t("concierge.plano.reservar")) {
        return [say(t("concierge.mock.planoConfirmado"))];
    }

    if (!places.length) {
        return [say(t(todos.length ? "concierge.mock.foraDaRegua" : "concierge.mock.semParceiros"))];
    }

    // Tocou em "Escolher" num cartão: anoto e peço a próxima etapa; com tudo escolhido, monto o plano.
    const iOpc = ultimaComOpcoes(req.history);
    if (iOpc >= 0) {
        const opts = req.history[iOpc].options!;
        const escolhida = opts.find((o) => fraseEscolha(o) === raw.trim());
        if (escolhida) {
            const conversa: ConciergeMessage[] = [...req.history, { id: "agora", role: "viajante", text: raw.trim(), at: Date.now() }];
            const feitas = escolhas(conversa, iOpc, fraseEscolha);
            const etapas = agruparOpcoes(opts);
            const falta = etapas.find((e) => !feitas[e.group]);
            if (falta) return [say(t("concierge.mock.escolhaAnotada", { lugar: escolhida.name, etapa: falta.group }))];
            const pedido = pedidoAntes(req.history, iOpc);
            const lista = etapas.map((e) => catalogo.place(feitas[e.group])).filter((x): x is Place => !!x);
            return [say(t("concierge.mock.planoDasEscolhas"), { plan: plan(lista, peopleIn(pedido), whenIn(pedido, req.language), [], horariosDasOpcoes(opts)) })];
        }
    }

    const when = whenIn(text, req.language);

    // Pediu um lugar pelo nome ("Quero reservar no Bistrô Cajá Manso"): já separo e pergunto o que falta.
    const byName = places.find((p) => text.includes(norm(p.name)));
    if (byName) {
        const pl = plan([byName], peopleIn(text), when);
        const it = pl.items[0];
        return [
            say(t("concierge.mock.lugarEscolhido", { lugar: byName.name, dia: it.dayLabel, hora: it.time, pessoas: gente(pl.people) }), {
                plan: pl,
                quickReplies: [cap(t("comum.amanha")), t("concierge.mock.somosQuatro")],
            }),
        ];
    }

    const city = places.map((p) => p.city).find((c) => text.includes(norm(c)));
    const region = (Object.keys(REGIOES) as Region[]).find((r) => firstIndex(text, REGIOES[r]) >= 0) ?? places.find((p) => p.city === city)?.region;
    const found = wanted(text, places).slice(0, 2);
    let keys = found.map((f) => f.key);
    // Dia de cada pedido, lido no pedaço da frase onde ele aparece ("jantar hoje e surf amanhã").
    const whens = found.map((f) => whenIn(trecho(text, f.at), req.language));

    // Só mudou o dia, a hora ou as pessoas: ajusto o último plano da conversa.
    const prev = lastPlan(req.history);
    if (!keys.length && prev && (when || /\d|somos|we're|we are|casal|couple|pareja/.test(text))) {
        const kept = prev.items.map((i) => catalogo.place(i.placeId)).filter((p): p is Place => !!p);
        const pl = plan(kept, peopleIn(text, prev.people), when ?? { dayKey: prev.items[0].dayKey, dayLabel: prev.items[0].dayLabel, dateLabel: prev.items[0].dateLabel, time: prev.items[0].time });
        const it = pl.items[0];
        return [say(t("concierge.mock.ajustado", { dia: it.dayLabel, hora: it.time, pessoas: gente(pl.people) }), { plan: pl })];
    }

    // Pedido vago dentro de um foco ("algo bom para hoje" com foco Negócios): procuro pelo foco.
    if (!keys.length && ehFoco(req.focus)) keys = BUSCA_DO_FOCO[req.focus];

    if (!keys.length) {
        return [say(t("concierge.mock.padrao"), { quickReplies: catalogo.conversations().slice(0, 3).map((c) => c.ask[lang(req)]) })];
    }

    // Opções: até 3 por etapa, uma etapa por pedaço do pedido (almoço, piscina, jantar…),
    // com onde ficar primeiro quando é viagem. A pessoa escolhe uma por etapa.
    let etapas: EtapaPedido[] = etapasDoPedido(text, places);
    if (!etapas.length) etapas = keys.map((k) => ({ key: k, group: k.startsWith("cat:") ? t(`concierge.etapas.${ETAPA[k.slice(4)] ?? "oQueFazer"}`) : t(`subtipos.${k}`) }));
    const temHosp = etapas.some((e) => e.key === "cat:hospedagem" || places.find((p) => p.subtype === e.key)?.category === "hospedagem");
    if (!temHosp && firstIndex(text, VIAGEM) >= 0) etapas.unshift({ key: "cat:hospedagem", group: t("concierge.etapas.ondeFicar") });

    // Um dia com várias etapas e nenhuma cidade: pergunto antes de montar (a cidade dele ou outra?).
    const semLugar = !city && !region && !destino && !req.region;
    if (etapas.length >= 2 && semLugar && !respondeuCidade) {
        const cidades = [...new Set(places.map((p) => p.city))]
            .map((c) => ({ c, n: places.filter((p) => p.city === c).length }))
            .sort((a, b) => b.n - a.n)
            .slice(0, 4)
            .map((x) => x.c);
        return [say(t("concierge.mock.qualCidade"), { quickReplies: [...cidades, t("concierge.mock.tantoFaz")] })];
    }

    const l = lang(req);
    const options: ConciergeOption[] = [];
    let ref: Place | undefined;
    const faltou: string[] = [];
    const longe: string[] = [];
    for (const e of etapas.slice(0, 4)) {
        const tres = opcoesDaEtapa(e, places, region ?? ref?.region, city ?? ref?.city, options.map((o) => o.placeId));
        if (!tres.length) continue;
        ref = ref ?? tres[0];
        if (city && !tres.some((p) => p.city === city)) longe.push(e.group);
        if (e.termos && !tres.some((p) => (e.termos ?? []).some((w) => norm(JSON.stringify([p.name, p.description, p.tags, p.menu])).includes(w)))) faltou.push(e.group);
        for (const p of tres) {
            const desconto = melhorDesconto(catalogo.descontos(p), new Date());
            const hora = e.time ? horarioPerto(p.slots, e.time) : undefined;
            options.push({
                group: e.group,
                placeId: p.id,
                name: p.name,
                category: p.category,
                city: p.city,
                region: p.region,
                rating: p.rating,
                visits: p.visits,
                priceFrom: p.priceFrom,
                description: p.description[l],
                reason: [p.now[l], ...p.tags.slice(0, 2).map((x) => x[l])].join(" · "),
                inside: p.description[l],
                ...(hora ? { time: hora } : {}),
                ...(desconto ? { desconto: { id: desconto.id, titulo: desconto.titulo } } : {}),
            });
        }
    }
    if (options.length) {
        const intro =
            t("concierge.mock.opcoesIntro") +
            (longe.length && city ? ` ${t("concierge.mock.foraDaCidade", { etapas: longe.join(", "), cidade: city })}` : "") +
            (faltou.length ? ` ${t("concierge.mock.semIgual", { etapas: faltou.join(", ") })}` : "");
        return [say(intro, { options })];
    }

    const chosen: Place[] = [];
    const chosenWhens: (When | undefined)[] = [];
    keys.forEach((k, i) => {
        const ref = chosen[0];
        const p = pick(k, places, region ?? ref?.region, city ?? ref?.city, chosen.map((c) => c.id));
        if (p) {
            chosen.push(p);
            chosenWhens.push(whens[i]);
        }
    });
    if (!chosen.length) return [say(t("concierge.mock.padrao"))];

    const others = places
        .filter((p) => p.subtype === chosen[0].subtype && !chosen.includes(p))
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 2);

    return [
        say(t(chosen.length > 1 ? "concierge.mock.planoIntro" : "concierge.mock.umLugar", { lugar: chosen[0].name, cidade: chosen[0].city }), {
            plan: plan(chosen, peopleIn(text, chosen[0].category === "bemestar" ? 1 : 2), when, chosenWhens),
            quickReplies: others.map((o) => t("concierge.mock.queroOutro", { lugar: o.name })),
        }),
    ];
}

const ORDEM_DIA: Record<PlanItem["dayKey"], number> = { hoje: 0, amanha: 1, data: 2 };

/** O pedido que veio antes das opções; se foi a resposta de "Em que cidade?", junta as duas. */
function pedidoAntes(history: ConciergeMessage[], indice: number): string {
    const antes = history.slice(0, indice);
    const ultimo = [...antes].reverse().find((m) => m.role === "viajante");
    const i = ultimo ? antes.lastIndexOf(ultimo) : -1;
    const pergunta = i > 0 && antes[i - 1]?.role === "concierge" && antes[i - 1].text === t("concierge.mock.qualCidade");
    const primeiro = pergunta ? [...antes.slice(0, i - 1)].reverse().find((m) => m.role === "viajante") : undefined;
    return norm([primeiro?.text, ultimo?.text].filter(Boolean).join(" em "));
}

/** Horário que cada cartão sugeriu (almoço perto de 12:30…), por lugar. */
function horariosDasOpcoes(options?: ConciergeOption[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const o of options ?? []) if (o.time) out[o.placeId] = o.time;
    return out;
}

/** `whens`: o dia dito junto de cada lugar, quando a frase traz um dia para cada um. */
function plan(list: Place[], people: number, when?: When, whens: (When | undefined)[] = [], horarios: Record<string, string> = {}): ConciergePlan {
    // Se a frase tem um dia por pedido, o dia "geral" não vale para o primeiro.
    const geral = whens.some(Boolean) ? undefined : when;
    // Em ordem de tempo: o que é hoje vem antes do que é amanhã.
    const items = list
        .reduce<PlanItem[]>((acc, p, i) => {
            const it = item(p, acc[acc.length - 1], geral, whens[i]);
            // O horário da etapa (almoço 12:30, jantar 20:00) vale quando a pessoa não disse outro.
            return [...acc, horarios[p.id] && !(whens[i]?.time || geral?.time) ? { ...it, time: horarios[p.id] } : it];
        }, [])
        .map((it, i) => ({ it, i }))
        .sort((a, b) => ORDEM_DIA[a.it.dayKey] - ORDEM_DIA[b.it.dayKey] || a.i - b.i)
        .map(({ it }) => it);
    const first = list.find((p) => p.id === items[0].placeId) ?? list[0];
    // Na cidade grande: do lugar anterior até este, no mesmo dia ("cerca de 12 min a pé").
    const comTrajeto = items.map((it, i) => {
        const ant = items[i - 1];
        const lugar = list.find((p) => p.id === it.placeId);
        const antes = ant && list.find((p) => p.id === ant.placeId);
        if (!ant || !lugar || !antes || lugar.region !== "cidade" || ant.dayKey !== it.dayKey || ant.dateLabel !== it.dateLabel) return it;
        return { ...it, trajeto: trajetoDemo(antes.name, lugar.id) };
    });
    return { title: t("concierge.plano.titulo", { city: first.city }), people, items: comTrajeto };
}

/**
 * Panorama reservado: monta o plano (dia, hora, pessoas) só com os lugares escolhidos,
 * lendo o pedido que a pessoa fez antes das opções ("sábado", "somos 4").
 */
export function planoDasEscolhas(history: ConciergeMessage[], indice: number, lugares: Place[], language: string): ConciergePlan | null {
    if (!lugares.length) return null;
    const pedido = pedidoAntes(history, indice);
    return plan(lugares, peopleIn(pedido, lugares[0].category === "bemestar" ? 1 : 2), whenIn(pedido, language), [], horariosDasOpcoes(history[indice]?.options));
}

/** Nos testes (Node), sem espera; no app, tempo para a viagem do concierge aparecer. */
const ESPERA_MS = typeof process !== "undefined" && process.env?.NODE_TEST_CONTEXT ? 0 : 3600;

const lang = (req: ConciergeRequest) => (req.language === "en" ? "en" : req.language === "es" ? "es" : "pt");

export const mockConcierge: ConciergeClient = {
    name: "simulado",
    async send(req: ConciergeRequest): Promise<ConciergeReply> {
        // Um respiro, para a conversa parecer gente e a viagem do concierge aparecer.
        await new Promise((r) => setTimeout(r, ESPERA_MS));
        return { messages: reply(req) };
    },
};
