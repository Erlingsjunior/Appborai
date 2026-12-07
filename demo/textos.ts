/**
 * 🎭 Textos da demonstração (pt / en / es). Tudo aqui é INVENTADO.
 * O gerador (demo/gerar.ts) sorteia destas listas com semente fixa.
 */
import type { Category, Region, Txt } from "@/types/borai";

const T = (pt: string, en: string, es: string): Txt => ({ pt, en, es });

/* ───────────── Cidades do estado de São Paulo (primeira região) ───────────── */

export const CIDADES: Record<Exclude<Region, "cidade">, string[]> = {
    litoral: ["Ubatuba", "Ilhabela", "São Sebastião", "Caraguatatuba", "Bertioga", "Cananéia", "Iguape"],
    serra: ["Campos do Jordão", "Santo Antônio do Pinhal", "São Bento do Sapucaí", "Cunha", "São Francisco Xavier", "Serra Negra"],
    interior: ["Brotas", "Socorro", "Holambra", "Águas de Lindóia", "São Luiz do Paraitinga", "Analândia", "Embu das Artes"],
};

/* ───────────── Os tipos de lugar (subtipos) ───────────── */

export type SubtypeDef = {
    key: string;
    category: Category;
    regions: Region[];
    /** quantos lugares deste tipo na demonstração */
    count: number;
    prefixes: string[];
    photos: string[];
    priceFrom: [number, number];
    hours: [string, string];
    slots: string[];
    description: Txt[];
    menu: { name: Txt; price: [number, number] }[];
    tags: Txt[];
    now: Txt[];
    detail: Txt;
    colors: [string, string, string];
};

const TODAS: Region[] = ["litoral", "serra", "interior"];

