// 🎨 Tema do Boraí — "Maré clara".
// Mesma ESTRUTURA de chaves do tema da Tagged (constants/Theme.ts de lá:
// colors / spacing / borderRadius, com chrome e track), para que um dia
// dê para trocar a cor sem mexer em nenhuma tela.
// Regra da casa: a cor manda pouco, a tela descansa. O Maré só aparece onde
// há uma decisão (botão, aba ativa, nota). O Sol só em estrelas, celebração
// e no selo "visita comprovada".

export const lightMare = {
    colors: {
        primary: "#0A6E8C", // Maré
        primaryDark: "#08566E", // Maré funda
        primarySoft: "#E6F2F6", // Maré clara (balão do concierge, etiqueta)
        primaryMist: "#F2F8FA", // Maré névoa (destaques grandes, raro)
        sun: "#E9A23B", // Sol: estrelas, celebração, visita comprovada
        sunSoft: "#FDF3E3",
        background: "#F6F6F3",
        surface: "#FFFFFF",
        card: "#FFFFFF",
        text: {
            primary: "#16191C",
            secondary: "#5F6469",
            disabled: "#B5B9BD",
            light: "#FFFFFF",
            accent: "#0A6E8C",
        },
        border: "#E6E5E0",
        success: "#23784A",
        error: "#C0533A",
        warning: "#E9A23B",
        chrome: {
            bg: "#FFFFFF",
            text: "#16191C",
            textDim: "#5F6469",
            border: "#E6E5E0",
            avatarRing: "#0A6E8C",
            chip: "#F1F1EE",
            hairline: "#E6E5E0",
            chipActive: "#0A6E8C",
            chipActiveText: "#FFFFFF",
            accent: "#0A6E8C",
        },
        track: {
            bg: "#EEEEEA",
            border: "#E6E5E0",
            thumb: "#FFFFFF",
            thumbText: "#16191C",
            sheen: "#FFFFFF",
            well: "#E2E2DD",
            text: "#5F6469",
        },
        shadow: "rgba(0, 0, 0, 0.04)",
        shadowDark: "rgba(0, 0, 0, 0.10)",
    },
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
    // Um degrau mais redondo que a Tagged, pra ficar macio.
    borderRadius: { xs: 3, sm: 6, md: 12, lg: 16, xl: 22, full: 999 },
    font: {
        brand: "Poppins_800ExtraBold",
        title: "Poppins_600SemiBold",
        medium: "Poppins_500Medium",
    },
    size: { screenTitle: 26, cardTitle: 17, body: 15, support: 13, tag: 12 },
};

export type Theme = typeof lightMare;
export const theme = lightMare;
