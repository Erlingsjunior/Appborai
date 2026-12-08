import { create } from "zustand";
import { catalogo } from "@/services/catalogo";
import type { Booking, Txt } from "@/types/borai";
import type { ConciergePlan } from "@/services/concierge";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { corpoDoPedido, juntarPedidos, type ComentarioMotor, type PedidoMotor } from "@/services/motor/formato";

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
    /** Manda de novo um pedido que não chegou ao motor. */
    reenviar: (bookingId: string) => void;
    /** Lê no motor o estado dos pedidos (aguardando, aceito com QR, outro horário, recusado) e os comentários. */
    sincronizar: () => Promise<void>;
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
    /** Parceiro de verdade: o pedido vai ao motor, e quem aceita é o dono, no app Boraí Parceiro. */
    const enviar = async (id: string) => {
        const b = get().bookings.find((x) => x.id === id);
        const place = b && catalogo.place(b.placeId);
        if (!b || !place) return;
        const muda = (m: Partial<Booking>) => set((s) => ({ bookings: s.bookings.map((x) => (x.id === id ? { ...x, ...m } : x)) }));
        try {
            const { pedido } = await chamarMotor<{ pedido: PedidoMotor }>("/viajante/pedidos", { metodo: "POST", corpo: corpoDoPedido(b, place, new Date()), login: true });
            muda({ pedidoId: pedido.id, naoEnviado: false });
        } catch {
            muda({ naoEnviado: true });
        }
    };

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
            // lugar de exemplo do motor: não aceita pedido (o motor responderia 409); já fica recusado, sem enviar
            if (catalogo.place(b.placeId)?.reservavel === false) {
                const exemplo: Booking = { id: `bk-${Date.now()}-${seq++}`, code: "", ...b, status: "recusada", motivo: "exemplo", detail: b.detail ?? NO_DETAIL };
                set((s) => ({ bookings: [exemplo, ...s.bookings] }));
                return exemplo;
            }
            const doMotor = motorLigado && catalogo.place(b.placeId)?.origem === "motor";
            // parceiro de verdade: o código curto vem do motor quando o dono aceita
            const booking: Booking = { id: `bk-${Date.now()}-${seq++}`, code: doMotor ? "" : code(), status: "aguardando", ...b, detail: b.detail ?? catalogo.place(b.placeId)?.bookingDetail ?? NO_DETAIL };
            set((s) => ({ bookings: [booking, ...s.bookings] }));
            if (doMotor) enviar(booking.id);
            else confirmarDepois(booking.id);
            return booking;
        },
        bookPlan: (plan) => {
            const { bookings, add } = get();
            const ids: string[] = [];
            pedidos = 0;
            [...plan.items].reverse().forEach((it) => {
                const ja = bookings.find((b) => b.placeId === it.placeId && b.status !== "feita" && b.status !== "faltou" && b.status !== "recusada");
                ids.unshift(ja ? ja.id : add({ placeId: it.placeId, dayLabelKey: it.dayKey, dateLabel: it.dateLabel, time: it.time, people: plan.people }).id);
            });
            return ids;
        },
        rate: (bookingId, stars, extra) => {
            const b = get().bookings.find((x) => x.id === bookingId);
            if (!b || b.status !== "feita" || get().rated[bookingId]) return;
            const comentario: MeuComentario = { nota: stars, texto: extra?.texto?.trim() ?? "", em: Date.now(), publico: stars >= 4, conselhoAoDono: stars <= 2 && !!extra?.conselhoAoDono };
            set((s) => ({ rated: { ...s.rated, [bookingId]: stars }, comentarios: { ...s.comentarios, [bookingId]: comentario } }));
            if (b.pedidoId) {
                chamarMotor("/viajante/avaliacoes", { metodo: "POST", corpo: { pedidoId: b.pedidoId, nota: stars, texto: comentario.texto }, login: true }).catch(() => {});
            }
        },
        reenviar: (bookingId) => {
            set((s) => ({ bookings: s.bookings.map((x) => (x.id === bookingId ? { ...x, naoEnviado: false } : x)) }));
            enviar(bookingId);
        },
        sincronizar: async () => {
            if (!motorLigado) return;
            try {
                const { pedidos } = await chamarMotor<{ pedidos: PedidoMotor[] }>("/viajante/pedidos", { login: true });
                if (Array.isArray(pedidos)) set((s) => ({ bookings: juntarPedidos(s.bookings, pedidos, new Date()) }));
            } catch {
                return; // sem login ou sem motor: fica como está
            }
            try {
                const { comentarios } = await chamarMotor<{ comentarios: ComentarioMotor[] }>("/viajante/comentarios", { login: true });
                if (!Array.isArray(comentarios)) return;
                set((s) => {
                    const rated = { ...s.rated };
                    const meus = { ...s.comentarios };
                    for (const c of comentarios) {
                        const b = s.bookings.find((x) => x.pedidoId === c.pedidoId);
                        if (!b) continue;
                        rated[b.id] = c.nota;
                        meus[b.id] = meus[b.id] ?? { nota: c.nota, texto: c.texto, em: Date.parse(c.em) || Date.now(), publico: c.publico, conselhoAoDono: c.conselhoAoDono };
                    }
                    return { rated, comentarios: meus };
                });
            } catch {
                // os comentários ficam como estão
            }
        },
    };
});
