/**
 * 🌍 useI18n — tradução reativa (igual à Tagged).
 *   const { t } = useI18n();  <Text>{t("entrada.entrar")}</Text>
 */
import { useI18nStore } from "@/stores/i18nStore";
import { t as translate, tList } from "@/services/i18nService";

export function useI18n() {
    useI18nStore((s) => s.tick);
    const language = useI18nStore((s) => s.language);
    const setLanguage = useI18nStore((s) => s.setLanguage);
    return {
        t: (key: string, vars?: Record<string, string | number>) => translate(key, vars),
        tList,
        language,
        setLanguage,
    };
}