export const SUBTIPOS: SubtypeDef[] = [
    // ── Comer ─────────────────────────────────────────────
    {
        key: "caicara", category: "comer", regions: ["litoral"], count: 3,
        prefixes: ["Cozinha Caiçara", "Rancho", "Quiosque"],
        photos: ["comer-2", "comer-3"], priceFrom: [70, 140], hours: ["12:00", "23:00"], slots: ["12:30", "19:30", "20:30"],
        description: [
            T("Peixe do dia, pirão de verdade e mesa com os pés na areia.", "Catch of the day, real fish broth and tables on the sand.", "Pescado del día, pirão de verdad y mesas en la arena."),
            T("Cozinha de pescador com tempero de avó e vista para as canoas.", "Fisherman's cooking with grandma's seasoning and a view of the canoes.", "Cocina de pescador con sazón de abuela y vista a las canoas."),
        ],
        menu: [
            { name: T("Azul-marinho (peixe com banana-verde)", "Azul-marinho (fish with green banana)", "Azul-marinho (pescado con plátano verde)"), price: [89, 149] },
            { name: T("Moqueca caiçara para dois", "Caiçara moqueca for two", "Moqueca caiçara para dos"), price: [139, 189] },
            { name: T("Lula na chapa", "Grilled squid", "Calamar a la plancha"), price: [59, 89] },
            { name: T("Camarão no bafo", "Steamed prawns", "Camarones al vapor"), price: [69, 109] },
        ],
        tags: [T("Pé na areia", "Toes in the sand", "Pies en la arena"), T("Frutos do mar", "Seafood", "Mariscos"), T("Pôr do sol", "Sunset", "Atardecer")],
        now: [T("Mesa na varanda livre às 19h30", "Veranda table free at 7:30 pm", "Mesa en la terraza libre a las 19:30"), T("Peixe do dia chegou agora há pouco", "Today's catch just arrived", "El pescado del día acaba de llegar")],
        detail: T("Varanda", "Veranda", "Terraza"), colors: ["#F3C77A", "#E9A23B", "#0A6E8C"],
    },
    {
        key: "bistro", category: "comer", regions: TODAS, count: 2,
        prefixes: ["Bistrô", "Mesa"],
        photos: ["comer-1", "comer-4"], priceFrom: [90, 180], hours: ["19:00", "23:30"], slots: ["19:30", "20:00", "21:00"],
        description: [T("Cardápio curto que muda com a feira da semana, vinho de pequenos produtores.", "A short menu that changes with the week's market, wine from small producers.", "Carta corta que cambia con la feria de la semana, vino de pequeños productores.")],
        menu: [
            { name: T("Menu degustação de 5 tempos", "5-course tasting menu", "Menú degustación de 5 tiempos"), price: [180, 260] },
            { name: T("Risoto de cogumelos da serra", "Mountain mushroom risotto", "Risotto de hongos de la sierra"), price: [72, 98] },
            { name: T("Truta na manteiga de ervas", "Trout in herb butter", "Trucha en mantequilla de hierbas"), price: [78, 110] },
        ],
        tags: [T("Romântico", "Romantic", "Romántico"), T("Carta de vinhos", "Wine list", "Carta de vinos"), T("Opção vegetariana", "Vegetarian option", "Opción vegetariana")],
        now: [T("Mesa para dois às 20h", "Table for two at 8 pm", "Mesa para dos a las 20 h")],
        detail: T("Salão", "Dining room", "Salón"), colors: ["#F6D7B0", "#C97B4A", "#3B2F4A"],
    },
    {
        key: "caipira", category: "comer", regions: ["serra", "interior"], count: 2,
        prefixes: ["Fogão a Lenha", "Cozinha da Roça"],
        photos: ["comer-1", "comer-4"], priceFrom: [55, 95], hours: ["11:30", "16:00"], slots: ["12:00", "13:00", "14:00"],
        description: [T("Comida caipira no fogão a lenha, doce de leite da casa e queijo da fazenda vizinha.", "Country food from the wood stove, homemade dulce de leche and cheese from the farm next door.", "Comida campesina en fogón de leña, dulce de leche casero y queso de la granja vecina.")],
        menu: [
            { name: T("Frango caipira com quiabo", "Free-range chicken with okra", "Pollo de campo con quimbombó"), price: [59, 85] },
            { name: T("Leitão à pururuca", "Crispy roast pork", "Lechón crujiente"), price: [69, 99] },
            { name: T("Doce de leite de tacho", "Pot-stirred dulce de leche", "Dulce de leche de cazo"), price: [18, 28] },
        ],
        tags: [T("Fogão a lenha", "Wood stove", "Fogón de leña"), T("Bom para família", "Family friendly", "Ideal para familias")],
        now: [T("Almoço servido até as 16h", "Lunch served until 4 pm", "Almuerzo servido hasta las 16 h")],
        detail: T("Mesa da varanda", "Porch table", "Mesa del porche"), colors: ["#FBE3C0", "#C97B4A", "#2E6B4F"],
    },
    {
        key: "pizzaria", category: "comer", regions: TODAS, count: 1,
        prefixes: ["Forno"],
        photos: ["comer-4"], priceFrom: [60, 110], hours: ["18:30", "23:30"], slots: ["19:00", "20:00", "21:00"],
        description: [T("Massa de fermentação natural e forno a lenha aceso desde a tarde.", "Sourdough base and a wood oven lit since the afternoon.", "Masa de fermentación natural y horno de leña encendido desde la tarde.")],
        menu: [
            { name: T("Pizza de abobrinha e burrata", "Zucchini and burrata pizza", "Pizza de calabacín y burrata"), price: [69, 92] },
            { name: T("Pizza margherita", "Margherita pizza", "Pizza margarita"), price: [58, 78] },
        ],
        tags: [T("Forno a lenha", "Wood oven", "Horno de leña"), T("Bom para grupos", "Good for groups", "Ideal para grupos")],
        now: [T("Forno aceso, mesas livres às 20h", "Oven lit, tables free at 8 pm", "Horno encendido, mesas libres a las 20 h")],
        detail: T("Mesa perto do forno", "Table by the oven", "Mesa junto al horno"), colors: ["#F6D7B0", "#E9A23B", "#C0533A"],
    },
    {
        key: "cafe", category: "comer", regions: ["serra", "interior"], count: 2,
        prefixes: ["Café", "Empório"],
        photos: ["comer-1", "cultura-2"], priceFrom: [25, 60], hours: ["08:00", "18:00"], slots: ["09:00", "10:30", "16:00"],
        description: [T("Café especial da Mantiqueira, pão de fermentação longa e bolo quente às quatro.", "Specialty coffee from the Mantiqueira, slow-rise bread and warm cake at four.", "Café de especialidad de la Mantiqueira, pan de fermentación lenta y bizcocho caliente a las cuatro.")],
        menu: [
            { name: T("Café coado da fazenda", "Farm pour-over coffee", "Café filtrado de la finca"), price: [12, 18] },
            { name: T("Café colonial para dois", "Country-style tea for two", "Merienda colonial para dos"), price: [89, 129] },
        ],
        tags: [T("Café especial", "Specialty coffee", "Café de especialidad"), T("Lareira", "Fireplace", "Chimenea")],
        now: [T("Bolo saindo do forno às 16h", "Cake out of the oven at 4 pm", "Bizcocho sale del horno a las 16 h")],
        detail: T("Perto da lareira", "By the fireplace", "Junto a la chimenea"), colors: ["#FDF3E3", "#C97B4A", "#3B2F4A"],
    },
    // ── Beber ─────────────────────────────────────────────
    {
        key: "barDrinques", category: "beber", regions: TODAS, count: 2,
        prefixes: ["Bar", "Balcão"],
        photos: ["beber-1", "beber-2"], priceFrom: [40, 90], hours: ["18:00", "01:00"], slots: ["19:00", "21:00", "22:00"],
        description: [T("Drinques autorais com frutas da Mata Atlântica e música na altura certa.", "Signature drinks with Atlantic Forest fruits and music at the right volume.", "Tragos de autor con frutas de la Mata Atlántica y música al volumen justo.")],
        menu: [
            { name: T("Caipirinha de cambuci", "Cambuci caipirinha", "Caipiriña de cambuci"), price: [32, 44] },
            { name: T("Gim-tônica de juçara", "Juçara gin and tonic", "Gin tonic de juçara"), price: [38, 52] },
            { name: T("Petiscos para dividir", "Bites to share", "Picoteo para compartir"), price: [42, 68] },
        ],
        tags: [T("Drinques autorais", "Signature drinks", "Tragos de autor"), T("Música ao vivo", "Live music", "Música en vivo")],
        now: [T("Voz e violão a partir das 21h", "Acoustic set from 9 pm", "Voz y guitarra desde las 21 h")],
        detail: T("Balcão", "Bar counter", "Barra"), colors: ["#F6D7B0", "#C97B4A", "#3B2F4A"],
    },
    {
        key: "cervejaria", category: "beber", regions: ["serra", "interior"], count: 2,
        prefixes: ["Cervejaria", "Brassagem"],
        photos: ["beber-3", "beber-1"], priceFrom: [35, 80], hours: ["16:00", "23:00"], slots: ["17:00", "19:00", "20:30"],
        description: [T("Cerveja feita ali mesmo, com água da serra, e visita guiada às tanques.", "Beer brewed on site with mountain water, plus a guided tour of the tanks.", "Cerveza hecha ahí mismo con agua de la sierra y visita guiada a los tanques.")],
        menu: [
            { name: T("Degustação de 4 estilos", "4-style tasting flight", "Degustación de 4 estilos"), price: [45, 65] },
            { name: T("Visita à fábrica", "Brewery tour", "Visita a la fábrica"), price: [60, 90] },
        ],
        tags: [T("Cerveja da casa", "House beer", "Cerveza de la casa"), T("Aceita cachorro", "Dogs welcome", "Acepta perros")],
        now: [T("Visita à fábrica às 17h com vagas", "Brewery tour at 5 pm, spots open", "Visita a la fábrica a las 17 h con cupos")],
        detail: T("Mesa do jardim", "Garden table", "Mesa del jardín"), colors: ["#FBE3C0", "#E9A23B", "#2E6B4F"],
    },
    {
        key: "barPraia", category: "beber", regions: ["litoral"], count: 2,
        prefixes: ["Quiosque", "Barraca"],
        photos: ["beber-2", "beber-3"], priceFrom: [30, 70], hours: ["10:00", "20:00"], slots: ["15:00", "16:30", "17:30"],
        description: [T("Cadeira na areia, água de coco gelada e o melhor pôr do sol da praia.", "A chair on the sand, cold coconut water and the beach's best sunset.", "Silla en la arena, agua de coco helada y el mejor atardecer de la playa.")],
        menu: [
            { name: T("Batida de maracujá", "Passion fruit batida", "Batida de maracuyá"), price: [25, 35] },
            { name: T("Porção de isca de peixe", "Fried fish bites", "Porción de pescado frito"), price: [55, 79] },
        ],
        tags: [T("Pé na areia", "Toes in the sand", "Pies en la arena"), T("Pôr do sol", "Sunset", "Atardecer"), T("Música ao vivo", "Live music", "Música en vivo")],
        now: [T("Cadeiras livres para o pôr do sol", "Chairs free for sunset", "Sillas libres para el atardecer")],
        detail: T("Cadeira na areia", "Chair on the sand", "Silla en la arena"), colors: ["#FBE3C0", "#F3C77A", "#4FA3BC"],
    },
    {
        key: "vinhos", category: "beber", regions: ["serra"], count: 1,
        prefixes: ["Adega"],
        photos: ["beber-1"], priceFrom: [60, 140], hours: ["17:00", "23:00"], slots: ["18:00", "19:30", "21:00"],
        description: [T("Vinhos de altitude da serra paulista e tábua de queijos da região.", "High-altitude wines from the São Paulo mountains and a regional cheese board.", "Vinos de altura de la sierra paulista y tabla de quesos de la región.")],
        menu: [
            { name: T("Degustação de 3 vinhos", "3-wine tasting", "Degustación de 3 vinos"), price: [75, 120] },
            { name: T("Tábua de queijos da Mantiqueira", "Mantiqueira cheese board", "Tabla de quesos de la Mantiqueira"), price: [68, 98] },
        ],
        tags: [T("Vinhos de altitude", "High-altitude wines", "Vinos de altura"), T("Lareira", "Fireplace", "Chimenea")],
        now: [T("Degustação às 19h30 com lugares", "Tasting at 7:30 pm, seats open", "Degustación a las 19:30 con lugares")],
        detail: T("Perto da lareira", "By the fireplace", "Junto a la chimenea"), colors: ["#F6D7B0", "#8C3B4A", "#3B2F4A"],
    },
    // ── Experiências ──────────────────────────────────────
    {
        key: "surf", category: "experiencias", regions: ["litoral"], count: 3,
        prefixes: ["Escola de Surf", "Surf Clube"],
        photos: ["surf-1", "surf-2"], priceFrom: [120, 220], hours: ["06:30", "17:00"], slots: ["07:00", "09:00", "15:00"],
        description: [T("Aula para quem nunca subiu numa prancha: em duas horas você fica de pé.", "A class for first-timers: you'll be standing on the board within two hours.", "Clase para quien nunca subió a una tabla: en dos horas estás de pie.")],
        menu: [
            { name: T("Aula em grupo · 2 h", "Group class · 2 h", "Clase grupal · 2 h"), price: [120, 180] },
            { name: T("Aula particular · 1 h 30", "Private class · 1 h 30", "Clase privada · 1 h 30"), price: [220, 320] },
            { name: T("Aluguel de prancha · dia", "Board rental · day", "Alquiler de tabla · día"), price: [70, 110] },
        ],
        tags: [T("Para iniciantes", "For beginners", "Para principiantes"), T("Prancha inclusa", "Board included", "Tabla incluida"), T("Fotos da aula", "Class photos", "Fotos de la clase")],
        now: [T("Turma das 7h com 3 vagas", "7 am class with 3 spots", "Clase de las 7 h con 3 cupos")],
        detail: T("Turma iniciante", "Beginners' group", "Grupo principiante"), colors: ["#BFE3EC", "#4FA3BC", "#08566E"],
    },
    {
        key: "ioga", category: "experiencias", regions: ["litoral", "serra"], count: 2,
        prefixes: ["Ioga", "Espaço"],
        photos: ["ioga-1", "ioga-2"], priceFrom: [50, 90], hours: ["06:00", "09:30"], slots: ["06:00", "07:00", "08:00"],
        description: [T("Aula ao nascer do sol, com o som do mar ou dos pássaros. Todos os níveis.", "A sunrise class with the sound of the sea or the birds. All levels.", "Clase al amanecer con el sonido del mar o de los pájaros. Todos los niveles.")],
        menu: [
            { name: T("Aula ao nascer do sol", "Sunrise class", "Clase al amanecer"), price: [50, 80] },
            { name: T("Pacote de 3 aulas", "3-class pack", "Paquete de 3 clases"), price: [130, 200] },
        ],
        tags: [T("Nascer do sol", "Sunrise", "Amanecer"), T("Todos os níveis", "All levels", "Todos los niveles"), T("Tapete incluso", "Mat included", "Esterilla incluida")],
        now: [T("Aula amanhã às 6h com 5 vagas", "Class tomorrow at 6 am, 5 spots", "Clase mañana a las 6 h, 5 cupos")],
        detail: T("Turma do amanhecer", "Sunrise group", "Grupo del amanecer"), colors: ["#FDF3E3", "#F3C77A", "#7FB8C9"],
    },
    {
        key: "escalada", category: "experiencias", regions: ["serra", "interior"], count: 2,
        prefixes: ["Escalada", "Rocha Viva"],
        photos: ["escalada-1", "serra-1"], priceFrom: [180, 320], hours: ["07:00", "16:00"], slots: ["07:30", "09:00"],
        description: [T("Primeira escalada com guia certificado, equipamento incluso e vista do vale lá de cima.", "Your first climb with a certified guide, gear included and a view of the valley from the top.", "Primera escalada con guía certificado, equipo incluido y vista del valle desde arriba.")],
        menu: [
            { name: T("Batismo de escalada · meio dia", "Intro climb · half day", "Bautismo de escalada · medio día"), price: [180, 260] },
            { name: T("Via longa com guia · dia", "Multi-pitch with guide · day", "Vía larga con guía · día"), price: [350, 520] },
        ],
        tags: [T("Guia certificado", "Certified guide", "Guía certificado"), T("Equipamento incluso", "Gear included", "Equipo incluido")],
        now: [T("Saída sábado às 7h30 com vagas", "Saturday 7:30 am departure, spots open", "Salida el sábado a las 7:30 con cupos")],
        detail: T("Grupo da manhã", "Morning group", "Grupo de la mañana"), colors: ["#E6F2F6", "#9CCB9A", "#2E6B4F"],
    },
    {
        key: "sup", category: "experiencias", regions: ["litoral"], count: 1,
        prefixes: ["Remada"],
        photos: ["barco-1", "surf-2"], priceFrom: [80, 140], hours: ["07:00", "17:00"], slots: ["07:00", "08:30", "16:00"],
        description: [T("Stand up paddle no mar calmo da manhã, com parada numa prainha escondida.", "Stand-up paddle on the calm morning sea, with a stop at a hidden cove.", "Stand up paddle en el mar calmo de la mañana, con parada en una playita escondida.")],
        menu: [{ name: T("Remada guiada · 1 h 30", "Guided paddle · 1 h 30", "Remada guiada · 1 h 30"), price: [90, 140] }],
        tags: [T("Mar calmo", "Calm sea", "Mar calmo"), T("Para iniciantes", "For beginners", "Para principiantes")],
        now: [T("Remada das 7h com 4 vagas", "7 am paddle with 4 spots", "Remada de las 7 h con 4 cupos")],
        detail: T("Turma da manhã", "Morning group", "Grupo de la mañana"), colors: ["#D7EEF3", "#7FB8C9", "#0A6E8C"],
    },
    {
        key: "culinaria", category: "experiencias", regions: TODAS, count: 1,
        prefixes: ["Aula de Cozinha"],
        photos: ["comer-3", "cultura-1"], priceFrom: [150, 250], hours: ["10:00", "20:00"], slots: ["10:00", "17:00"],
        description: [T("Aprenda um prato da região com quem cozinha há trinta anos, e almoce o que fez.", "Learn a local dish from someone who's cooked for thirty years, then eat what you made.", "Aprende un plato de la región con quien cocina hace treinta años y almuerza lo que hiciste.")],
        menu: [{ name: T("Aula + almoço · 3 h", "Class + lunch · 3 h", "Clase + almuerzo · 3 h"), price: [150, 240] }],
        tags: [T("Mão na massa", "Hands-on", "Manos a la obra"), T("Receita para levar", "Take-home recipe", "Receta para llevar")],
        now: [T("Turma de sábado com 2 vagas", "Saturday class with 2 spots", "Clase del sábado con 2 cupos")],
        detail: T("Bancada", "Kitchen bench", "Mesada"), colors: ["#FBE3C0", "#E9A23B", "#C0533A"],
    },
    // ── Passeios ──────────────────────────────────────────
    {
        key: "barco", category: "passeios", regions: ["litoral"], count: 3,
        prefixes: ["Saveiro", "Escuna", "Lancha"],
        photos: ["barco-1", "barco-2"], priceFrom: [120, 260], hours: ["08:00", "16:00"], slots: ["08:30", "10:00"],
        description: [T("Ilhas e praias desertas, parada para mergulho e almoço de peixe na areia.", "Islands and empty beaches, a swim stop and a fish lunch on the sand.", "Islas y playas desiertas, parada para nadar y almuerzo de pescado en la arena.")],
        menu: [
            { name: T("Passeio das ilhas · 5 h", "Islands trip · 5 h", "Paseo de las islas · 5 h"), price: [130, 220] },
            { name: T("Almoço a bordo", "Lunch on board", "Almuerzo a bordo"), price: [60, 95] },
        ],
        tags: [T("Praias desertas", "Empty beaches", "Playas desiertas"), T("Mergulho", "Snorkelling", "Snorkel"), T("Bom para família", "Family friendly", "Ideal para familias")],
        now: [T("Saída amanhã às 8h30 com vagas", "Leaves tomorrow at 8:30 am, spots open", "Sale mañana a las 8:30 con cupos")],
        detail: T("Saída do píer", "Pier departure", "Salida del muelle"), colors: ["#D7EEF3", "#7FB8C9", "#0A6E8C"],
    },
    {
        key: "cachoeira", category: "passeios", regions: ["serra", "interior"], count: 2,
        prefixes: ["Trilha das Águas", "Roteiro"],
        photos: ["cachoeira-1", "cachoeira-2"], priceFrom: [70, 150], hours: ["08:00", "16:00"], slots: ["08:00", "09:30"],
        description: [T("Roteiro por três cachoeiras de água gelada, com guia que conhece cada pedra.", "A route through three ice-cold waterfalls, with a guide who knows every rock.", "Recorrido por tres cascadas de agua helada, con un guía que conoce cada piedra.")],
        menu: [{ name: T("Roteiro de 3 cachoeiras · 4 h", "3-waterfall route · 4 h", "Recorrido de 3 cascadas · 4 h"), price: [80, 140] }],
        tags: [T("Banho de cachoeira", "Waterfall swim", "Baño de cascada"), T("Guia local", "Local guide", "Guía local")],
        now: [T("Saída às 9h30 com vagas", "Leaves at 9:30 am, spots open", "Sale a las 9:30 con cupos")],
        detail: T("Ponto de encontro", "Meeting point", "Punto de encuentro"), colors: ["#E6F2F6", "#9CCB9A", "#2E6B4F"],
    },
    {
        key: "trilha", category: "passeios", regions: ["serra", "litoral"], count: 2,
        prefixes: ["Trilha", "Caminhos"],
        photos: ["trilha-1", "serra-2"], priceFrom: [60, 130], hours: ["06:00", "15:00"], slots: ["06:30", "08:00"],
        description: [T("Subida até o mirante para ver o mar de nuvens, com café no topo.", "A hike up to the lookout to see the sea of clouds, with coffee at the top.", "Subida al mirador para ver el mar de nubes, con café en la cima.")],
        menu: [{ name: T("Trilha guiada ao mirante · 3 h", "Guided hike to the lookout · 3 h", "Sendero guiado al mirador · 3 h"), price: [70, 120] }],
        tags: [T("Mirante", "Lookout", "Mirador"), T("Mar de nuvens", "Sea of clouds", "Mar de nubes")],
        now: [T("Saída amanhã às 6h30", "Leaves tomorrow at 6:30 am", "Sale mañana a las 6:30")],
        detail: T("Ponto de encontro", "Meeting point", "Punto de encuentro"), colors: ["#E6F2F6", "#7FB8C9", "#2E6B4F"],
    },
    {
        key: "rafting", category: "passeios", regions: ["interior"], count: 2,
        prefixes: ["Rafting", "Corredeira"],
        photos: ["rafting-1", "cachoeira-1"], priceFrom: [110, 190], hours: ["08:00", "16:00"], slots: ["09:00", "13:00"],
        description: [T("Descida do rio com corredeiras de nível iniciante, botes novos e fotos do percurso.", "A river run with beginner rapids, new rafts and photos along the way.", "Descenso del río con rápidos de nivel principiante, botes nuevos y fotos del recorrido.")],
        menu: [{ name: T("Descida de rafting · 2 h", "Rafting run · 2 h", "Descenso de rafting · 2 h"), price: [110, 170] }],
        tags: [T("Aventura", "Adventure", "Aventura"), T("A partir de 12 anos", "Ages 12 and up", "Desde 12 años")],
        now: [T("Descida das 13h com 6 vagas", "1 pm run with 6 spots", "Descenso de las 13 h con 6 cupos")],
        detail: T("Base do rio", "River base", "Base del río"), colors: ["#D7EEF3", "#4FA3BC", "#2E6B4F"],
    },
    // ── Bem-estar ─────────────────────────────────────────
    {
        key: "spa", category: "bemestar", regions: ["serra", "interior"], count: 2,
        prefixes: ["Spa", "Refúgio"],
        photos: ["spa-1", "spa-2"], priceFrom: [180, 380], hours: ["09:00", "20:00"], slots: ["10:00", "14:00", "17:00"],
        description: [T("Dia de spa com sauna, ofurô com vista para a serra e chá de ervas da horta.", "A spa day with sauna, a hot tub facing the mountains and herbal tea from the garden.", "Día de spa con sauna, ofuro con vista a la sierra y té de hierbas de la huerta.")],
        menu: [
            { name: T("Day spa · 4 h", "Day spa · 4 h", "Day spa · 4 h"), price: [280, 420] },
            { name: T("Ofurô para dois", "Hot tub for two", "Ofuro para dos"), price: [180, 260] },
        ],
        tags: [T("Ofurô", "Hot tub", "Ofuro"), T("Vista para a serra", "Mountain view", "Vista a la sierra")],
        now: [T("Horário livre às 14h", "Free slot at 2 pm", "Horario libre a las 14 h")],
        detail: T("Sala com vista", "Room with a view", "Sala con vista"), colors: ["#FDF3E3", "#9CCB9A", "#2E6B4F"],
    },
    {
        key: "massagem", category: "bemestar", regions: TODAS, count: 1,
        prefixes: ["Mãos de"],
        photos: ["spa-2", "spa-1"], priceFrom: [140, 240], hours: ["09:00", "21:00"], slots: ["11:00", "16:00", "19:00"],
        description: [T("Massagem relaxante com óleos da região, depois de um dia de praia ou trilha.", "A relaxing massage with local oils, after a day at the beach or on the trail.", "Masaje relajante con aceites de la región, después de un día de playa o sendero.")],
        menu: [{ name: T("Massagem relaxante · 1 h", "Relaxing massage · 1 h", "Masaje relajante · 1 h"), price: [150, 230] }],
        tags: [T("Óleos naturais", "Natural oils", "Aceites naturales"), T("Atende em casa", "Home visits", "Atiende a domicilio")],
        now: [T("Horário livre hoje às 19h", "Free slot today at 7 pm", "Horario libre hoy a las 19 h")],
        detail: T("Sala 1", "Room 1", "Sala 1"), colors: ["#FDF3E3", "#F3C77A", "#C97B4A"],
    },
    {
        key: "termas", category: "bemestar", regions: ["interior"], count: 1,
        prefixes: ["Termas"],
        photos: ["spa-1"], priceFrom: [90, 160], hours: ["08:00", "18:00"], slots: ["09:00", "13:00"],
        description: [T("Piscinas de água mineral morna no meio do verde, com banho de lama de argila.", "Warm mineral-water pools surrounded by green, with a clay mud bath.", "Piscinas de agua mineral tibia en medio del verde, con baño de barro de arcilla.")],
        menu: [{ name: T("Day use com piscinas", "Day pass with pools", "Day use con piscinas"), price: [90, 150] }],
        tags: [T("Água mineral", "Mineral water", "Agua mineral"), T("Bom para família", "Family friendly", "Ideal para familias")],
        now: [T("Day use com lugares hoje", "Day passes available today", "Day use con lugares hoy")],
        detail: T("Piscinas", "Pools", "Piscinas"), colors: ["#E6F2F6", "#7FB8C9", "#2E6B4F"],
    },
    {
        key: "barbearia", category: "bemestar", regions: ["litoral", "serra"], count: 1,
        prefixes: ["Barbearia"],
        photos: [], priceFrom: [50, 70], hours: ["09:00", "20:00"], slots: ["10:00", "14:00", "18:00"],
        description: [T("Cadeira de barbeiro antiga, toalha quente e conversa boa. Corte na tesoura ou na máquina.", "A vintage barber chair, hot towels and good conversation. Scissor or clipper cuts.", "Silla de barbero antigua, toalla caliente y buena charla. Corte a tijera o a máquina.")],
        menu: [
            { name: T("Corte", "Haircut", "Corte"), price: [50, 70] },
            { name: T("Barba com toalha quente", "Beard trim with hot towel", "Barba con toalla caliente"), price: [40, 55] },
            { name: T("Corte + barba", "Haircut + beard", "Corte + barba"), price: [85, 115] },
        ],
        tags: [T("Toalha quente", "Hot towel", "Toalla caliente"), T("Café por conta da casa", "Coffee on the house", "Café cortesía de la casa")],
        now: [T("Cadeira livre amanhã às 10h", "Chair free tomorrow at 10 am", "Silla libre mañana a las 10 h")],
        detail: T("Corte + barba", "Haircut + beard", "Corte + barba"), colors: ["#F2EDE6", "#B08968", "#3B2F2A"],
    },
    // ── Cultura ───────────────────────────────────────────
    {
        key: "ceramica", category: "cultura", regions: ["serra", "interior"], count: 2,
        prefixes: ["Ateliê", "Olaria"],
        photos: ["cultura-1"], priceFrom: [120, 200], hours: ["09:00", "17:00"], slots: ["10:00", "14:00"],
        description: [T("Visita ao ateliê e aula de torno: a peça que você fizer vai pelo correio depois da queima.", "A studio visit and a wheel class: the piece you make is posted to you after firing.", "Visita al taller y clase de torno: la pieza que hagas llega por correo después de la cocción.")],
        menu: [{ name: T("Aula de torno · 2 h", "Wheel class · 2 h", "Clase de torno · 2 h"), price: [130, 190] }],
        tags: [T("Feito à mão", "Handmade", "Hecho a mano"), T("Peça para levar", "Piece to take home", "Pieza para llevar")],
        now: [T("Aula às 14h com 2 vagas", "Class at 2 pm with 2 spots", "Clase a las 14 h con 2 cupos")],
        detail: T("Torno 2", "Wheel 2", "Torno 2"), colors: ["#FBE3C0", "#C97B4A", "#8A5A12"],
    },
    {
        key: "museu", category: "cultura", regions: ["interior", "serra"], count: 1,
        prefixes: ["Casa da Memória"],
        photos: ["cultura-2"], priceFrom: [20, 40], hours: ["10:00", "17:00"], slots: ["10:30", "14:30"],
        description: [T("Pequeno museu da história da cidade, com visita guiada contada por moradores.", "A small museum of the town's history, with a guided tour told by locals.", "Pequeño museo de la historia de la ciudad, con visita guiada contada por vecinos.")],
        menu: [{ name: T("Visita guiada · 1 h", "Guided visit · 1 h", "Visita guiada · 1 h"), price: [20, 40] }],
        tags: [T("História local", "Local history", "Historia local"), T("Bom para família", "Family friendly", "Ideal para familias")],
        now: [T("Visita guiada às 14h30", "Guided visit at 2:30 pm", "Visita guiada a las 14:30")],
        detail: T("Grupo da tarde", "Afternoon group", "Grupo de la tarde"), colors: ["#FDF3E3", "#E9A23B", "#3B2F4A"],
    },
    {
        key: "centroHistorico", category: "cultura", regions: ["litoral", "interior"], count: 1,
        prefixes: ["Caminhada Histórica"],
        photos: ["cultura-2"], priceFrom: [40, 80], hours: ["09:00", "18:00"], slots: ["09:30", "16:00"],
        description: [T("Caminhada pelo centro histórico com casarões coloniais e histórias de cada esquina.", "A walk through the historic centre's colonial houses and the stories of every corner.", "Caminata por el centro histórico, con casonas coloniales e historias de cada esquina.")],
        menu: [{ name: T("Caminhada guiada · 2 h", "Guided walk · 2 h", "Caminata guiada · 2 h"), price: [40, 70] }],
        tags: [T("Casarões coloniais", "Colonial houses", "Casonas coloniales"), T("Guia local", "Local guide", "Guía local")],
        now: [T("Caminhada às 16h com vagas", "Walk at 4 pm, spots open", "Caminata a las 16 h con cupos")],
        detail: T("Praça da Matriz", "Main square", "Plaza principal"), colors: ["#FDF3E3", "#C97B4A", "#0A6E8C"],
    },
    // ── Hospedagem ────────────────────────────────────────
    {
        key: "pousada", category: "hospedagem", regions: TODAS, count: 4,
        prefixes: ["Pousada"],
        photos: ["pousada-1", "pousada-2", "pousada-3"], priceFrom: [280, 620], hours: ["00:00", "23:59"], slots: ["14:00", "16:00"],
        description: [
            T("Poucos quartos, café da manhã farto com frutas do quintal e rede na varanda.", "Few rooms, a generous breakfast with fruit from the garden and a hammock on the porch.", "Pocas habitaciones, desayuno abundante con frutas del huerto y hamaca en el porche."),
            T("Pousada tranquila a poucos passos da praia, com silêncio de verdade à noite.", "A quiet inn a few steps from the beach, with real silence at night.", "Posada tranquila a pocos pasos de la playa, con silencio de verdad por la noche."),
        ],
        menu: [
            { name: T("Quarto casal · noite", "Double room · night", "Habitación doble · noche"), price: [280, 520] },
            { name: T("Suíte com varanda · noite", "Suite with porch · night", "Suite con porche · noche"), price: [420, 780] },
        ],
        tags: [T("Café da manhã farto", "Generous breakfast", "Desayuno abundante"), T("Aceita cachorro", "Dogs welcome", "Acepta perros"), T("Silêncio de verdade", "Real quiet", "Silencio de verdad")],
        now: [T("2 quartos livres neste fim de semana", "2 rooms free this weekend", "2 habitaciones libres este fin de semana")],
        detail: T("Suíte com varanda e rede", "Suite with porch and hammock", "Suite con porche y hamaca"), colors: ["#E6F2F6", "#9CCB9A", "#2E6B4F"],
    },
    {
        key: "hotel", category: "hospedagem", regions: ["serra", "interior"], count: 1,
        prefixes: ["Hotel", "Hotel Fazenda"],
        photos: ["hotel-1", "hotel-2"], priceFrom: [420, 980], hours: ["00:00", "23:59"], slots: ["14:00", "15:00"],
        description: [T("Hotel pequeno, com lareira no quarto, piscina aquecida e trilha saindo do jardim.", "A small hotel with a fireplace in the room, a heated pool and a trail from the garden.", "Hotel pequeño, con chimenea en la habitación, piscina climatizada y sendero desde el jardín.")],
        menu: [
            { name: T("Quarto com lareira · noite", "Room with fireplace · night", "Habitación con chimenea · noche"), price: [420, 780] },
            { name: T("Pensão completa · noite", "Full board · night", "Pensión completa · noche"), price: [680, 1180] },
        ],
        tags: [T("Lareira no quarto", "Fireplace in the room", "Chimenea en la habitación"), T("Piscina aquecida", "Heated pool", "Piscina climatizada")],
        now: [T("Quarto com lareira livre no sábado", "Room with fireplace free on Saturday", "Habitación con chimenea libre el sábado")],
        detail: T("Quarto com lareira", "Room with fireplace", "Habitación con chimenea"), colors: ["#E6F2F6", "#7FB8C9", "#3B2F4A"],
    },
    {
        key: "casa", category: "hospedagem", regions: ["litoral", "serra"], count: 1,
        prefixes: ["Chalé"],
        photos: ["casa-1", "casa-2"], priceFrom: [380, 900], hours: ["00:00", "23:59"], slots: ["15:00"],
        description: [T("Casa inteira para até 6 pessoas, cozinha equipada e deque com vista.", "A whole house for up to 6 people, a full kitchen and a deck with a view.", "Casa entera para hasta 6 personas, cocina equipada y deck con vista.")],
        menu: [{ name: T("Casa inteira · noite", "Whole house · night", "Casa entera · noche"), price: [380, 900] }],
        tags: [T("Casa inteira", "Whole house", "Casa entera"), T("Até 6 pessoas", "Up to 6 people", "Hasta 6 personas")],
        now: [T("Livre no próximo feriado", "Free on the next holiday", "Libre el próximo feriado")],
        detail: T("Casa inteira", "Whole house", "Casa entera"), colors: ["#E6F2F6", "#9CCB9A", "#3B2F4A"],
    },
];

