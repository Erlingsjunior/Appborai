/**
 * 📚 Catálogo — de onde vêm lugares, viajantes e reservas.
 *
 *  MODO_DEMO ligado    → dados inventados da pasta demo/ (sempre os mesmos).
 *  MODO_DEMO desligado → dados de verdade. Enquanto o servidor não existe, as
 *                        listas vêm vazias e as telas mostram "Seja o primeiro".
 *
 * As telas só falam com este arquivo; nenhuma tela importa demo/ direto.
 */
import type { ImageSourcePropType } from "react-native";
import { MODO_DEMO } from "@/config/demo";
import type { Booking, DemoConversation, Place, Traveller, Txt } from "@/types/borai";
import { CONVERSAS_PRONTAS, FOTOS, gerarDemo } from "@/demo";

const demo = MODO_DEMO ? gerarDemo() : null;

/** Dados de verdade: chegam do servidor (Firestore / motor do BotAí) quando existir. */
const real = {
    places: [] as Place[],
    travellers: [] as Traveller[],
    bookings: [] as Booking[],
};

export type AuthLike = { uid: string; name: string; handle: string } | null;

export const catalogo = {
    demo: MODO_DEMO,

    places(): Place[] {
        return demo ? demo.places : real.places;
    },

    place(id: string): Place | undefined {
        return this.places().find((p) => p.id === id);
    },

    travellers(): Traveller[] {
        return demo ? demo.travellers : real.travellers;
    },

    traveller(id: string): Traveller | undefined {
        return this.travellers().find((t) => t.id === id);
    },

    /** Quem está usando o app. Na demonstração, a primeira viajante inventada. */
    me(user: AuthLike): Traveller {
        if (demo) return demo.travellers[0];
        return {
            id: user?.uid ?? "eu",
            name: user?.name ?? "",
            handle: user?.handle ?? "",
            homeCity: "",
            bio: { pt: "", en: "", es: "" },
            interests: [],
            visits: 0,
            photos: 0,
            advice: 0,
            followers: 0,
            cities: [],
            avatar: ["#7FB8C9", "#0A6E8C"],
        };
    },

    initialBookings(): Booking[] {
        return demo ? demo.bookings : real.bookings;
    },

    conversations(): DemoConversation[] {
        return demo ? CONVERSAS_PRONTAS : [];
    },

    photo(key?: string): ImageSourcePropType | undefined {
        if (!key) return undefined;
        return demo ? FOTOS[key] : undefined;
    },

    /** Fotos da galeria do lugar (capa primeiro), só as que existem no banco. */
    gallery(place: Place): ImageSourcePropType[] {
        if (!demo) return [];
        const keys = [...new Set([place.photoKey, ...(place.gallery ?? [])].filter(Boolean) as string[])];
        return keys.map((k) => FOTOS[k]).filter(Boolean);
    },

    /** Resposta que o dono escolheu publicar junto com um conselho ("Ouvimos e mudamos"). */
    ownerReply(place: Place): Txt | undefined {
        if (!demo) return undefined;
        if (!place.reviews.some((r) => r.kind === "conselho" && r.ownerReplied)) return undefined;
        const i = place.id.length % demo.ownerReplies.length;
        return demo.ownerReplies[i];
    },
};
