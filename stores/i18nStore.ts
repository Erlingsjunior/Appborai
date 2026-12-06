import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { pickLanguage, type Language, LANGUAGES } from "@/constants/languages";
import { setLanguage as setServiceLanguage } from "@/services/i18nService";

const KEY = "borai_language";

type I18nState = {
    language: Language;
    tick: number;
    setLanguage: (lang: Language) => void;
    hydrate: () => Promise<void>;
};

const initial = pickLanguage(getLocales()[0]?.languageTag);
setServiceLanguage(initial);

export const useI18nStore = create<I18nState>((set) => ({
    language: initial,
    tick: 0,
    setLanguage: (language) => {
        setServiceLanguage(language);
        set((s) => ({ language, tick: s.tick + 1 }));
        AsyncStorage.setItem(KEY, language).catch(() => {});
    },
    hydrate: async () => {
        try {
            const saved = (await AsyncStorage.getItem(KEY)) as Language | null;
            if (saved && (LANGUAGES as readonly string[]).includes(saved)) {
                setServiceLanguage(saved);
                set((s) => ({ language: saved, tick: s.tick + 1 }));
            }
        } catch {
            // sem armazenamento (aba anônima): segue com o idioma do aparelho
        }
    },
}));