/** Segunda parte dos nomes: combinações pouco comuns, para não coincidir com negócio de verdade. */
export const NOMES: string[] = [
    "Grumixama Azul", "Uvaia Mansa", "Tiê-Sangue", "Guapuruvu Velho", "Saíra Sete Cores", "Juçara do Morro", "Cambuci Dourado",
    "Siriema Alegre", "Biguá Sereno", "Embaúba Prata", "Quaresmeira Lilás", "Araçá Doce", "Taioba Verde", "Jequitibá Antigo",
    "Brisa de Março", "Pedra do Vigia", "Manacá Branco", "Garoupa Mansa", "Canoa Lenta", "Maré de Lua", "Vento Nordeste",
    "Sabiá da Tarde", "Ipê da Ladeira", "Bromélia Rubi", "Pitanga Madura", "Lua de Inverno", "Neblina Clara", "Rio Manso",
    "Fim de Tarde", "Céu de Agosto", "Trilho Velho", "Araucária Torta", "Pinha Seca", "Serra Azulada", "Água Fria",
    "Saracura Mansa", "Tucano Bico-Verde", "Coqueiro Torto", "Areia Fina Leste", "Remanso Claro", "Jacatirão", "Cajá Manso",
    "Ingá Doce", "Sapucaia", "Canela-Sassafrás", "Marola Mansa", "Pé de Serra Alta", "Sol de Inverno", "Orvalho Novo", "Peroba Rosa",
    "Cuíca do Vale", "Mirante Calmo",
];

