/**
 * 📍 Endereço dos lugares de DEMONSTRAÇÃO: rua fictícia e um ponto perto do centro da cidade deles
 * (o mesmo centro que o motor usa no Perto de mim), sempre igual para o mesmo lugar.
 * Serve só para testar a agenda e a rota com os lugares de exemplo. Arquivo puro.
 */
import type { Endereco } from "@/types/borai";

/** Centro [lat, lng] das cidades da demonstração (do motor: concierge-cidades.js, centroDaCidade). */
export const CENTRO_DA_CIDADE: Record<string, [number, number]> = {
    Ubatuba: [-23.4336, -45.0838],
    Ilhabela: [-23.7781, -45.3581],
    "São Sebastião": [-23.7958, -45.4142],
    Caraguatatuba: [-23.6203, -45.4131],
    Bertioga: [-23.8544, -46.1386],
    "Cananéia": [-25.0144, -47.9341],
    Iguape: [-24.7081, -47.5553],
    "Campos do Jordão": [-22.7386, -45.5911],
    "Santo Antônio do Pinhal": [-22.8247, -45.663],
    "São Bento do Sapucaí": [-22.6886, -45.7306],
    Cunha: [-23.0747, -44.9597],
    "São Francisco Xavier": [-22.8986, -45.9483],
    "Serra Negra": [-22.6122, -46.7003],
    Brotas: [-22.2842, -48.1267],
    Socorro: [-22.5914, -46.5289],
    Holambra: [-22.6331, -47.0556],
    "Águas de Lindóia": [-22.4733, -46.6314],
    "São Luiz do Paraitinga": [-23.2222, -45.3103],
    "Analândia": [-22.1289, -47.6619],
    "Embu das Artes": [-23.6489, -46.8522],
    "São Paulo": [-23.5505, -46.6333],
};

const RUAS = ["Rua das Gaivotas", "Rua do Ipê Amarelo", "Avenida Beira-Rio", "Rua dos Jacarandás", "Travessa da Figueira", "Rua das Hortênsias", "Rua do Mirante", "Alameda das Bromélias", "Rua da Cachoeira", "Rua dos Pescadores"];
const BAIRROS = ["Centro", "Vila Nova", "Jardim das Flores", "Alto da Serra", "Praia Grande"];

/** Número estável a partir do id (sempre o mesmo para o mesmo lugar). */
function hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

/** Endereço fictício coerente com a cidade; null se a cidade não está na tabela (aí não há rota). */
export function enderecoDeDemonstracao(id: string, cidade: string): Endereco | null {
    const centro = CENTRO_DA_CIDADE[cidade.split(",")[0].trim()];
    if (!centro) return null;
    const h = hash(id);
    // até ~1,2 km do centro, numa direção que depende do id
    const ang = ((h % 360) * Math.PI) / 180;
    const km = 0.2 + ((h >>> 9) % 100) / 100;
    const lat = centro[0] + (km / 111) * Math.cos(ang);
    const lng = centro[1] + (km / (111 * Math.cos((centro[0] * Math.PI) / 180))) * Math.sin(ang);
    return {
        rua: RUAS[h % RUAS.length],
        numero: String(20 + ((h >>> 5) % 900)),
        bairro: BAIRROS[(h >>> 3) % BAIRROS.length],
        cidade,
        lat: Math.round(lat * 1e6) / 1e6,
        lng: Math.round(lng * 1e6) / 1e6,
        confirmadoNoMapa: true,
    };
}
