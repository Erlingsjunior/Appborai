/**
 * 🧪 Concierge simulado — responde aqui mesmo, sem internet e sem custo.
 * Lê palavras do pedido (em pt, en ou es) e monta respostas com os
 * lugares de exemplo de data/sample.ts. Serve para desenhar e testar as
 * telas enquanto a ponte com o motor do BotAí não está ligada.
 */
import { t } from "@/services/i18nService";
import type { ConciergeClient, ConciergeMessage, ConciergeReply, ConciergeRequest } from "./types";

let seq = 0;
const nextId = () => `m-${Date.now()}-${seq++}`;

const has = (text: string, words: string[]) => {
    const s = text.toLowerCase();
    return words.some((w) => s.includes(w));
};

const DINNER = ["jantar", "jantas", "comer", "restaurante", "dinner", "eat", "restaurant", "cena", "cenar", "comida"];
const SURF = ["surf"];
const BAR = ["bar", "beber", "drink", "música", "musica", "music", "trago", "copa"];
const BOAT = ["barco", "passeio", "boat", "tour", "paseo", "lancha", "saveiro"];
const YOGA = ["ioga", "yoga", "relax", "massagem", "massage", "masaje"];
const FIRST_TIME = ["primeira", "first", "primera", "nunca", "never"];
const BOOK = ["reservar", "book", "reserva", "confirm"];

const say = (text: string, extra: Partial<ConciergeMessage> = {}): ConciergeMessage => ({
    id: nextId(),
    role: "concierge",
    text,
    at: Date.now(),
    ...extra,
});

function reply(req: ConciergeRequest): ConciergeMessage[] {
    const text = req.text;
    const lastConcierge = [...req.history].reverse().find((m) => m.role === "concierge");
    const askedFirstTime = lastConcierge?.text === t("concierge.mock.perguntaSurf");

    if (text === t("concierge.plano.reservarOsDois")) {
        return [say(t("concierge.mock.planoConfirmado"))];
    }

    if (has(text, BOOK) && !has(text, DINNER)) {
        return [say(t("concierge.mock.reservando"))];
    }

    if (askedFirstTime || has(text, FIRST_TIME)) {
        return [
            say(t("concierge.mock.planoIntro")),
            say(t("concierge.mock.planoPergunta"), {
                plan: {
                    title: t("concierge.plano.titulo", { city: "Itacaré" }),
                    people: 2,
                    items: [
                        {
                            placeId: "ponta-do-sol",
                            label: t("concierge.plano.jantar"),
                            time: "20:00",
                            dayLabel: t("comum.hoje"),
                        },
                        {
                            placeId: "onda-mansa",
                            label: t("concierge.plano.aulaSurf"),
                            time: "07:00",
                            dayLabel: t("comum.amanha"),
                        },
                    ],
                },
            }),
        ];
    }

    if (has(text, DINNER) && has(text, SURF)) {
        return [
            say(t("concierge.mock.perguntaSurf"), {
                quickReplies: [t("concierge.mock.respostaPrimeira"), t("concierge.mock.respostaJaSurfo")],
            }),
        ];
    }

    if (has(text, SURF)) {
        return [
            say(t("concierge.mock.surf"), {
                quickReplies: [t("concierge.mock.reservarAula"), t("concierge.mock.verOutraEscola")],
            }),
        ];
    }

    if (has(text, DINNER)) {
        return [
            say(t("concierge.mock.jantar"), {
                quickReplies: [t("concierge.mock.reservarPontaDoSol"), t("concierge.mock.quero_outra")],
            }),
        ];
    }

    // barco antes de bar: "barco" contém "bar".
    if (has(text, BOAT)) {
        return [say(t("concierge.mock.barco"), { quickReplies: [t("concierge.mock.reservarSaveiro")] })];
    }

    if (has(text, BAR)) {
        return [say(t("concierge.mock.bar"), { quickReplies: [t("concierge.mock.reservarMareAlta")] })];
    }

    if (has(text, YOGA)) {
        return [say(t("concierge.mock.ioga"), { quickReplies: [t("concierge.mock.reservarIoga")] })];
    }

    return [
        say(t("concierge.mock.padrao"), {
            quickReplies: [t("inicio.sugestoes.jantar"), t("inicio.sugestoes.surf"), t("inicio.sugestoes.bar")],
        }),
    ];
}

export const mockConcierge: ConciergeClient = {
    name: "simulado",
    async send(req: ConciergeRequest): Promise<ConciergeReply> {
        // Um respiro curto, para a conversa parecer gente e o "digitando" aparecer.
        await new Promise((r) => setTimeout(r, 700));
        return { messages: reply(req) };
    },
};
