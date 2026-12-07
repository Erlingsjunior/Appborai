/**
 * 🏷️ Desconto com QR, lado do viajante: guardar, saber se ainda vale e escolher o melhor.
 *
 * No motor, quem decide é `POST /viajante/descontos/:id/guardar` (validade, código assinado, uma vez por viajante).
 * Aqui fica a mesma regra para a demonstração funcionar sem internet, e as contas que as telas usam.
 * Sem React aqui: roda nos testes com o Node puro.
 */
import type { Cupom, Desconto } from "@/types/borai";

/** Sem 0/O e 1/I/L, para ninguém confundir ao digitar no caixa. */
export const CURTO_ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CURTO_TAMANHO = 6;
/** O cupom guardado vale 7 dias, ou até a data da loja, o que vier primeiro. */
export const VALIDADE_DIAS = 7;

export function gerarCurto(aleatorio: () => number = Math.random): string {
    let s = "";
    for (let i = 0; i < CURTO_TAMANHO; i++) s += CURTO_ALFABETO[Math.floor(aleatorio() * CURTO_ALFABETO.length)];
    return s;
}

/** AAAA-MM-DD no fuso de quem está usando o app. */
export function diaDe(d: Date): string {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2026-12-14" → Date local (sem pular de dia por causa do fuso). */
export function dataDoDia(dia: string): Date {
    const [a, m, d] = dia.split("-").map(Number);
    return new Date(a, m - 1, d);
}

export function validadeDoCupom(desconto: Desconto, agora: Date): string {
    const limite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + VALIDADE_DIAS);
    const sete = diaDe(limite);
    return desconto.validoAte && desconto.validoAte < sete ? desconto.validoAte : sete;
}

/** O desconto ainda pode ser guardado? (o motor responde 404 quando está pausado ou vencido) */
export function descontoDisponivel(d: Desconto, agora: Date): boolean {
    return d.ativo && (!d.validoAte || d.validoAte >= diaDe(agora));
}

/** A situação do cupom hoje: usado, vencido ou valendo. */
export function situacaoHoje(c: Pick<Cupom, "usadoEm" | "validoAte">, agora: Date): Cupom["situacao"] {
    if (c.usadoEm) return "usado";
    return c.validoAte < diaDe(agora) ? "vencido" : "valido";
}

/** Preço final do item com o desconto, quando o desconto é de um item só. */
export function precoComDesconto(d: Desconto): number | null {
    if (d.precoComDescontoBRL != null) return d.precoComDescontoBRL;
    if (d.alvo !== "item" || !d.item) return null;
    const p = d.item.precoBRL;
    return Math.max(0, Math.round((d.tipo === "valor" ? p - d.valor : p * (1 - d.valor / 100)) * 100) / 100);
}

/** Quantos reais o viajante economiza, quando dá para saber (desconto de um item com preço). */
function economiaEmReais(d: Desconto): number | null {
    const final = precoComDesconto(d);
    return d.item && final != null ? d.item.precoBRL - final : null;
}

/**
 * O melhor desconto para o viajante, entre os que ainda podem ser guardados. É o que o concierge oferece.
 * A mesma regra do concierge no motor: mais reais de economia; sem preço para comparar, o maior percentual;
 * empatou, o que vence primeiro (sem data fica por último).
 */
export function melhorDesconto(lista: Desconto[], agora: Date): Desconto | undefined {
    const ativos = lista.filter((d) => descontoDisponivel(d, agora));
    const comPreco = ativos.filter((d) => economiaEmReais(d) != null);
    const grupo = comPreco.length ? comPreco : ativos.filter((d) => d.tipo === "percentual");
    const nota = (d: Desconto) => (comPreco.length ? economiaEmReais(d)! : d.valor);
    const vence = (d: Desconto) => d.validoAte ?? "9999-12-31";
    return [...(grupo.length ? grupo : ativos)].sort((a, b) => nota(b) - nota(a) || vence(a).localeCompare(vence(b)))[0];
}

export type ResultadoGuardar = { cupom: Cupom; novo: boolean } | { erro: "usado" | "indisponivel" | "rede" };

/**
 * A mesma regra do motor, para a demonstração:
 * já guardou → o mesmo cupom; já usou → "usado" (409); pausado ou vencido → "indisponivel" (404).
 */
export function guardarNaCarteira(
    cupons: Cupom[],
    desconto: Desconto,
    lugar: { id: string; name: string },
    agora: Date,
    aleatorio: () => number = Math.random,
): { cupons: Cupom[]; resultado: ResultadoGuardar } {
    const ja = cupons.find((c) => c.descontoId === desconto.id);
    if (ja?.usadoEm) return { cupons, resultado: { erro: "usado" } };
    if (ja && situacaoHoje(ja, agora) === "valido") return { cupons, resultado: { cupom: ja, novo: false } };
    if (!descontoDisponivel(desconto, agora)) return { cupons, resultado: { erro: "indisponivel" } };
    const curto = gerarCurto(aleatorio);
    const id = `cp-${agora.getTime().toString(36)}-${curto.toLowerCase()}`;
    const cupom: Cupom = {
        id,
        descontoId: desconto.id,
        lugarId: lugar.id,
        lugarNome: lugar.name,
        desconto,
        guardadoEm: agora.toISOString(),
        validoAte: validadeDoCupom(desconto, agora),
        usadoEm: null,
        situacao: "valido",
        // Na demonstração o código não é assinado: quem assina de verdade é o motor.
        codigo: `borai:desconto:${id}:${curto}`,
        curto,
    };
    return { cupons: [cupom, ...cupons.filter((c) => c.descontoId !== desconto.id)], resultado: { cupom, novo: true } };
}
