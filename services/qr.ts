/**
 * 🔳 QR do Boraí colado nos negócios (adesivo, placa): https://appborai.com/q/XXXX-XXXX-XX.
 * O app abre borai://q/<código> e o mesmo endereço do site (App Link do Android).
 * O motor responde GET /q/:codigo (sem login) com a situação: ativo, virgem, pausado ou desconhecido.
 * Arquivo puro (sem React Native), coberto por __tests__/qr.test.mjs.
 */
import type { Cupom } from "@/types/borai";

/** XXXX-XXXX-XX: letras e números, maiúsculos. */
const FORMATO = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{2}$/;

export function codigoValido(c: unknown): c is string {
    return typeof c === "string" && FORMATO.test(c);
}

/** O código de um texto lido ou de um link (borai://q/…, https://appborai.com/q/…, ou o código sozinho). */
export function codigoDoQr(texto: unknown): string | null {
    if (typeof texto !== "string") return null;
    const t = texto.trim();
    const m = t.match(/^(?:borai:\/\/q\/|https?:\/\/(?:www\.)?appborai\.com\/q\/)?([A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{2})\/?(?:[?#].*)?$/);
    if (!m) return null;
    const c = m[1].toUpperCase();
    return codigoValido(c) ? c : null;
}

export type SituacaoQr = "ativo" | "virgem" | "pausado" | "desconhecido";

export type RespostaQr = {
    situacao: SituacaoQr;
    lugar?: { id: string; nome?: string };
    desconto?: { id?: string; titulo: string };
    /** virgem: página para quem tem um negócio (vem do motor; só endereço do appborai.com) */
    convite?: string;
};

/** Convite para virar parceiro, quando o motor não mandar. */
export const CONVITE_PADRAO = "https://appborai.com/parceiro";

/** Lê a resposta de GET /q/:codigo com cuidado: o que não fizer sentido vira "desconhecido". */
export function lerRespostaQr(r: unknown): RespostaQr {
    const o = (r ?? {}) as { convite?: unknown; situacao?: unknown; lugar?: { id?: unknown; nome?: unknown }; desconto?: { id?: unknown; titulo?: unknown } };
    const situacao = (["ativo", "virgem", "pausado", "desconhecido"] as const).find((s) => s === o.situacao) ?? "desconhecido";
    if (situacao === "virgem") return { situacao, convite: typeof o.convite === "string" && /^https:\/\/(www\.)?appborai\.com\//.test(o.convite) ? o.convite : CONVITE_PADRAO };
    if (situacao !== "ativo") return { situacao };
    const id = typeof o.lugar?.id === "string" && o.lugar.id.trim() ? o.lugar.id.trim() : "";
    if (!id) return { situacao: "desconhecido" };
    const titulo = typeof o.desconto?.titulo === "string" ? o.desconto.titulo.trim() : "";
    return {
        situacao,
        lugar: { id, ...(typeof o.lugar?.nome === "string" ? { nome: o.lugar.nome } : {}) },
        ...(titulo ? { desconto: { titulo, ...(typeof o.desconto?.id === "string" ? { id: o.desconto.id } : {}) } } : {}),
    };
}

export type ErroGuardarQr = "proprio" | "semDesconto" | "usado" | "login" | "rede";

/** Status de POST /viajante/qr/:codigo/guardar → o aviso para a pessoa. */
export function erroDoGuardarQr(status: number): ErroGuardarQr {
    if (status === 400) return "proprio";
    if (status === 404) return "semDesconto";
    if (status === 409) return "usado";
    if (status === 401 || status === 403) return "login";
    return "rede";
}

/** Na reserva: o cupom valendo daquele lugar (o parceiro aplica na chegada). */
export function cupomDoLugar(cupons: Pick<Cupom, "lugarId" | "situacao" | "validoAte" | "desconto">[], lugarId: string) {
    return cupons.filter((c) => c.lugarId === lugarId && c.situacao === "valido").sort((a, b) => a.validoAte.localeCompare(b.validoAte))[0];
}

/** Só caminhos do próprio app voltam depois do login (nada de endereço de fora). */
export function voltaSegura(v: unknown): string | null {
    return typeof v === "string" && /^\/q\/[A-Z0-9-]{12}$/.test(v) ? v : null;
}
