/**
 * Abre a rota no primeiro app que existir: Waze, Google Maps, outro app de mapa, o Maps no navegador.
 * Sempre pelas coordenadas confirmadas; sem elas, não abre (quem chama mostra o endereço e explica).
 */
import { Linking } from "react-native";
import { linksDeRota, type OpcaoRota } from "@/services/rota";
import { enderecoDeDemonstracao } from "@/services/enderecoDemo";
import { temPontoConfirmado } from "@/services/agenda";
import { catalogo } from "@/services/catalogo";
import type { Booking, Endereco } from "@/types/borai";

export async function abrirRota(lat: number, lng: number, nome: string): Promise<OpcaoRota["app"] | null> {
    for (const op of linksDeRota(lat, lng, nome)) {
        try {
            await Linking.openURL(op.url);
            return op.app;
        } catch {
            // esse app não está no celular: tenta o próximo
        }
    }
    return null;
}

/** O endereço da reserva: o que o motor mandou; nos lugares de demonstração, o endereço fictício deles. */
export function enderecoDaReserva(b: Booking): Endereco | null {
    if (b.endereco) return b.endereco;
    const place = catalogo.place(b.placeId);
    if (!place || place.origem === "motor" || !catalogo.demo) return null;
    return enderecoDeDemonstracao(place.id, place.city);
}

/** Abre a rota da reserva, se o ponto estiver confirmado. false = sem ponto (a tela explica). */
export async function rotaDaReserva(b: Booking): Promise<boolean> {
    const e = enderecoDaReserva(b);
    if (!temPontoConfirmado(e)) return false;
    return (await abrirRota(e.lat, e.lng, catalogo.place(b.placeId)?.name ?? "")) !== null;
}
