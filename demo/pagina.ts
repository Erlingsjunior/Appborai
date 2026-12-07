/**
 * 🏡 Página de cada parceiro inventado da demonstração: quem recebe, o que oferece,
 * o que inclui, idiomas, bairro aproximado, tempo de resposta.
 *
 * Tudo sai do id do lugar por uma conta fixa (sem o faker), para não mexer na
 * sequência do gerador: os mesmos lugares de sempre, agora com a própria história.
 * Nomes e textos são inventados. Sem foto de pessoa: a página mostra só a inicial.
 */
import type { Category, Place, Region, Txt } from "@/types/borai";

/** Número fixo a partir de um texto (o mesmo texto dá sempre o mesmo número). */
export function hashDe(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

const escolher = <T>(lista: readonly T[], h: number, salto = 0): T => lista[(h + salto * 7919) % lista.length];

const ANFITRIOES = [
    "Lúcia",
    "Tânia",
    "Marcos",
    "Rosa",
    "Beto",
    "Helena",
    "Caio",
    "Iara",
    "Jorge",
    "Neusa",
    "Otávio",
    "Sueli",
    "Teresa",
    "Vítor",
    "Zeca",
    "Marta",
    "Dalva",
    "Renato",
    "Celina",
    "Hugo",
    "Bia",
    "Fausto",
    "Graça",
    "Nando",
] as const;

const BAIRROS: Record<Region, string[]> = {
    litoral: ["Centro", "Beira-Mar", "Porto Velho", "Canto da Praia", "Prainha", "Vila dos Pescadores"],
    serra: ["Centro", "Alto da Serra", "Mirante", "Vale Verde", "Estrada do Pico", "Bairro da Capela"],
    interior: ["Centro histórico", "Beira-Rio", "Vila Velha", "Estação", "Largo da Matriz", "Bairro das Flores"],
    cidade: ["Itaim Bibi", "Pinheiros", "Vila Olímpia", "Jardins", "Brooklin", "Faria Lima"],
};

type Tpl = (v: { nome: string; lugar: string; cidade: string }) => Txt;

/** Duas histórias por tipo de lugar, nos 3 idiomas. */
const HISTORIAS: Record<Category, Tpl[]> = {
    hospedagem: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}. Abri ${lugar} na casa onde cresci, em ${cidade}. Faço o café da manhã com o que a vizinhança planta e conto, sem pressa, os cantos que só quem mora aqui conhece.`,
            en: `I'm ${nome}. I opened ${lugar} in the house where I grew up, in ${cidade}. I make breakfast with what the neighbours grow and happily share the spots only locals know.`,
            es: `Soy ${nome}. Abrí ${lugar} en la casa donde crecí, en ${cidade}. Preparo el desayuno con lo que siembran los vecinos y cuento sin prisa los rincones que solo conoce quien vive aquí.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. ${lugar} tem poucos quartos de propósito: quero lembrar o nome de cada hóspede. Em ${cidade}, o melhor horário é o fim da tarde, e eu indico onde ver.`,
            en: `${nome} here. ${lugar} has few rooms on purpose: I want to remember every guest's name. In ${cidade} the best time is late afternoon, and I'll tell you where to watch it.`,
            es: `Aquí ${nome}. ${lugar} tiene pocas habitaciones a propósito: quiero recordar el nombre de cada huésped. En ${cidade} la mejor hora es el final de la tarde, y te digo dónde verla.`,
        }),
    ],
    comer: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, da cozinha de ${lugar}. A receita da casa veio da minha avó, e o peixe ou a horta chegam de produtores de ${cidade}. Se tiver restrição, me diga antes que eu adapto.`,
            en: `I'm ${nome}, from the kitchen at ${lugar}. Our house recipe came from my grandmother, and the produce comes from growers in ${cidade}. Tell me any dietary need ahead and I'll adapt.`,
            es: `Soy ${nome}, de la cocina de ${lugar}. La receta de la casa vino de mi abuela y los productos llegan de productores de ${cidade}. Si tienes alguna restricción, avísame y lo adapto.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. ${lugar} é pequeno e sem pressa: a mesa é sua pela noite toda. Em ${cidade} a gente cozinha devagar, e eu gosto de explicar cada prato.`,
            en: `${nome} here. ${lugar} is small and unhurried: the table is yours all evening. In ${cidade} we cook slowly, and I love explaining every dish.`,
            es: `Aquí ${nome}. ${lugar} es pequeño y sin prisa: la mesa es tuya toda la noche. En ${cidade} cocinamos despacio y me gusta explicar cada plato.`,
        }),
    ],
    beber: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, atrás do balcão de ${lugar}. Monto a carta com o que se produz perto de ${cidade} e sempre tenho uma opção sem álcool tão caprichada quanto as outras.`,
            en: `I'm ${nome}, behind the bar at ${lugar}. I build the menu from what's made near ${cidade}, and there's always an alcohol-free option as careful as the rest.`,
            es: `Soy ${nome}, detrás de la barra de ${lugar}. Armo la carta con lo que se produce cerca de ${cidade} y siempre hay una opción sin alcohol tan cuidada como las demás.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. ${lugar} nasceu para ser o ponto de encontro de ${cidade}: música baixa, conversa alta e petisco feito na hora.`,
            en: `${nome} here. ${lugar} was born to be ${cidade}'s meeting point: soft music, good conversation and snacks made to order.`,
            es: `Aquí ${nome}. ${lugar} nació para ser el punto de encuentro de ${cidade}: música suave, buena charla y picoteo hecho al momento.`,
        }),
    ],
    experiencias: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, e conduzo as atividades de ${lugar}. Turmas pequenas, equipamento revisado e paciência com quem está começando. ${cidade} é o melhor lugar para a primeira vez.`,
            en: `I'm ${nome}, and I lead the activities at ${lugar}. Small groups, checked gear and patience with beginners. ${cidade} is the best place for a first time.`,
            es: `Soy ${nome} y guío las actividades de ${lugar}. Grupos pequeños, equipo revisado y paciencia con quien empieza. ${cidade} es el mejor lugar para la primera vez.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Em ${lugar} eu ensino do jeito que aprendi em ${cidade}: com calma, rindo dos tombos e com uma foto boa no final.`,
            en: `${nome} here. At ${lugar} I teach the way I learned in ${cidade}: calmly, laughing at the falls, with a good photo at the end.`,
            es: `Aquí ${nome}. En ${lugar} enseño como aprendí en ${cidade}: con calma, riéndonos de las caídas y con una buena foto al final.`,
        }),
    ],
    passeios: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, guia de ${lugar}. Conheço as trilhas e as águas de ${cidade} desde criança e escolho o roteiro do dia pelo tempo, para você ver o melhor com segurança.`,
            en: `I'm ${nome}, guide at ${lugar}. I've known the trails and waters of ${cidade} since childhood and pick the day's route by the weather, so you see the best safely.`,
            es: `Soy ${nome}, guía de ${lugar}. Conozco los senderos y las aguas de ${cidade} desde niño y elijo la ruta del día según el clima, para que veas lo mejor con seguridad.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Os passeios de ${lugar} saem cedo e voltam sem correria. Levo água, conto as histórias de ${cidade} e paro onde a vista pede.`,
            en: `${nome} here. ${lugar}'s tours leave early and come back unhurried. I bring water, tell ${cidade}'s stories and stop wherever the view asks.`,
            es: `Aquí ${nome}. Los paseos de ${lugar} salen temprano y vuelven sin prisa. Llevo agua, cuento las historias de ${cidade} y paro donde la vista lo pide.`,
        }),
    ],
    bemestar: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, de ${lugar}. Cada sessão começa com uma conversa curta sobre como você chegou. O silêncio de ${cidade} faz metade do trabalho; eu faço a outra metade.`,
            en: `I'm ${nome}, from ${lugar}. Every session starts with a short chat about how you arrived. ${cidade}'s quiet does half the work; I do the other half.`,
            es: `Soy ${nome}, de ${lugar}. Cada sesión empieza con una charla corta sobre cómo llegaste. El silencio de ${cidade} hace la mitad del trabajo; yo hago la otra mitad.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Criei ${lugar} em ${cidade} para quem precisa desacelerar de verdade: horário marcado, sem fila e com chá da casa depois.`,
            en: `${nome} here. I created ${lugar} in ${cidade} for people who truly need to slow down: set times, no queues and house tea afterwards.`,
            es: `Aquí ${nome}. Creé ${lugar} en ${cidade} para quien necesita bajar el ritmo de verdad: hora marcada, sin filas y con té de la casa después.`,
        }),
    ],
    trabalho: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}. Montei ${lugar} para quem vem a ${cidade} a trabalho e precisa de silêncio, internet boa e um café de verdade entre uma reunião e outra.`,
            en: `I'm ${nome}. I set up ${lugar} for people who come to ${cidade} for work and need quiet, good internet and real coffee between meetings.`,
            es: `Soy ${nome}. Armé ${lugar} para quien viene a ${cidade} por trabajo y necesita silencio, buena internet y un café de verdad entre reuniones.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Em ${lugar} a sala fica pronta antes de você chegar: tela ligada, água na mesa e a recepção avisada. É o jeito de ${cidade} trabalhar sem correria.`,
            en: `${nome} here. At ${lugar} the room is ready before you arrive: screen on, water on the table and reception informed. It's how ${cidade} works without rushing.`,
            es: `Aquí ${nome}. En ${lugar} la sala está lista antes de que llegues: pantalla encendida, agua en la mesa y la recepción avisada. Así se trabaja en ${cidade} sin correr.`,
        }),
    ],
    transporte: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}. Com ${lugar}, quem chega a ${cidade} encontra o motorista com a placa no desembarque e vai direto para o compromisso, sem fila de táxi.`,
            en: `I'm ${nome}. With ${lugar}, people arriving in ${cidade} find the driver with a name sign at arrivals and go straight to their meeting, no taxi queue.`,
            es: `Soy ${nome}. Con ${lugar}, quien llega a ${cidade} encuentra al chofer con el cartel en llegadas y va directo a su compromiso, sin fila de taxi.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Em ${lugar} cada trecho é combinado antes: horário, bagagem e o caminho mais rápido de ${cidade} naquela hora.`,
            en: `${nome} here. At ${lugar} every trip is agreed in advance: time, luggage and the fastest way through ${cidade} at that hour.`,
            es: `Aquí ${nome}. En ${lugar} cada trayecto se acuerda antes: horario, equipaje y el camino más rápido de ${cidade} a esa hora.`,
        }),
    ],
    cultura: [
        ({ nome, lugar, cidade }) => ({
            pt: `Sou ${nome}, e cuido de ${lugar}. Gosto de mostrar ${cidade} pelo que ela guarda: objetos, ofícios e as histórias de quem fez tudo isso.`,
            en: `I'm ${nome}, and I look after ${lugar}. I like to show ${cidade} through what it keeps: objects, crafts and the stories of who made them.`,
            es: `Soy ${nome} y cuido de ${lugar}. Me gusta mostrar ${cidade} por lo que guarda: objetos, oficios y las historias de quienes los hicieron.`,
        }),
        ({ nome, lugar, cidade }) => ({
            pt: `Aqui é ${nome}. Em ${lugar} cada visita tem tempo para perguntas. Quem sai daqui olha ${cidade} de outro jeito.`,
            en: `${nome} here. At ${lugar} every visit has time for questions. People leave seeing ${cidade} differently.`,
            es: `Aquí ${nome}. En ${lugar} cada visita tiene tiempo para preguntas. Quien sale de aquí mira ${cidade} de otra manera.`,
        }),
    ],
};

