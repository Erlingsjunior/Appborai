/**
 * 📷 Fotos do viajante: as dos lugares que ele visitou com o QR lido (visita comprovada).
 * O Perfil mostra primeiro as marcadas com estrela, depois as mais recentes.
 */
import type { Booking } from "@/types/borai";
import { catalogo } from "@/services/catalogo";

export type MinhaFoto = { chave: string; lugarId: string; lugarNome: string; cidade: string };

/** Todas as fotos das visitas feitas, da visita mais recente para a mais antiga, sem repetir. */
export function fotosDoViajante(bookings: Booking[]): MinhaFoto[] {
    const out: MinhaFoto[] = [];
    const vistas = new Set<string>();
    for (const b of bookings.filter((x) => x.status === "feita")) {
        const p = catalogo.place(b.placeId);
        if (!p) continue;
        for (const chave of [p.photoKey, ...(p.gallery ?? [])]) {
            if (!chave || vistas.has(chave) || !catalogo.photo(chave)) continue;
            vistas.add(chave);
            out.push({ chave, lugarId: p.id, lugarNome: p.name, cidade: p.city });
        }
    }
    return out;
}

/** As do Perfil: favoritas primeiro (na ordem em que foram marcadas), depois as mais recentes. */
export function fotosDoPerfil(todas: MinhaFoto[], favoritas: string[], max = 6): MinhaFoto[] {
    const fav = favoritas.map((k) => todas.find((f) => f.chave === k)).filter((f): f is MinhaFoto => !!f);
    return [...fav, ...todas.filter((f) => !favoritas.includes(f.chave))].slice(0, max);
}
