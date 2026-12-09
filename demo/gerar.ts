/**
 * 🎭 Gerador da demonstração.
 *
 * Usa o faker em português do Brasil com SEMENTE FIXA: quem abrir o app vê
 * exatamente os mesmos ~50 lugares e ~100 viajantes, sempre. Tudo é inventado.
 * Esta pasta (demo/) só é usada quando o modo demonstração está ligado
 * (config/demo.ts); com ele desligado, nada daqui aparece.
 */
import { faker } from "@faker-js/faker/locale/pt_BR";
import { capitalDemo } from "./capital";
import type { Booking, Category, Place, Region, Review, Traveller } from "@/types/borai";

type RegiaoDemo = Exclude<Region, "cidade">;
import { FOTOS_POR_TIPO } from "./fotos";
import {
    AVATAR_CORES,
    BIOS,
    CELEBRACOES,
    CELEBRACOES_POR_CATEGORIA,
    CIDADES,
    CONSELHOS,
    MEIO_TERMO,
    NOMES,
    NOMES_COMPLEMENTO,
    NOMES_NOITE,
    RESPOSTAS_DONO,
    SUBTIPOS,
    SUBTIPOS_NOITE,
    type SubtypeDef,
} from "./textos";

export const SEMENTE = 20261206;
const N_VIAJANTES = 100;

const slug = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

/** De onde os viajantes inventados vêm (cidades grandes de verdade; as pessoas é que são inventadas). */
const CIDADES_DE_ORIGEM = [
    "São Paulo",
    "Campinas",
    "Santos",
    "Ribeirão Preto",
    "Sorocaba",
    "São José dos Campos",
    "Rio de Janeiro",
    "Belo Horizonte",
    "Curitiba",
    "Porto Alegre",
    "Brasília",
    "Salvador",
    "Recife",
    "Florianópolis",
    "Lisboa",
    "Buenos Aires",
    "Montevidéu",
    "Santiago",
];

const round5 = (n: number) => Math.round(n / 5) * 5;

function gerarViajantes(): Traveller[] {
    const usados = new Set<string>();
    return Array.from({ length: N_VIAJANTES }, (_, i) => {
        const sex = faker.helpers.arrayElement(["female", "male"] as const);
        const first = faker.person.firstName(sex);
        const last = faker.person.lastName();
        let handle = `@${slug(first)}.${slug(last)}`.replace(/-/g, "");
        while (usados.has(handle)) handle += faker.number.int({ min: 1, max: 9 });
        usados.add(handle);
        const regiao = faker.helpers.arrayElement(["litoral", "serra", "interior"] as Region[]);
        return {
            id: `v${i}`,
            name: `${first} ${last}`,
            handle,
            homeCity: faker.helpers.arrayElement(CIDADES_DE_ORIGEM),
            bio: faker.helpers.arrayElement(BIOS),
            interests: faker.helpers.arrayElements(["comer", "beber", "experiencias", "passeios", "bemestar", "cultura", "hospedagem"] as const, { min: 2, max: 4 }),
            visits: faker.number.int({ min: 3, max: 64 }),
            photos: faker.number.int({ min: 6, max: 180 }),
            advice: faker.number.int({ min: 0, max: 9 }),
            followers: faker.number.int({ min: 12, max: 940 }),
            cities: faker.helpers.arrayElements([...CIDADES[regiao as RegiaoDemo], ...faker.helpers.arrayElements(Object.values(CIDADES).flat(), 2)], { min: 3, max: 5 }),
            avatar: faker.helpers.arrayElement(AVATAR_CORES),
        };
    });
}

