import { create } from "zustand";
import { catalogo } from "@/services/catalogo";
import type { Booking, Txt } from "@/types/borai";
import type { ConciergePlan } from "@/services/concierge";

type NewBooking = { placeId: string; dayLabelKey: Booking["dayLabelKey"]; dateLabel?: string; time: string; people: number; detail?: Txt };

type BookingsState = {
    bookings: Booking[];
    rated: Record<string, number>;
    /** Reserva feita pela tela do lugar. No simulado, confirma na hora. */
    add: (b: NewBooking) => Booking;
    /** "Reservar os dois": cada item do plano vira uma reserva confirmada. */
    bookPlan: (plan: ConciergePlan) => void;
    rate: (bookingId: string, stars: number) => void;
};

const code = () => {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "BRA-";
    for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
};

const NO_DETAIL: Txt = { pt: "Reserva", en: "Booking", es: "Reserva" };

let seq = 0;

export const useBookingsStore = create<BookingsState>((set, get) => ({
    bookings: catalogo.initialBookings(),
    rated: Object.fromEntries(
        catalogo
            .initialBookings()
            .filter((b) => b.stars)
            .map((b) => [b.id, b.stars!]),
    ),
    add: (b) => {
        const booking: Booking = { id: `bk-${Date.now()}-${seq++}`, code: code(), status: "confirmada", ...b, detail: b.detail ?? catalogo.place(b.placeId)?.bookingDetail ?? NO_DETAIL };
        set((s) => ({ bookings: [booking, ...s.bookings] }));
        return booking;
    },
    bookPlan: (plan) => {
        const { bookings, add } = get();
        plan.items
            .filter((it) => !bookings.some((b) => b.placeId === it.placeId && b.status !== "feita"))
            .reverse()
            .forEach((it) => add({ placeId: it.placeId, dayLabelKey: it.dayKey, dateLabel: it.dateLabel, time: it.time, people: plan.people }));
    },
    rate: (bookingId, stars) => set((s) => ({ rated: { ...s.rated, [bookingId]: stars } })),
}));
