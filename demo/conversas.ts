/** 🎭 Conversas prontas da demonstração: pedidos de um toque que o concierge responde com lugares inventados. */
import type { DemoConversation } from "@/types/borai";

export const CONVERSAS_PRONTAS: DemoConversation[] = [
    {
        id: "jantar-surf",
        title: { pt: "Jantar caiçara e surf", en: "Seafood dinner and surf", es: "Cena caiçara y surf" },
        ask: {
            pt: "Quero um jantar caiçara hoje e aula de surf amanhã cedo. Somos dois.",
            en: "I'd like a seafood dinner tonight and a surf lesson early tomorrow. There are two of us.",
            es: "Quiero una cena de mariscos hoy y clase de surf mañana temprano. Somos dos.",
        },
    },
    {
        id: "serra",
        title: { pt: "Fim de semana na serra", en: "Weekend in the mountains", es: "Fin de semana en la sierra" },
        ask: {
            pt: "Fim de semana na serra: uma pousada com lareira e uma trilha com mirante.",
            en: "A weekend in the mountains: an inn with a fireplace and a hike to a lookout.",
            es: "Fin de semana en la sierra: una posada con chimenea y un sendero con mirador.",
        },
    },
    {
        id: "rafting",
        title: { pt: "Rafting e cerveja", en: "Rafting and beer", es: "Rafting y cerveza" },
        ask: {
            pt: "Rafting de dia e uma cervejaria artesanal à noite.",
            en: "Rafting during the day and a craft brewery at night.",
            es: "Rafting de día y una cervecería artesanal por la noche.",
        },
    },
    {
        id: "spa",
        title: { pt: "Dia de spa", en: "Spa day", es: "Día de spa" },
        ask: {
            pt: "Um dia de spa com massagem, só para descansar.",
            en: "A spa day with a massage, just to rest.",
            es: "Un día de spa con masaje, solo para descansar.",
        },
    },
    {
        id: "barco",
        title: { pt: "Passeio de barco", en: "Boat trip", es: "Paseo en barco" },
        ask: {
            pt: "Passeio de barco pelas ilhas e um bar pé na areia no fim da tarde.",
            en: "A boat trip around the islands and a beach bar at sunset.",
            es: "Paseo en barco por las islas y un bar en la arena al atardecer.",
        },
    },
    {
        id: "escalada",
        title: { pt: "Escalada para iniciantes", en: "Climbing for beginners", es: "Escalada para principiantes" },
        ask: {
            pt: "Nunca escalei. Quero uma escalada com guia e depois um café com lareira.",
            en: "I've never climbed. I'd like a guided climb and then a café with a fireplace.",
            es: "Nunca escalé. Quiero una escalada con guía y después un café con chimenea.",
        },
    },
];