function gerarAvaliacoes(placeId: string, category: Category, viajantes: Traveller[]): Review[] {
    const n = faker.number.int({ min: 4, max: 9 });
    // Cada lugar tira os textos de montes embaralhados: o mesmo comentário nunca aparece duas vezes no mesmo lugar.
    const montes = {
        celebracao: faker.helpers.shuffle([...CELEBRACOES_POR_CATEGORIA[category], ...CELEBRACOES]),
        meio: faker.helpers.shuffle([...MEIO_TERMO]),
        conselho: faker.helpers.shuffle([...CONSELHOS]),
    };
    const autores = faker.helpers.arrayElements(viajantes.slice(1), n);
    return autores.map((a, i) => {
        let stars = faker.helpers.weightedArrayElement([
            { weight: 52, value: 5 },
            { weight: 30, value: 4 },
            { weight: 9, value: 3 },
            { weight: 6, value: 2 },
            { weight: 3, value: 1 },
        ]);
        let kind: Review["kind"] = stars >= 4 ? "celebracao" : stars === 3 ? "meio" : "conselho";
        // Monte acabou (raro): a visita conta como celebração, que tem texto de sobra.
        if (!montes[kind].length) {
            kind = "celebracao";
            stars = 4;
        }
        const text = montes[kind].pop()!;
        return {
            id: `${placeId}-r${i}`,
            authorId: a.id,
            stars,
            kind,
            text,
            monthsAgo: faker.number.int({ min: 0, max: 10 }),
            ownerReplied: kind === "conselho" ? faker.datatype.boolean({ probability: 0.85 }) : undefined,
        };
    });
}

/**
 * Fotos de um tipo de lugar. Com menos de 3 próprias, completa com as de tipos da
 * mesma categoria (um bar de vinhos pega emprestado do bar de drinques).
 */
function fotosDoTipo(sub: (typeof SUBTIPOS)[number]): string[] {
    // Balada e bar com DJ ainda não têm fotos próprias: usam as de bar de drinques (noite, balcão, luz baixa).
    const own = FOTOS_POR_TIPO[sub.key] ?? (sub.key === "balada" || sub.key === "barDj" ? (FOTOS_POR_TIPO.barDrinques ?? []) : []);
    if (own.length >= 3) return own;
    const irmas = SUBTIPOS.filter((s) => s.category === sub.category && s.key !== sub.key).flatMap((s) => FOTOS_POR_TIPO[s.key] ?? []);
    return [...own, ...irmas];
}

/** Capa + galeria: começa em fotos[turno] e segue a roda, até 5 fotos. */
function galeria(fotos: string[], turno: number): { photoKey?: string; gallery: string[] } {
    if (!fotos.length) return { gallery: [] };
    const n = Math.min(5, fotos.length);
    const gallery = Array.from({ length: n }, (_, i) => fotos[(turno + i) % fotos.length]);
    return { photoKey: gallery[0], gallery };
}

function gerarLugares(viajantes: Traveller[], subtipos = SUBTIPOS, nomesBase = NOMES): Place[] {
    const nomes = faker.helpers.shuffle([...nomesBase]);
    const places: Place[] = [];
    for (const sub of subtipos) {
        for (let k = 0; k < sub.count; k++) {
            const region = faker.helpers.arrayElement(sub.regions);
            const city = faker.helpers.arrayElement(CIDADES[region as RegiaoDemo]);
            places.push(criarLugar(sub, k, region, city, `${sub.prefixes[k % sub.prefixes.length]} ${nomes.pop()}`, viajantes));
        }
    }
    return places;
}