/* ───────────── Viajantes ───────────── */

export const BIOS: Txt[] = [
    T("Viajo devagar. Mar de manhã, mesa boa à noite.", "I travel slowly. Sea in the morning, a good table at night.", "Viajo despacio. Mar por la mañana, buena mesa por la noche."),
    T("Caço cachoeira e café especial em cidade pequena.", "Chasing waterfalls and specialty coffee in small towns.", "Busco cascadas y café de especialidad en pueblos pequeños."),
    T("Fim de semana sem trilha não conta.", "A weekend without a hike doesn't count.", "Fin de semana sin sendero no cuenta."),
    T("Surf ruim é melhor do que reunião boa.", "Bad surf beats a good meeting.", "Mal surf es mejor que una buena reunión."),
    T("Colecionando pores do sol pelo litoral paulista.", "Collecting sunsets along the São Paulo coast.", "Coleccionando atardeceres por la costa paulista."),
    T("Viajo pela comida. O resto é caminho.", "I travel for the food. The rest is just the way there.", "Viajo por la comida. Lo demás es camino."),
    T("Serra, lareira e um bom vinho de altitude.", "Mountains, a fireplace and a good high-altitude wine.", "Sierra, chimenea y un buen vino de altura."),
    T("Aprendendo a desacelerar, uma pousada por vez.", "Learning to slow down, one inn at a time.", "Aprendiendo a bajar el ritmo, una posada a la vez."),
    T("Mãe de dois, sempre atrás de passeio para a família toda.", "Mum of two, always looking for trips the whole family enjoys.", "Madre de dos, siempre buscando paseos para toda la familia."),
    T("Fotografo janelas, portas e gente feliz de costas.", "I photograph windows, doors and happy people from behind.", "Fotografío ventanas, puertas y gente feliz de espaldas."),
    T("Primeira vez em tudo, sempre que der.", "First time at everything, whenever I can.", "Primera vez en todo, siempre que se pueda."),
    T("De bicicleta pelo interior, parando em todo café.", "Cycling the countryside, stopping at every café.", "En bicicleta por el interior, parando en cada café."),
];

