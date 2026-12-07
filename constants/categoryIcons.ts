import type { Ionicons } from "@expo/vector-icons";
import type { Category } from "@/types/borai";

/** Ícone de cada atividade: aparece nos atalhos e no lugar da foto enquanto ela não chega. */
export const CATEGORY_ICON: Record<Category, keyof typeof Ionicons.glyphMap> = {
    comer: "restaurant-outline",
    beber: "wine-outline",
    experiencias: "body-outline",
    passeios: "boat-outline",
    bemestar: "leaf-outline",
    cultura: "color-palette-outline",
    hospedagem: "bed-outline",
    trabalho: "briefcase-outline",
    transporte: "car-outline",
};