const INCLUI: Record<Category, Txt[]> = {
    hospedagem: [
        { pt: "Café da manhã", en: "Breakfast", es: "Desayuno" },
        { pt: "Wi-Fi", en: "Wi-Fi", es: "Wi-Fi" },
        { pt: "Estacionamento", en: "Parking", es: "Estacionamiento" },
        { pt: "Roupa de cama e banho", en: "Bed and bath linen", es: "Ropa de cama y baño" },
        { pt: "Entrada a partir das 14h", en: "Check-in from 2 pm", es: "Entrada desde las 14 h" },
    ],
    comer: [
        { pt: "Opção vegetariana", en: "Vegetarian option", es: "Opción vegetariana" },
        { pt: "Sobremesa da casa", en: "House dessert", es: "Postre de la casa" },
        { pt: "Mesa reservada", en: "Reserved table", es: "Mesa reservada" },
        { pt: "Água filtrada à vontade", en: "Free filtered water", es: "Agua filtrada libre" },
    ],
    beber: [
        { pt: "Opção sem álcool", en: "Alcohol-free option", es: "Opción sin alcohol" },
        { pt: "Petisco da casa", en: "House snack", es: "Picoteo de la casa" },
        { pt: "Mesa reservada", en: "Reserved table", es: "Mesa reservada" },
    ],
    experiencias: [
        { pt: "Equipamento", en: "Equipment", es: "Equipo" },
        { pt: "Seguro da atividade", en: "Activity insurance", es: "Seguro de la actividad" },
        { pt: "Fotos do dia", en: "Photos of the day", es: "Fotos del día" },
        { pt: "Água e fruta", en: "Water and fruit", es: "Agua y fruta" },
    ],
    passeios: [
        { pt: "Guia local", en: "Local guide", es: "Guía local" },
        { pt: "Colete salva-vidas", en: "Life jacket", es: "Chaleco salvavidas" },
        { pt: "Água e lanche", en: "Water and snack", es: "Agua y merienda" },
        { pt: "Seguro do passeio", en: "Tour insurance", es: "Seguro del paseo" },
    ],
    bemestar: [
        { pt: "Chá da casa", en: "House tea", es: "Té de la casa" },
        { pt: "Toalha e roupão", en: "Towel and robe", es: "Toalla y bata" },
        { pt: "Óleos naturais", en: "Natural oils", es: "Aceites naturales" },
    ],
    trabalho: [
        { pt: "Wi-Fi rápido", en: "Fast Wi-Fi", es: "Wi-Fi rápido" },
        { pt: "Café e água", en: "Coffee and water", es: "Café y agua" },
        { pt: "Tela para apresentação", en: "Presentation screen", es: "Pantalla para presentación" },
        { pt: "Recepção para convidados", en: "Guest reception", es: "Recepción para invitados" },
    ],
    transporte: [
        { pt: "Espera com placa no desembarque", en: "Name sign at arrivals", es: "Espera con cartel en llegadas" },
        { pt: "Água e carregador", en: "Water and charger", es: "Agua y cargador" },
        { pt: "Pedágio incluído", en: "Tolls included", es: "Peajes incluidos" },
    ],
    cultura: [
        { pt: "Visita guiada", en: "Guided visit", es: "Visita guiada" },
        { pt: "Material em 3 idiomas", en: "Material in 3 languages", es: "Material en 3 idiomas" },
        { pt: "Café no fim", en: "Coffee at the end", es: "Café al final" },
    ],
};