export const AVATAR_CORES: [string, string][] = [
    ["#7FB8C9", "#0A6E8C"], ["#F3C77A", "#E9A23B"], ["#9CCB9A", "#2E6B4F"], ["#F6D7B0", "#C97B4A"],
    ["#BFE3EC", "#4FA3BC"], ["#FDF3E3", "#C0533A"], ["#D7EEF3", "#08566E"], ["#FBE3C0", "#8A5A12"],
];

/* ───────────── Avaliações (só de quem esteve lá) ───────────── */

export const CELEBRACOES: Txt[] = [
    T("Atendimento caloroso do começo ao fim. Voltaria amanhã.", "Warm service from start to finish. I'd go back tomorrow.", "Atención cálida de principio a fin. Volvería mañana."),
    T("Lugar lindo e gente que gosta do que faz. Vale cada real.", "A beautiful place run by people who love what they do. Worth every penny.", "Lugar lindo y gente que ama lo que hace. Vale cada peso."),
    T("O concierge acertou em cheio. Foi o ponto alto da viagem.", "The concierge nailed it. The highlight of our trip.", "El conserje dio en el clavo. Lo mejor del viaje."),
    T("Tudo do jeito que as fotos mostravam, ou melhor.", "Everything just like the photos, or better.", "Todo como en las fotos, o mejor."),
    T("Chegamos, leram o QR e fomos recebidos pelo nome. Que capricho.", "We arrived, they scanned the QR and greeted us by name. Such care.", "Llegamos, leyeron el QR y nos recibieron por el nombre. Qué detalle."),
    T("Saímos com vontade de voltar na próxima estação.", "We left wanting to come back next season.", "Salimos con ganas de volver la próxima temporada."),
    T("Detalhe que faz diferença: lembraram do nosso aniversário.", "A detail that matters: they remembered our anniversary.", "Un detalle que marca la diferencia: recordaron nuestro aniversario."),
    T("Reservei pelo concierge em dois minutos e estava tudo pronto quando chegamos.", "Booked through the concierge in two minutes and everything was ready when we arrived.", "Reservé con el conserje en dos minutos y todo estaba listo al llegar."),
    T("Daqueles lugares que a gente recomenda para os amigos no mesmo dia.", "One of those places you recommend to friends the same day.", "De esos lugares que recomiendas a los amigos el mismo día."),
];

