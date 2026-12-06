/**
 * 🌍 i18nService — mesmo desenho da Tagged (receita do Prumo, sem biblioteca).
 *  - Dicionários JSON por idioma (i18n/*.json)
 *  - `t(chave)` devolve o texto; cadeia: idioma atual → pt-BR → a própria chave
 * Telas usam via hooks/useI18n.ts (re-renderiza ao trocar o idioma).
 */
import { DEFAULT_LANGUAGE, type Language } from "@/constants/languages";
import ptBR from "@/i18n/pt-BR.json";
import en from "@/i18n/en.json";
import es from "@/i18n/es.json";

type Tree = Record<string, unknown>;

const TRANSLATIONS: Record<Language, Tree> = {
    "pt-BR": ptBR as Tree,
    en: en as Tree,
    es: es as Tree,
};

let currentLanguage: Language = DEFAULT_LANGUAGE;

export function setLanguage(lang: Language): void {
    currentLanguage = lang;
}

export function getLanguage(): Language {
    return currentLanguage;
}

export function t(key: string, vars?: Record<string, string | number>): string {
    const out = resolve(TRANSLATIONS[currentLanguage], key) ?? resolve(TRANSLATIONS[DEFAULT_LANGUAGE], key) ?? key;
    return vars ? interpolate(out, vars) : out;
}

/** Lista de textos (ex.: etiquetas de celebração). */
export function tList(key: string): string[] {
    const v = resolveAny(TRANSLATIONS[currentLanguage], key) ?? resolveAny(TRANSLATIONS[DEFAULT_LANGUAGE], key);
    return Array.isArray(v) ? (v as string[]) : [];
}

function resolveAny(tree: Tree, key: string): unknown {
    let cur: unknown = tree;
    for (const p of key.split(".")) {
        if (typeof cur !== "object" || cur === null) return undefined;
        cur = (cur as Tree)[p];
    }
    return cur;
}

function resolve(tree: Tree, key: string): string | undefined {
    const v = resolveAny(tree, key);
    return typeof v === "string" ? v : undefined;
}

function interpolate(s: string, vars: Record<string, string | number>): string {
    return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