/** Um lugar. A ordem dos sorteios aqui é a mesma de sempre: mudar a ordem muda todos os lugares. */
function criarLugar(sub: SubtypeDef, k: number, region: Region, city: string, name: string, viajantes: Traveller[]): Place {
    const id = slug(name);
    const reviews = gerarAvaliacoes(id, sub.category, viajantes);
    const mean = reviews.reduce((s, r) => s + r.stars, 0) / reviews.length;
    const priceFrom = round5(faker.number.int({ min: sub.priceFrom[0], max: sub.priceFrom[1] }));
    return {
        id,
        name,
        category: sub.category,
        subtype: sub.key,
        city,
        region,
        // A média mostrada considera também visitas antigas sem texto: fica perto da média dos comentários.
        rating: Math.min(5, Math.round((mean * 0.4 + faker.number.float({ min: 4.45, max: 4.95 }) * 0.6) * 10) / 10),
        visits: faker.number.int({ min: 38, max: 480 }),
        distanceKm: faker.number.float({ min: 0.3, max: 9, fractionDigits: 1 }),
        price: priceFrom < 60 ? 1 : priceFrom < 150 ? 2 : priceFrom < 400 ? 3 : 4,
        priceFrom,
        opens: sub.hours[0],
        closes: sub.hours[1],
        description: faker.helpers.arrayElement(sub.description),
        now: faker.helpers.arrayElement(sub.now),
        menu: sub.menu.map((m) => ({
            name: m.name,
            price: round5(faker.number.int({ min: m.price[0], max: m.price[1] })) - 0.1,
        })),
        tags: sub.tags,
        // A capa gira entre as fotos do tipo (vizinhos na lista não repetem capa); a galeria traz até 5.
        ...galeria(fotosDoTipo(sub), k),
        colors: sub.colors,
        reviews,
        slots: sub.slots,
        bookingDetail: sub.detail,
    };
}

/** Cidades do litoral sul (onde o motor procura quando pedem "litoral sul"). */
const LITORAL_SUL = ["Iguape", "Cananéia"];
/** Categorias que toda região precisa ter pelo menos 3 (para o concierge sempre oferecer 3 opções). */
const BASICAS: Category[] = ["hospedagem", "comer", "beber", "passeios"];
const MINIMO = 3;

/**
 * Completa o catálogo: pelo menos 3 lugares de cada categoria básica em cada região,
 * e 3 hospedagens no litoral sul. Roda depois de tudo, com semente própria: nada do que
 * já existia muda de nome nem de id.
 */
function gerarComplemento(existentes: Place[], viajantes: Traveller[]): Place[] {
    const nomes = faker.helpers.shuffle([...NOMES_COMPLEMENTO]);
    const novos: Place[] = [];
    const todos = () => [...existentes, ...novos];
    const pedidos: { category: Category; region: Region; cidades?: string[] }[] = [];
    for (const category of BASICAS)
        for (const region of ["litoral", "serra", "interior"] as Region[]) {
            const faltam = MINIMO - todos().filter((p) => p.category === category && p.region === region).length;
            for (let i = 0; i < faltam; i++) pedidos.push({ category, region });
        }
    const sulHosp = todos().filter((p) => p.category === "hospedagem" && LITORAL_SUL.includes(p.city)).length;
    for (let i = sulHosp; i < MINIMO; i++)
        pedidos.push({
            category: "hospedagem",
            region: "litoral",
            cidades: LITORAL_SUL,
        });
    pedidos.forEach((ped, i) => {
        const opcoes = SUBTIPOS.filter((s) => s.category === ped.category && s.regions.includes(ped.region));
        const sub = opcoes.length ? opcoes[i % opcoes.length] : SUBTIPOS.find((s) => s.category === ped.category)!;
        const city = faker.helpers.arrayElement(ped.cidades ?? CIDADES[ped.region as RegiaoDemo]);
        const k = sub.count + i;
        novos.push(criarLugar(sub, k, ped.region, city, `${sub.prefixes[k % sub.prefixes.length]} ${nomes.pop()}`, viajantes));
    });
    return novos;
}

const codigo = () => `BRA-${faker.string.alphanumeric({ length: 4, casing: "upper", exclude: ["0", "O", "1", "I"] })}`;

