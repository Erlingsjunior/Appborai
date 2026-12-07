/**
 * 🏙️ Cidades grandes: a lista de destinos, o nome do jeito que a pessoa escreve ("NYC", "Sampa", "Tokyo"),
 * o guia "Antes de ir" (só fora do Brasil) e o que o concierge já sabe de cada uma.
 * No motor, quem responde é o concierge de verdade. Aqui fica o que o app e a demonstração precisam, sem internet.
 * Arquivo puro (sem React Native) para os testes rodarem no Node.
 */
import type { Txt } from "@/types/borai";

/** O que vai no pedido ao motor (`destino`). */
export type Destino = { cidade: string; pais?: string; codigoPais?: string };

export type CidadeGrande = { nome: Txt; pais: string; codigoPais: string; apelidos: string[] };

const T = (pt: string, en: string, es: string): Txt => ({ pt, en, es });

/** Grandes destinos (C2), na ordem do desenho. */
export const CIDADES_GRANDES: CidadeGrande[] = [
    { nome: T("São Paulo", "São Paulo", "São Paulo"), pais: "Brasil", codigoPais: "BR", apelidos: ["sp", "sampa", "sao paulo capital", "sao paulo"] },
    { nome: T("Rio de Janeiro", "Rio de Janeiro", "Río de Janeiro"), pais: "Brasil", codigoPais: "BR", apelidos: ["rio", "rj"] },
    { nome: T("Nova York", "New York", "Nueva York"), pais: "Estados Unidos", codigoPais: "US", apelidos: ["nyc", "ny", "nova iorque", "manhattan"] },
    { nome: T("Tóquio", "Tokyo", "Tokio"), pais: "Japão", codigoPais: "JP", apelidos: [] },
    { nome: T("Xangai", "Shanghai", "Shanghái"), pais: "China", codigoPais: "CN", apelidos: [] },
    { nome: T("Paris", "Paris", "París"), pais: "França", codigoPais: "FR", apelidos: [] },
    { nome: T("Londres", "London", "Londres"), pais: "Reino Unido", codigoPais: "GB", apelidos: [] },
    { nome: T("Lisboa", "Lisbon", "Lisboa"), pais: "Portugal", codigoPais: "PT", apelidos: [] },
    { nome: T("Buenos Aires", "Buenos Aires", "Buenos Aires"), pais: "Argentina", codigoPais: "AR", apelidos: ["baires", "bsas"] },
    { nome: T("Cidade do México", "Mexico City", "Ciudad de México"), pais: "México", codigoPais: "MX", apelidos: ["cdmx", "mexico df"] },
    { nome: T("Dubai", "Dubai", "Dubái"), pais: "Emirados Árabes Unidos", codigoPais: "AE", apelidos: [] },
    { nome: T("Singapura", "Singapore", "Singapur"), pais: "Singapura", codigoPais: "SG", apelidos: [] },
];

export const normCidade = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

/** A cidade da lista que bate com o que a pessoa escreveu ("NYC" → Nova York), ou undefined. */
export function cidadeConhecida(texto: string): CidadeGrande | undefined {
    const n = normCidade(texto);
    if (!n) return undefined;
    return CIDADES_GRANDES.find((c) => [c.nome.pt, c.nome.en, c.nome.es, ...c.apelidos].some((x) => normCidade(x) === n));
}

/** O destino que vai ao motor. Cidade fora da lista vai como a pessoa escreveu. */
export function destinoDe(texto: string): Destino | null {
    const limpo = texto.trim();
    if (!limpo) return null;
    const c = cidadeConhecida(limpo);
    return c ? { cidade: c.nome.pt, pais: c.pais, codigoPais: c.codigoPais } : { cidade: limpo };
}

/** O nome da cidade no idioma do app ("Nova York" → "New York" em inglês). */
export function nomeDaCidade(d: Destino | string, lang: "pt" | "en" | "es"): string {
    const nome = typeof d === "string" ? d : d.cidade;
    return cidadeConhecida(nome)?.nome[lang] ?? nome;
}

/** Mesma cidade, escrita de qualquer jeito ("Sampa" = "São Paulo"). */
export function mesmaCidade(a: string, b: string): boolean {
    const ca = cidadeConhecida(a);
    const cb = cidadeConhecida(b);
    if (ca || cb) return ca === cb;
    return normCidade(a) === normCidade(b);
}

