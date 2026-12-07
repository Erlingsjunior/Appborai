/**
 * 🏷️ Descontos dos parceiros inventados da demonstração, no mesmo formato do motor.
 * Saem do id do lugar por uma conta fixa (sem o faker): o mesmo lugar tem sempre os mesmos descontos.
 * O título é texto simples, como o negócio escreveria (o motor não traduz).
 */
import type { Category, Desconto, Place } from "@/types/borai";
import { hashDe } from "./pagina";

const TIPO_VENDA: Record<Category, string> = {
    comer: "restaurante",
    beber: "restaurante",
    hospedagem: "hospedagem",
    passeios: "passeio",
    experiencias: "passeio",
    bemestar: "servico",
    cultura: "loja",
    trabalho: "servico",
    transporte: "servico",
};

const NA_CASA: Record<Category, string> = {
    comer: "em toda a conta",
    beber: "em toda a conta",
    hospedagem: "na diária",
    passeios: "em qualquer passeio",
    experiencias: "em qualquer vivência",
    bemestar: "em qualquer sessão",
    cultura: "em toda a loja",
    trabalho: "em qualquer reserva",
    transporte: "em qualquer trecho",
};

/** Último dia do mês que vem (a demonstração nunca mostra desconto já vencido). */
function fimDoMesQueVem(agora: Date): string {
    const d = new Date(agora.getFullYear(), agora.getMonth() + 2, 0);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function descontosDemo(place: Place, agora: Date = new Date()): Desconto[] {
    const h = hashDe(`${place.id}:desconto`);
    // Mais ou menos 3 em cada 5 lugares têm desconto.
    if (h % 5 >= 3) return [];
    const lista: Desconto[] = [];
    const validoAte = h % 2 ? null : fimDoMesQueVem(agora);
    const tipoVenda = TIPO_VENDA[place.category];
    const item = place.menu.length ? place.menu[h % place.menu.length] : undefined;
    if (item && item.price >= 20) {
        const emReais = item.price >= 40;
        const valor = emReais ? Math.max(5, Math.round((item.price * 0.15) / 5) * 5) : h % 3 ? 10 : 15;
        const final = emReais ? item.price - valor : Math.round(item.price * (1 - valor / 100) * 100) / 100;
        lista.push({
            id: `${place.id}-d1`,
            titulo: emReais ? `R$ ${valor} off: ${item.name.pt}` : `${valor}% off: ${item.name.pt}`,
            alvo: "item",
            item: { nome: item.name.pt, precoBRL: item.price },
            tipo: emReais ? "valor" : "percentual",
            valor,
            validoAte,
            ativo: true,
            tipoVenda,
            precoComDescontoBRL: final,
        });
    }
    if (!lista.length || h % 3 === 0) {
        const pct = h % 4 ? 10 : 15;
        lista.push({
            id: `${place.id}-d2`,
            titulo: `${pct}% ${NA_CASA[place.category]}`,
            alvo: "loja",
            tipo: "percentual",
            valor: pct,
            validoAte: h % 3 === 0 ? null : validoAte,
            ativo: true,
            tipoVenda,
            precoComDescontoBRL: null,
        });
    }
    return lista;
}
