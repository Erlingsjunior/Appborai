/**
 * 🧪 Dados de exemplo (sem servidor ainda).
 * Os nomes dos lugares são inventados. Textos que mudam com o idioma
 * ficam em i18n/*.json, na chave `lugares.<id>`.
 * Quando o servidor existir, estas listas saem daqui e passam a vir
 * do Firestore / do motor do BotAí, com os mesmos tipos.
 */

export type Category = "comer" | "beber" | "aulas" | "passeios" | "bemestar" | "hospedagem";

export type Place = {
    id: string;
    name: string;
    category: Category;
    rating: number; // média das visitas comprovadas
    visits: number; // visitas comprovadas pelo QR Code
    distanceKm: number;
    price: 1 | 2 | 3 | 4;
    opens: string;
    closes: string;
    bookable: boolean; // tem Agenda, vagas, preço, endereço, 3 fotos e regra de cancelamento
    photo: [string, string, string]; // cores do "desenho" da foto (gradiente)
    tagKeys: string[]; // chaves em i18n `etiquetas.*`
};

export const PLACES: Place[] = [
    {
        id: "ponta-do-sol",
        name: "Casa Ponta do Sol",
        category: "comer",
        rating: 4.9,
        visits: 312,
        distanceKm: 0.6,
        price: 3,
        opens: "18:00",
        closes: "23:30",
        bookable: true,
        photo: ["#F3C77A", "#E9A23B", "#0A6E8C"],
        tagKeys: ["vistaMar", "romantico", "frutosDoMar", "semGluten"],
    },
    {
        id: "onda-mansa",
        name: "Escola Onda Mansa",
        category: "aulas",
        rating: 4.8,
        visits: 198,
        distanceKm: 1.2,
        price: 2,
        opens: "06:30",
        closes: "17:00",
        bookable: true,
        photo: ["#BFE3EC", "#4FA3BC", "#08566E"],
        tagKeys: ["iniciantes", "pranchaInclusa", "fotosDaAula"],
    },
    {
        id: "mare-alta",
        name: "Bar Maré Alta",
        category: "beber",
        rating: 4.6,
        visits: 241,
        distanceKm: 0.9,
        price: 2,
        opens: "17:00",
        closes: "01:00",
        bookable: true,
        photo: ["#F6D7B0", "#C97B4A", "#3B2F4A"],
        tagKeys: ["musicaAoVivo", "drinquesAutorais", "peNaAreia"],
    },
    {
        id: "saveiro-boa-vista",
        name: "Saveiro Boa Vista",
        category: "passeios",
        rating: 4.9,
        visits: 156,
        distanceKm: 2.4,
        price: 3,
        opens: "08:00",
        closes: "16:00",
        bookable: true,
        photo: ["#D7EEF3", "#7FB8C9", "#0A6E8C"],
        tagKeys: ["praiasDesertas", "almocoIncluso", "familia"],
    },
    {
        id: "ioga-areia-fina",
        name: "Ioga Areia Fina",
        category: "bemestar",
        rating: 5.0,
        visits: 88,
        distanceKm: 1.6,
        price: 1,
        opens: "06:00",
        closes: "09:00",
        bookable: true,
        photo: ["#FDF3E3", "#F3C77A", "#7FB8C9"],
        tagKeys: ["nascerDoSol", "todosOsNiveis", "tapeteIncluso"],
    },
    {
        id: "vento-leste",
        name: "Pousada Vento Leste",
        category: "hospedagem",
        rating: 4.8,
        visits: 134,
        distanceKm: 3.1,
        price: 3,
        opens: "00:00",
        closes: "23:59",
        bookable: true,
        photo: ["#E6F2F6", "#9CCB9A", "#2E6B4F"],
        tagKeys: ["aceitaPet", "cafeDaManha", "silencio"],
    },
];

export const placeById = (id: string) => PLACES.find((p) => p.id === id);

export type Booking = {
    id: string;
    placeId: string;
    when: string; // ISO local, só para exemplo
    dayLabelKey: "hoje" | "amanha" | "data";
    dateLabel?: string; // "08 DEZ"
    time: string;
    people: number;
    detailKey: string; // i18n `reservas.detalhe.*`
    code: string; // código curto que aparece embaixo do QR
    status: "confirmada" | "aguardando" | "feita";
};

export const SAMPLE_BOOKINGS: Booking[] = [
    {
        id: "bk-1",
        placeId: "ponta-do-sol",
        when: "2026-12-06T20:00",
        dayLabelKey: "hoje",
        time: "20:00",
        people: 2,
        detailKey: "varanda",
        code: "BRA-4K7Q",
        status: "confirmada",
    },
    {
        id: "bk-2",
        placeId: "onda-mansa",
        when: "2026-12-08T07:00",
        dayLabelKey: "data",
        dateLabel: "08/12",
        time: "07:00",
        people: 2,
        detailKey: "iniciantes",
        code: "BRA-9M2P",
        status: "confirmada",
    },
    {
        id: "bk-3",
        placeId: "mare-alta",
        when: "2026-12-05T21:00",
        dayLabelKey: "data",
        dateLabel: "05/12",
        time: "21:00",
        people: 2,
        detailKey: "balcao",
        code: "BRA-2T8R",
        status: "feita",
    },
    {
        id: "bk-4",
        placeId: "saveiro-boa-vista",
        when: "2026-12-04T08:30",
        dayLabelKey: "data",
        dateLabel: "04/12",
        time: "08:30",
        people: 2,
        detailKey: "saida",
        code: "BRA-7H3D",
        status: "feita",
    },
];

export const TRAVELLER = {
    name: "Ana Ribeiro",
    handle: "@ana.viaja",
    city: "Itacaré, Bahia",
    visits: 27,
    photos: 84,
    advice: 6,
    followers: 212,
    cities: ["Itacaré", "Paraty", "Lisboa", "Jericoacoara"],
};

export const PROFILE_PHOTOS: { city: string; colors: [string, string, string] }[] = [
    { city: "Itacaré", colors: ["#F3C77A", "#E9A23B", "#0A6E8C"] },
    { city: "Paraty", colors: ["#D7EEF3", "#7FB8C9", "#2E6B4F"] },
    { city: "Lisboa", colors: ["#FDF3E3", "#E9A23B", "#C0533A"] },
    { city: "Jericoacoara", colors: ["#FBE3C0", "#F3C77A", "#4FA3BC"] },
    { city: "Itacaré", colors: ["#BFE3EC", "#4FA3BC", "#08566E"] },
    { city: "Paraty", colors: ["#F6D7B0", "#C97B4A", "#3B2F4A"] },
];