/** Celebrações com a cara de cada tipo de atividade. Somadas às gerais, nenhuma se repete no mesmo lugar. */
export const CELEBRACOES_POR_CATEGORIA: Record<Category, Txt[]> = {
    comer: [
        T("Perfeito para casal. Pedimos a mesa do canto e foi mágico.", "Perfect for couples. We asked for the corner table and it was magic.", "Perfecto para parejas. Pedimos la mesa del rincón y fue mágico."),
        T("Preço justo, porção generosa e vista de cartão-postal.", "Fair price, generous portions and a postcard view.", "Precio justo, porción generosa y vista de postal."),
        T("O peixe chegou do barco de manhã e a gente sentiu no prato.", "The fish came off the boat that morning and you could taste it.", "El pescado llegó del barco esa mañana y se notó en el plato."),
        T("A sobremesa da casa vale a viagem sozinha. Peça sem medo.", "The house dessert is worth the trip on its own. Order it.", "El postre de la casa vale el viaje. Pídelo sin miedo."),
        T("Garçom atencioso, indicou o prato certo para dividir.", "Attentive waiter who suggested the perfect dish to share.", "Mesero atento, nos recomendó el plato justo para compartir."),
        T("Comida com tempero de casa de vó. Saí abraçado.", "Food that tastes like grandma's. I left feeling hugged.", "Comida con sazón de abuela. Salí abrazado."),
        T("Chegamos sem fome e saímos pedindo a receita.", "We arrived not hungry and left asking for the recipe.", "Llegamos sin hambre y salimos pidiendo la receta."),
        T("Pão quentinho, café forte e um bolo que ainda lembro.", "Warm bread, strong coffee and a cake I still think about.", "Pan calentito, café fuerte y un pastel que aún recuerdo."),
    ],
    beber: [
        T("O drinque da casa tem gosto de férias. Pedi três.", "The house cocktail tastes like holidays. I had three.", "El trago de la casa sabe a vacaciones. Pedí tres."),
        T("Música na altura certa para conversar e dançar um pouco.", "Music at just the right volume to talk and dance a little.", "Música al volumen justo para charlar y bailar un poco."),
        T("O pôr do sol daqui com uma cerveja gelada não tem igual.", "Sunset here with a cold beer is unbeatable.", "El atardecer aquí con una cerveza fría no tiene igual."),
        T("O pessoal do balcão explicou cada rótulo com carinho.", "The bar team explained every label with real care.", "El equipo de la barra explicó cada etiqueta con cariño."),
        T("Petisco bom de verdade, não é só para acompanhar.", "Bar snacks that are good in their own right.", "Picoteo bueno de verdad, no solo para acompañar."),
        T("Ambiente leve, gente simpática e preço honesto.", "Easygoing vibe, friendly people and honest prices.", "Ambiente relajado, gente simpática y precio honesto."),
    ],
    experiencias: [
        T("O instrutor tinha paciência de sobra. Me senti seguro o tempo todo.", "The instructor had endless patience. I felt safe the whole time.", "El instructor tenía paciencia de sobra. Me sentí seguro todo el tiempo."),
        T("Nunca tinha tentado e na primeira hora já estava de pé.", "I'd never tried it and was standing up within the first hour.", "Nunca lo había intentado y en la primera hora ya estaba de pie."),
        T("Equipamento novinho e explicação clara antes de começar.", "Brand-new gear and a clear briefing before we started.", "Equipo nuevo y explicación clara antes de empezar."),
        T("Turma pequena, cada um com atenção. Valeu muito.", "Small group, everyone got attention. Totally worth it.", "Grupo pequeño, atención para cada uno. Valió mucho."),
        T("Ainda mandaram as fotos da aula no mesmo dia.", "They even sent us the class photos the same day.", "Hasta mandaron las fotos de la clase el mismo día."),
        T("Saí cansado, feliz e com vontade de fazer de novo amanhã.", "I left tired, happy and wanting to do it again tomorrow.", "Salí cansado, feliz y con ganas de repetir mañana."),
        T("Começar o dia assim mudou o resto da viagem.", "Starting the day like this changed the rest of the trip.", "Empezar el día así cambió el resto del viaje."),
    ],
    passeios: [
        T("As crianças amaram e nós também. Programa para a família toda.", "The kids loved it and so did we. A plan for the whole family.", "A los niños les encantó y a nosotros también. Plan para toda la familia."),
        T("O guia conhecia cada pedra e cada história do caminho.", "The guide knew every rock and every story along the way.", "El guía conocía cada piedra y cada historia del camino."),
        T("Água transparente, parada para mergulho e lanche caprichado.", "Crystal-clear water, a swim stop and a lovely snack.", "Agua transparente, parada para nadar y un refrigerio cuidado."),
        T("Saída no horário, colete para todos e muita risada.", "Left on time, life jackets for everyone and lots of laughs.", "Salida puntual, chaleco para todos y muchas risas."),
        T("Vista de tirar o fôlego lá de cima. Leve a câmera.", "A breathtaking view from the top. Bring your camera.", "Vista que quita el aliento desde arriba. Lleva la cámara."),
        T("Dia inteiro de natureza e voltamos leves.", "A whole day in nature and we came back feeling light.", "Un día entero de naturaleza y volvimos livianos."),
    ],
    bemestar: [
        T("Saí de lá dez anos mais novo. Mãos de fada.", "I left feeling ten years younger. Magic hands.", "Salí diez años más joven. Manos de hada."),
        T("Silêncio, aroma bom e chá no final. Descanso de verdade.", "Silence, lovely scents and tea at the end. Real rest.", "Silencio, buen aroma y té al final. Descanso de verdad."),
        T("Atendimento pontual e cuidadoso do começo ao fim.", "Punctual, caring service from start to finish.", "Atención puntual y cuidadosa de principio a fin."),
        T("Corte do jeito que pedi e ainda ganhei um café.", "Cut exactly how I asked, plus a free coffee.", "Corte tal como lo pedí y encima un café."),
        T("Depois da trilha, foi exatamente o que o corpo pedia.", "After the hike, it was exactly what my body needed.", "Después del sendero, fue justo lo que el cuerpo pedía."),
        T("Ambiente limpo, toalhas quentes e música baixinha.", "Spotless space, warm towels and soft music.", "Ambiente limpio, toallas calientes y música suave."),
    ],
    trabalho: [
        T("Sala silenciosa e internet que não caiu nenhuma vez. Fechei o contrato ali.", "Quiet room and internet that never dropped. I closed the deal right there.", "Sala silenciosa e internet que no se cayó ni una vez. Cerré el contrato ahí."),
        T("Recepção atenciosa com meus convidados e café bom à vontade.", "Attentive reception for my guests and good coffee all day.", "Recepción atenta con mis invitados y buen café sin límite."),
    ],
    transporte: [
        T("Motorista pontual, carro limpo e me deixou no horário da reunião.", "Punctual driver, clean car and got me to my meeting on time.", "Chofer puntual, auto limpio y me dejó a tiempo para la reunión."),
        T("Estava me esperando com a placa no desembarque, mesmo com o voo atrasado.", "Waiting with a name sign at arrivals, even with my flight delayed.", "Me esperaba con el cartel en llegadas, aunque el vuelo se atrasó."),
    ],
    cultura: [
        T("Aprendi a história da cidade de um jeito que a escola não ensinou.", "I learned the town's history in a way school never taught me.", "Aprendí la historia de la ciudad como la escuela no me enseñó."),
        T("Saí com uma peça feita por mim e um sorriso enorme.", "I left with a piece I made myself and a huge smile.", "Salí con una pieza hecha por mí y una sonrisa enorme."),
        T("O artesão explica cada passo com uma paciência rara.", "The artisan explains every step with rare patience.", "El artesano explica cada paso con una paciencia rara."),
        T("Acervo pequeno e precioso, com guia apaixonado.", "A small, precious collection with a passionate guide.", "Acervo pequeño y precioso, con un guía apasionado."),
        T("Programa perfeito para um dia nublado.", "The perfect plan for a cloudy day.", "El plan perfecto para un día nublado."),
    ],
    hospedagem: [
        T("Silêncio, cheiro de mato e café passado na hora. Descanso de verdade.", "Silence, the smell of the woods and fresh coffee. Real rest.", "Silencio, olor a monte y café recién colado. Descanso de verdad."),
        T("Café da manhã farto, com frutas do quintal e bolo quente.", "A generous breakfast with garden fruit and warm cake.", "Desayuno abundante, con frutas del huerto y pastel caliente."),
        T("Nosso cachorro foi recebido com tigela de água e caminha.", "Our dog was welcomed with a water bowl and a little bed.", "Nuestro perro fue recibido con un bebedero y una camita."),
        T("A rede na varanda virou o lugar preferido da viagem.", "The hammock on the porch became our favourite spot of the trip.", "La hamaca del porche se volvió nuestro lugar favorito del viaje."),
        T("Quarto limpinho, cama ótima e chuveiro forte.", "Spotless room, great bed and a strong shower.", "Habitación impecable, cama excelente y buena ducha."),
        T("Os donos deram dicas de praias que nenhum guia mostra.", "The owners tipped us off to beaches no guidebook mentions.", "Los dueños nos dieron datos de playas que ninguna guía muestra."),
        T("Dormimos com o barulho do mar e acordamos com passarinho.", "We fell asleep to the sea and woke up to birdsong.", "Dormimos con el ruido del mar y despertamos con pajaritos."),
    ],
};

