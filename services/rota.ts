/**
 * 🧭 "Traçar rota": abre o Waze ou o Google Maps já navegando até as COORDENADAS do lugar.
 * Nunca pelo texto do endereço (pode cair no lugar errado). Arquivo puro: só monta os links, em ordem.
 * Quem abre é a tela (Linking), tentando um por um: Waze, Google Maps, outro app de mapa, o Maps no navegador.
 */
export type OpcaoRota = { app: "waze" | "googleMaps" | "mapa" | "navegador"; url: string };

const coord = (n: number) => n.toFixed(6);

export function linksDeRota(lat: number, lng: number, nome: string): OpcaoRota[] {
    const ll = `${coord(lat)},${coord(lng)}`;
    return [
        { app: "waze", url: `waze://?ll=${ll}&navigate=yes` },
        { app: "googleMaps", url: `google.navigation:q=${ll}&mode=d` },
        { app: "mapa", url: `geo:${ll}?q=${ll}(${encodeURIComponent(nome)})` },
        { app: "navegador", url: `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving` },
    ];
}
