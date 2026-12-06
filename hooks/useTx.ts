import type { Txt } from "@/types/borai";
import { useI18n } from "@/hooks/useI18n";

/** Escolhe o idioma certo de um texto { pt, en, es }. */
export function useTx() {
    const { language } = useI18n();
    const k = language === "en" ? "en" : language === "es" ? "es" : "pt";
    return (txt: Txt | undefined) => (txt ? txt[k] || txt.pt : "");
}

export function money(value: number, language: string) {
    return value.toLocaleString(language, { style: "currency", currency: "BRL", maximumFractionDigits: value % 1 ? 2 : 0 });
}
