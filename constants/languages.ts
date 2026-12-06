export const LANGUAGES = ["pt-BR", "en", "es"] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = "pt-BR";

export const LANGUAGE_LABEL: Record<Language, string> = {
    "pt-BR": "Português",
    en: "English",
    es: "Español",
};

/** "pt-PT", "pt" → pt-BR · "en-US" → en · "es-AR" → es · resto → pt-BR */
export function pickLanguage(tag: string | undefined | null): Language {
    const base = (tag ?? "").toLowerCase().split("-")[0];
    if (base === "en") return "en";
    if (base === "es") return "es";
    return DEFAULT_LANGUAGE;
}
