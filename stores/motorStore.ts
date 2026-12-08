/**
 * 🌐 Parceiros de verdade, vindos da vitrine do motor (`GET /lugares` e `GET /lugares/:id`).
 * Eles aparecem junto com os lugares da demonstração (os de verdade primeiro).
 * Sem motor ou sem internet, a lista fica vazia e o app segue só com a demonstração.
 */
import { create } from "zustand";
import type { Place } from "@/types/borai";
import { catalogo } from "@/services/catalogo";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { lugarDoMotor, type LugarMotor, type PaginaMotor } from "@/services/motor/formato";

type MotorState = {
    lugares: Place[];
    paginas: Record<string, PaginaMotor>;
    carregarLugares: () => Promise<void>;
    carregarLugar: (id: string) => Promise<void>;
};

/** Lugar de exemplo do motor ("demo-<id>") que a demonstração do aparelho já mostra, com fotos: não repete. */
const jaNaDemonstracao = (l: LugarMotor) => !!l.demo && catalogo.demo && l.id.startsWith("demo-") && catalogo.place(l.id.slice(5)) !== undefined;

export const useMotorStore = create<MotorState>((set, get) => ({
    lugares: [],
    paginas: {},
    carregarLugares: async () => {
        if (!motorLigado) return;
        try {
            const { lugares } = await chamarMotor<{ lugares: LugarMotor[] }>("/lugares");
            if (!Array.isArray(lugares)) return;
            const paginas = get().paginas;
            set({ lugares: lugares.filter((l) => l?.id && l?.nome && !jaNaDemonstracao(l)).map((l) => lugarDoMotor(l, paginas[l.id])) });
        } catch {
            // sem motor agora: fica com o que já tinha
        }
    },
    carregarLugar: async (id) => {
        if (!motorLigado) return;
        try {
            const p = await chamarMotor<PaginaMotor>(`/lugares/${encodeURIComponent(id)}`);
            if (!p?.id) return;
            const lugar = lugarDoMotor(p, p);
            set((s) => ({
                paginas: { ...s.paginas, [id]: p },
                lugares: s.lugares.some((l) => l.id === id) ? s.lugares.map((l) => (l.id === id ? lugar : l)) : [lugar, ...s.lugares],
            }));
        } catch {
            // segue com o resumo da vitrine
        }
    },
}));

// O catálogo (arquivo puro, usado também nos testes) recebe a vitrine a cada mudança.
useMotorStore.subscribe((s) => catalogo.usarDoMotor(s.lugares, s.paginas));