export const MEIO_TERMO: Txt[] = [
    T("Lugar bonito; a espera podia ser menor.", "Lovely place; the wait could be shorter.", "Lugar bonito; la espera podría ser menor."),
    T("Gostei, mas o preço podia estar mais claro.", "I liked it, but the prices could be clearer.", "Me gustó, pero el precio podría estar más claro."),
    T("Boa experiência. Num dia mais calmo deve ser ainda melhor.", "A good experience. On a quieter day it must be even better.", "Buena experiencia. En un día más tranquilo debe ser aún mejor."),
];

/** Conselhos: o TEXTO vai só para o dono. Na página aparece só a contagem. */
export const CONSELHOS: Txt[] = [
    T("A espera pela mesa foi longa; avisar antes ajudaria.", "The wait for a table was long; a heads-up would help.", "La espera fue larga; avisar antes ayudaría."),
    T("A música estava alta para conversar.", "The music was too loud to talk.", "La música estaba alta para conversar."),
    T("O ponto de encontro foi difícil de achar.", "The meeting point was hard to find.", "El punto de encuentro fue difícil de encontrar."),
];

/** Resposta pública do dono a um conselho, quando ele escolhe publicar. */
export const RESPOSTAS_DONO: Txt[] = [
    T("Ouvimos e mudamos: agora confirmamos a mesa por mensagem na hora.", "We listened and changed: we now confirm your table by message right away.", "Escuchamos y cambiamos: ahora confirmamos la mesa por mensaje al instante."),
    T("Obrigado pelo conselho! O ponto de encontro agora tem placa e foto no app.", "Thanks for the advice! The meeting point now has a sign and a photo in the app.", "¡Gracias por el consejo! El punto de encuentro ahora tiene cartel y foto en la app."),
    T("Separamos mesas mais calmas no fundo para quem quer conversar.", "We now keep quieter tables at the back for those who want to talk.", "Ahora reservamos mesas más tranquilas al fondo para quien quiere conversar."),
];