const ACESSIBILIDADE: (Txt | null)[] = [
    { pt: "Entrada sem degraus e banheiro adaptado.", en: "Step-free entrance and adapted bathroom.", es: "Entrada sin escalones y baño adaptado." },
    { pt: "Térreo acessível; o restante tem escadas.", en: "Accessible ground floor; the rest has stairs.", es: "Planta baja accesible; el resto tiene escaleras." },
    { pt: "Cão-guia é bem-vindo e há cardápio em letra grande.", en: "Guide dogs welcome; large-print menu available.", es: "Perro guía bienvenido y carta en letra grande." },
    null,
];

export type PaginaDemo = {
    anfitriao: { nome: string; desde: string; texto: Txt };
    inclui: Txt[];
    idiomas: ("pt" | "en" | "es")[];
    localAproximado: { bairro: string; cidade: string; regiao: Region };
    verificado: boolean;
    tempoRespostaMin: number;
    acessibilidade: Txt | null;
};

export function paginaDemo(place: Place): PaginaDemo {
    const h = hashDe(place.id);
    const nome = escolher(ANFITRIOES, h);
    const historia = escolher(HISTORIAS[place.category], h, 1);
    const inclui = INCLUI[place.category];
    const quantos = Math.min(inclui.length, 3);
    const inicio = h % inclui.length;
    const idiomas: PaginaDemo["idiomas"] = ["pt"];
    if (h % 3 !== 0) idiomas.push("en");
    if (h % 4 === 1 || h % 4 === 2) idiomas.push("es");
    return {
        anfitriao: { nome, desde: String(2019 + (h % 7)), texto: historia({ nome, lugar: place.name, cidade: place.city }) },
        inclui: Array.from({ length: quantos }, (_, i) => inclui[(inicio + i) % inclui.length]),
        idiomas,
        localAproximado: { bairro: escolher(BAIRROS[place.region], h, 2), cidade: place.city, regiao: place.region },
        // Na demonstração, a maior parte dos lugares aparece como verificada; os de verdade só quando a equipe marcar.
        verificado: h % 5 !== 0,
        tempoRespostaMin: 3 + (h % 38),
        acessibilidade: escolher(ACESSIBILIDADE, h, 3),
    };
}
