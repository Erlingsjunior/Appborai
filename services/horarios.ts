/**
 * 🕐 Horários para escolher na reserva. Parceiro que ainda não publicou horários não deixa a pessoa sem opção:
 * hospedagem oferece horários de chegada; o resto, horários comuns do dia. O lugar confirma ou sugere outro.
 * Arquivo puro (sem React Native), coberto por __tests__/tipoDoLugar.test.mjs.
 */
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const CHEGADA_HOSPEDAGEM = ["14:00", "15:00", "16:00", "18:00", "20:00"];
export const HORARIOS_COMUNS = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "20:30"];

export function horariosParaReservar(p: { slots?: string[]; category?: string }): string[] {
    const proprios = (p.slots ?? []).filter((s) => HHMM.test(s));
    if (proprios.length) return proprios;
    return p.category === "hospedagem" ? CHEGADA_HOSPEDAGEM : HORARIOS_COMUNS;
}

/** A reserva só sai com um horário de verdade ("HH:MM"). */
export const horarioValido = (s: unknown): s is string => typeof s === "string" && HHMM.test(s);