/** Sugestões enquanto a pessoa digita (C2): primeiro as que começam com o texto. */
export function sugerirCidades(q: string, lang: "pt" | "en" | "es", extras: string[] = []): string[] {
    const n = normCidade(q);
    const todas = [...new Set([...CIDADES_GRANDES.map((c) => c.nome[lang]), ...extras])];
    if (!n) return todas;
    const nomesDe = (nome: string) => {
        const c = cidadeConhecida(nome);
        return c ? [c.nome.pt, c.nome.en, c.nome.es, ...c.apelidos] : [nome];
    };
    const comeca = todas.filter((x) => nomesDe(x).some((y) => normCidade(y).startsWith(n)));
    const contem = todas.filter((x) => !comeca.includes(x) && nomesDe(x).some((y) => normCidade(y).includes(n)));
    return [...comeca, ...contem];
}

/** O cartão "Antes de ir" (mesmo formato do `guia` do motor). Só para cidade fora do Brasil. */
export type Guia = { cidade: string; pais: string; moeda: string; fuso: string; idioma: string; gorjeta: string; tomada: string; documentos: string; verificadoEm?: string };

type GuiaBase = { moeda: string; fuso: string; idioma: Txt; gorjeta: Txt; tomada: string };

/** Dados gerais da demonstração. O guia de verdade vem do motor, conferido (verificadoEm). */
const GUIAS: Record<string, GuiaBase> = {
    US: { moeda: "USD (dólar)", fuso: "UTC−5", idioma: T("inglês", "English", "inglés"), gorjeta: T("18% a 20% em restaurantes", "18% to 20% at restaurants", "18% a 20% en restaurantes"), tomada: "A/B · 120 V" },
    JP: { moeda: "JPY (iene)", fuso: "UTC+9", idioma: T("japonês", "Japanese", "japonés"), gorjeta: T("não se dá gorjeta", "no tipping", "no se deja propina"), tomada: "A/B · 100 V" },
    CN: { moeda: "CNY (yuan)", fuso: "UTC+8", idioma: T("mandarim", "Mandarin", "mandarín"), gorjeta: T("não se dá gorjeta", "no tipping", "no se deja propina"), tomada: "A/C/I · 220 V" },
    FR: { moeda: "EUR (euro)", fuso: "UTC+1", idioma: T("francês", "French", "francés"), gorjeta: T("serviço já incluído; arredondar é gentileza", "service included; rounding up is a courtesy", "servicio incluido; redondear es cortesía"), tomada: "C/E · 230 V" },
    GB: { moeda: "GBP (libra)", fuso: "UTC+0", idioma: T("inglês", "English", "inglés"), gorjeta: T("10% a 12,5% quando não vem na conta", "10% to 12.5% when not on the bill", "10% a 12,5% si no viene en la cuenta"), tomada: "G · 230 V" },
    PT: { moeda: "EUR (euro)", fuso: "UTC+0", idioma: T("português", "Portuguese", "portugués"), gorjeta: T("opcional, até 10%", "optional, up to 10%", "opcional, hasta 10%"), tomada: "C/F · 230 V" },
    AR: { moeda: "ARS (peso)", fuso: "UTC−3", idioma: T("espanhol", "Spanish", "español"), gorjeta: T("cerca de 10% em restaurantes", "about 10% at restaurants", "cerca de 10% en restaurantes"), tomada: "C/I · 220 V" },
    MX: { moeda: "MXN (peso)", fuso: "UTC−6", idioma: T("espanhol", "Spanish", "español"), gorjeta: T("10% a 15% em restaurantes", "10% to 15% at restaurants", "10% a 15% en restaurantes"), tomada: "A/B · 127 V" },
};

/** Documentos mudam: o app nunca afirma visto. Manda conferir com quem decide. */
const DOCUMENTOS = T("Passaporte válido. Confira no consulado se precisa de visto antes de comprar a passagem.", "Valid passport. Check with the consulate whether you need a visa before buying your ticket.", "Pasaporte vigente. Consulta en el consulado si necesitas visa antes de comprar el pasaje.");

export function guiaDemo(d: Destino, lang: "pt" | "en" | "es"): Guia | undefined {
    const c = cidadeConhecida(d.cidade);
    const base = c ? GUIAS[c.codigoPais] : undefined;
    if (!c || !base) return undefined;
    return { cidade: c.nome[lang], pais: c.pais, moeda: base.moeda, fuso: base.fuso, idioma: base.idioma[lang], gorjeta: base.gorjeta[lang], tomada: base.tomada, documentos: DOCUMENTOS[lang] };
}

