import type { Trajeto } from "@/services/concierge";

type T = (k: string, v?: Record<string, string | number>) => string;

/** "cerca de 12 min a pé" (estimado) ou "12 min a pé"; com `de`: "cerca de 12 min a pé desde Faria Lima". */
export function textoTrajeto(tr: Trajeto, t: T, comDe = false): string {
    const base = t(tr.meio === "a pé" ? "trajeto.pe" : "trajeto.carro", { n: tr.minutos });
    const quanto = tr.estimado === false ? base : t("trajeto.cercaDe", { t: base });
    return comDe && tr.de ? t("trajeto.desde", { t: quanto, de: tr.de }) : quanto;
}
