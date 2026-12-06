import { create } from "zustand";
import { SAMPLE_BOOKINGS, type Booking } from "@/data/sample";
import type { ConciergePlan } from "@/services/concierge";

type BookingsState = {
    bookings: Booking[];
    rated: Record<string, number>;
    /** "Reservar os dois": vira reservas confirmadas (no simulado, na hora). */
    bookPlan: (plan: ConciergePlan) => void;
    rate: (bookingId: string, stars: number) => void;
};

const code = () => {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "BRA-";
    for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
};

export const useBookingsStore = create<BookingsState>((set) => ({
    bookings: SAMPLE_BOOKINGS,
    rated: {},
    bookPlan: (plan) =>
        set((s) => {
            const fresh: Booking[] = plan.items
                .filter((it) => !s.bookings.some((b) => b.placeId === it.placeId && b.status !== "feita"))
                .map((it, i) => ({
                    id: `bk-${Date.now()}-${i}`,
                    placeId: it.placeId,
                    when: "",
                    dayLabelKey: i === 0 ? "hoje" : "amanha",
                    time: it.time,
                    people: plan.people,
                    detailKey: it.placeId === "onda-mansa" ? "iniciantes" : "varanda",
                    code: code(),
                    status: "confirmada",
                }));
            return { bookings: [...fresh, ...s.bookings] };
        }),
    rate: (bookingId, stars) => set((s) => ({ rated: { ...s.rated, [bookingId]: stars } })),
}));