function gerarReservas(places: Place[]): Booking[] {
    const pick = (sub: string) => places.find((p) => p.subtype === sub)!;
    const futuras: [Place, Booking["dayLabelKey"], string | undefined][] = [
        [pick("caicara"), "hoje", undefined],
        [pick("surf"), "amanha", undefined],
        [pick("pousada"), "data", "20/12"],
    ];
    const feitas = [pick("barco"), pick("cervejaria"), pick("spa"), pick("ceramica")];
    const detalhe = (p: Place) => p.bookingDetail!;
    return [
        ...futuras.map(([p, day, date], i) => ({
            id: `demo-bk-${i}`,
            placeId: p.id,
            dayLabelKey: day,
            dateLabel: date,
            time: p.slots[p.slots.length > 1 ? 1 : 0],
            people: 2,
            detail: detalhe(p),
            code: codigo(),
            status: "confirmada" as const,
            // a pousada ainda não confirmou o ponto no mapa: a Agenda mostra o endereço e explica, sem rota
            endereco: p.subtype === "pousada" ? { rua: "Estrada do Pinheirinho", numero: "800", bairro: "Sertão", cidade: p.city, confirmadoNoMapa: false, lat: null, lng: null } : undefined,
        })),
        ...feitas.map((p, i) => ({
            id: `demo-bk-f${i}`,
            placeId: p.id,
            dayLabelKey: "data" as const,
            dateLabel: `${String(2 + i * 3).padStart(2, "0")}/11`,
            time: p.slots[0],
            people: 2,
            detail: detalhe(p),
            code: codigo(),
            status: "feita" as const,
            stars: i < 2 ? 5 - i : undefined,
        })),
        ...agendaDaSemana(places, pick("surf")),
    ];
}

/**
 * Duas reservas a mais, perto de hoje, para a Agenda ter de tudo: uma já feita (QR lido) há dois dias
 * e um almoço amanhã logo depois do surfe, na mesma cidade (horário apertado).
 */
function agendaDaSemana(places: Place[], surf: Place): Booking[] {
    const hoje = new Date();
    const em = (dias: number, h: number, m: number) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias, h, m);
    const iso = (d: Date) => d.toISOString();
    const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const dm = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    const lista: Booking[] = [];
    const cafe = places.find((p) => p.subtype === "cafe" || p.subtype === "padaria") ?? places.find((p) => p.category === "comer")!;
    const feita = em(-2, 9, 30);
    lista.push({ id: "demo-bk-s0", placeId: cafe.id, dayLabelKey: "data", dateLabel: dm(feita), time: hhmm(feita), inicioEm: iso(feita), people: 2, detail: cafe.bookingDetail!, code: "BR-7Q4K", status: "feita" });
    // na mesma cidade do surfe (senão o "apertado" não faria sentido)
    const mesma = places.filter((p) => p.city === surf.city && p.id !== surf.id && p.category !== "hospedagem" && p.subtype !== surf.subtype);
    const almoco = mesma.find((p) => p.category === "comer") ?? mesma.find((p) => p.category === "beber") ?? mesma[0] ?? surf;
    const [h, m] = (surf.slots[surf.slots.length > 1 ? 1 : 0] ?? "10:00").split(":").map(Number);
    const inicio = em(1, h + 2, m + 15);
    lista.push({
        id: "demo-bk-s1",
        placeId: almoco.id,
        dayLabelKey: "amanha",
        time: hhmm(inicio),
        inicioEm: iso(inicio),
        duracaoMediaMin: 90,
        people: 2,
        detail: almoco.bookingDetail!,
        code: "BR-3M8P",
        status: "confirmada",
    });
    return lista;
}

export type DemoData = {
    travellers: Traveller[];
    places: Place[];
    bookings: Booking[];
    ownerReplies: typeof RESPOSTAS_DONO;
};

let cache: DemoData | null = null;

/** Gera uma vez por abertura do app; a semente garante o mesmo resultado sempre. */
export function gerarDemo(): DemoData {
    if (cache) return cache;
    faker.seed(SEMENTE);
    const travellers = gerarViajantes();
    const places = gerarLugares(travellers);
    const bookings = gerarReservas(places);
    // Vida noturna: depois de tudo e com semente própria, para não mudar nada do que já existia.
    faker.seed(SEMENTE + 1);
    places.push(...gerarLugares(travellers, SUBTIPOS_NOITE, NOMES_NOITE));
    faker.seed(SEMENTE + 2);
    places.push(...gerarComplemento(places, travellers));
    // São Paulo capital (foco Negócios): lista fixa, sem o faker.
    places.push(...capitalDemo(travellers));
    cache = { travellers, places, bookings, ownerReplies: RESPOSTAS_DONO };
    return cache;
}