/** "O concierge já sabe sobre…" (C6): uma dica a trabalho e uma para a noite livre. */
export const DICAS: Record<string, { trabalho: Txt; noite: Txt }> = {
    "Rio de Janeiro": {
        trabalho: T("O Centro e a Barra concentram os escritórios; entre os dois, conte com trânsito no fim da tarde.", "Downtown and Barra hold most offices; between them, expect late-afternoon traffic.", "El Centro y Barra concentran las oficinas; entre ambos, cuenta con tráfico al final de la tarde."),
        noite: T("Um samba na Lapa ou o pôr do sol no Arpoador.", "Samba in Lapa or sunset at Arpoador.", "Una samba en Lapa o el atardecer en Arpoador."),
    },
    "Nova York": {
        trabalho: T("Midtown concentra escritórios; hotéis perto da Grand Central poupam tempo de metrô.", "Midtown holds most offices; hotels near Grand Central save subway time.", "Midtown concentra oficinas; hoteles cerca de Grand Central ahorran tiempo de metro."),
        noite: T("Um musical na Broadway ou um jazz no Village, a 15 minutos de táxi.", "A Broadway show or jazz in the Village, 15 minutes by taxi.", "Un musical en Broadway o jazz en el Village, a 15 minutos en taxi."),
    },
    "Tóquio": {
        trabalho: T("Marunouchi, ao lado da estação de Tóquio, reúne sedes de empresas; o trem é pontual ao minuto.", "Marunouchi, next to Tokyo Station, gathers company headquarters; trains run on the minute.", "Marunouchi, junto a la estación de Tokio, reúne sedes de empresas; el tren es puntual al minuto."),
        noite: T("Um jantar num izakaya em Shinjuku ou a vista de Shibuya à noite.", "Dinner at an izakaya in Shinjuku or the Shibuya view at night.", "Una cena en un izakaya en Shinjuku o la vista de Shibuya de noche."),
    },
    "Xangai": {
        trabalho: T("Lujiazui, em Pudong, é o bairro financeiro; o metrô liga tudo e evita o trânsito.", "Lujiazui, in Pudong, is the financial district; the metro connects everything and avoids traffic.", "Lujiazui, en Pudong, es el distrito financiero; el metro conecta todo y evita el tráfico."),
        noite: T("Uma caminhada pelo Bund com Pudong aceso do outro lado do rio.", "A walk along the Bund with Pudong lit up across the river.", "Un paseo por el Bund con Pudong iluminado al otro lado del río."),
    },
    Paris: {
        trabalho: T("La Défense concentra escritórios; o RER A leva do centro até lá em poucos minutos.", "La Défense holds most offices; the RER A gets you there from the centre in minutes.", "La Défense concentra oficinas; el RER A lleva desde el centro en pocos minutos."),
        noite: T("Um jantar num bistrô do Marais ou o Sena ao anoitecer.", "Dinner at a bistro in the Marais or the Seine at dusk.", "Una cena en un bistró del Marais o el Sena al anochecer."),
    },
    Londres: {
        trabalho: T("A City e Canary Wharf reúnem os escritórios; o metrô é o jeito mais rápido entre eles.", "The City and Canary Wharf hold the offices; the Tube is the fastest way between them.", "La City y Canary Wharf reúnen las oficinas; el metro es lo más rápido entre ellas."),
        noite: T("Uma peça no West End ou um pub antigo perto de Covent Garden.", "A West End show or an old pub near Covent Garden.", "Una obra en el West End o un pub antiguo cerca de Covent Garden."),
    },
    Lisboa: {
        trabalho: T("O Parque das Nações e as Avenidas Novas concentram empresas; o metrô liga os dois.", "Parque das Nações and Avenidas Novas hold most companies; the metro links both.", "Parque das Nações y Avenidas Novas concentran empresas; el metro une los dos."),
        noite: T("Um fado em Alfama ou o pôr do sol num miradouro.", "Fado in Alfama or sunset at a viewpoint.", "Un fado en Alfama o el atardecer en un mirador."),
    },
    "Buenos Aires": {
        trabalho: T("Puerto Madero e o Microcentro reúnem escritórios, a poucos minutos um do outro.", "Puerto Madero and Microcentro hold the offices, minutes from each other.", "Puerto Madero y el Microcentro reúnen oficinas, a pocos minutos entre sí."),
        noite: T("Um jantar de parrilla em Palermo ou um show de tango em San Telmo.", "A parrilla dinner in Palermo or a tango show in San Telmo.", "Una cena de parrilla en Palermo o un show de tango en San Telmo."),
    },
    "Cidade do México": {
        trabalho: T("Reforma e Polanco concentram escritórios; reserve tempo para o trânsito no fim do dia.", "Reforma and Polanco hold most offices; allow time for evening traffic.", "Reforma y Polanco concentran oficinas; reserva tiempo para el tráfico de la tarde."),
        noite: T("Um jantar em Roma Norte ou mariachis na Praça Garibaldi.", "Dinner in Roma Norte or mariachis at Plaza Garibaldi.", "Una cena en la Roma Norte o mariachis en la Plaza Garibaldi."),
    },
};

export function dicasDaCidade(cidade: string): { trabalho: Txt; noite: Txt } | undefined {
    const c = cidadeConhecida(cidade);
    return c ? DICAS[c.nome.pt] : undefined;
}
