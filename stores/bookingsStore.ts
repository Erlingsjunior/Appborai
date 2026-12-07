import { create } from "zustand";
import { catalogo } from "@/services/catalogo";
import type { Booking, Txt } from "@/types/borai";
import type { ConciergePlan } from "@/services/concierge";

type NewBooking = { placeId: string; dayLabelKey: Booking["dayLabelKey"]; dateLabel?: string; time: string; people: number; detail?: Txt };

/** O que a pessoa escreveu depois da visita comprovada (aparece em Perfil > Meus comentários). */
export type MeuComentario = {
    nota: number;
    texto: string;
    /** epoch ms */
    em: number;
    /** 4–5: aparece na página do lugar. 1–3: só o dono vê. */
    publico: boolean;
    /** 1–2 com o conselho escrito: vai só para o dono */
    conselhoAoDono: boolean;
};

type BookingsState = {
    bookings: Booking[];
    rated: Record<string, number>;
    comentarios: Record<string, MeuComentario>;
    /**
     * Pede a reserva ao lugar: nasce "aguardando" e vira "confirmada" quando o lugar aceita.
     * Enquanto o app não fala com o motor (POST /viajante/pedidos), o lugar simulado responde em poucos segundos.
     */
    add: (b: NewBooking) => Booking;
    /** Cada item do plano vira um pedido ao lugar. Devolve os ids das reservas. */
    bookPlan: (plan: ConciergePlan) => string[];
    /** Só depois do QR Code lido (status "feita"). */
    rate: (bookingId: string, stars: number, extra?: { texto?: string; conselhoAoDono?: boolean }) => void;
};

const code = () => {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "BRA-";
    for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
};

const NO_DETAIL: Txt = { pt: "Reserva", en: "Booking", es: "Reserva" };

/** Tempo que o lugar simulado leva para aceitar (o primeiro mais rápido, os outros depois). */
const RESPOSTA_SIMULADA_MS = [2500, 4800, 7600, 10500, 13000];

let seq = 0;
let pedidos = 0;

export const useBookingsStore = create<BookingsState>((set, get) => {
    const confirmarDepois = (id: string) => {
        const ms = RESPOSTA_SIMULADA_MS[pedidos++ % RESPOSTA_SIMULADA_MS.length];
        setTimeout(() => {
            set((s) => ({ bookings: s.bookings.map((b) => (b.id === id && b.status === "aguardando" ? { ...b, status: "confirmada" } : b)) }));
        }, ms);
    };

    return {
        bookings: catalogo.initialBookings(),
        rated: Object.fromEntries(
            catalogo
                .initialBookings()
                .filter((b) => b.stars)
                .map((b) => [b.id, b.stars!]),
        ),
        comentarios: {},
        add: (b) => {
            const booking: Booking = { id: `bk-${Date.now()}-${seq++}`, code: code(), status: "aguardando", ...b, detail: b.detail ?? catalogo.place(b.placeId)?.bookingDetail ?? NO_DETAIL };
            set((s) => ({ bookings: [booking, ...s.bookings] }));
            confirmarDepois(booking.id);
            return booking;
        },
        bookPlan: (plan) => {
            const { bookings, add } = get();
            const ids: string[] = [];
            pedidos = 0;
            [...plan.items].reverse().forEach((it) => {
                const ja = bookings.find((b) => b.placeId === it.placeId && b.status !== "feita");
                ids.unshift(ja ? ja.id : add({ placeId: it.placeId, dayLabelKey: it.dayKey, dateLabel: it.dateLabel, time: it.time, people: plan.people }).id);
            });
            return ids;
        },
        rate: (bookingId, stars, extra) => {
            const b = get().bookings.find((x) => x.id === bookingId);
            if (!b || b.status !== "feita" || get().rated[bookingId]) return;
            const comentario: MeuComentario = { nota: stars, texto: extra?.texto?.trim() ?? "", em: Date.now(), publico: stars >= 4, conselhoAoDono: stars <= 2 && !!extra?.conselhoAoDono };
            set((s) => ({ rated: { ...s.rated, [bookingId]: stars }, comentarios: { ...s.comentarios, [bookingId]: comentario } }));
        },
    };
});