/* ───────────── Vida noturna (balada, bar com DJ) ─────────────
 * Lista à parte e gerada DEPOIS dos outros lugares, com semente própria:
 * assim os 50 lugares de antes continuam com os mesmos nomes e ids.
 */
export const SUBTIPOS_NOITE: SubtypeDef[] = [
    {
        key: "balada", category: "beber", regions: ["litoral", "interior"], count: 5,
        prefixes: ["Balada", "Clube"],
        photos: [], priceFrom: [40, 120], hours: ["23:00", "05:00"], slots: ["23:00", "00:30"],
        description: [
            T("Pista grande, DJ até o sol nascer e um terraço para respirar entre uma música e outra.", "A big dance floor, a DJ until sunrise and a terrace to catch your breath between songs.", "Pista grande, DJ hasta el amanecer y una terraza para respirar entre canción y canción."),
            T("Noite de house e música brasileira, com som bom e fila que anda rápido.", "A night of house and Brazilian music, with good sound and a line that moves fast.", "Noche de house y música brasileña, con buen sonido y una fila que avanza rápido."),
        ],
        menu: [
            { name: T("Entrada com lista", "Entry on the list", "Entrada con lista"), price: [40, 80] },
            { name: T("Camarote para 4", "VIP area for 4", "Reservado para 4"), price: [380, 680] },
            { name: T("Balde de cerveja", "Beer bucket", "Balde de cerveza"), price: [70, 110] },
        ],
        tags: [T("DJ até tarde", "DJ until late", "DJ hasta tarde"), T("Pista de dança", "Dance floor", "Pista de baile"), T("Aberto até de manhã", "Open until morning", "Abierto hasta la mañana")],
        now: [T("Nome na lista até as 23h30", "Name on the list until 11:30 pm", "Nombre en la lista hasta las 23:30"), T("Camarote livre no sábado", "VIP area free on Saturday", "Reservado libre el sábado")],
        detail: T("Nome na lista da porta", "Name on the door list", "Nombre en la lista de la puerta"), colors: ["#2A1F3D", "#7A3E9D", "#E9A23B"],
    },
    {
        key: "barDj", category: "beber", regions: ["litoral", "interior"], count: 4,
        prefixes: ["Bar", "Lounge"],
        photos: [], priceFrom: [35, 90], hours: ["20:00", "03:00"], slots: ["21:00", "22:30", "23:30"],
        description: [T("Bar com DJ, drinques bem feitos e uma pista pequena que enche depois da meia-noite.", "A bar with a DJ, well-made drinks and a small dance floor that fills up after midnight.", "Bar con DJ, tragos bien hechos y una pista pequeña que se llena después de medianoche.")],
        menu: [
            { name: T("Gim-tônica da casa", "House gin and tonic", "Gin tonic de la casa"), price: [34, 48] },
            { name: T("Drinque autoral", "Signature drink", "Trago de autor"), price: [36, 52] },
            { name: T("Petiscos para dividir", "Bites to share", "Picoteo para compartir"), price: [42, 68] },
        ],
        tags: [T("DJ", "DJ", "DJ"), T("Música ao vivo", "Live music", "Música en vivo"), T("Drinques autorais", "Signature drinks", "Tragos de autor")],
        now: [T("DJ a partir das 22h, mesa livre perto da pista", "DJ from 10 pm, table free near the floor", "DJ desde las 22 h, mesa libre cerca de la pista")],
        detail: T("Mesa perto da pista", "Table near the dance floor", "Mesa cerca de la pista"), colors: ["#2A1F3D", "#4FA3BC", "#E9A23B"],
    },
];

/** Nomes só da noite (não mexem no sorteio dos nomes de antes). */
export const NOMES_NOITE: string[] = [
    "Lua Cheia de Março", "Vagalume Azul", "Coruja Acordada", "Farol da Meia-Noite", "Estrela Cadente Leste",
    "Maré Alta Noturna", "Cigarra Elétrica", "Sereno da Madrugada", "Tambor de Areia", "Neon do Cais",
];

/** Nomes do complemento (lugares que faltavam em alguma região). Lista à parte: não mexe nos nomes de antes. */
export const NOMES_COMPLEMENTO: string[] = [
    "Guará Vermelho", "Mangue Manso", "Ostra Clara", "Caxeta Branca", "Boto Cinza", "Restinga Alta", "Canal do Mar Pequeno",
    "Pitangueira Velha", "Cerejeira do Mato", "Jabuticaba Preta", "Gralha Azul", "Pinheirinho Bravo", "Bambuzal Sereno", "Lago Espelhado",
];
