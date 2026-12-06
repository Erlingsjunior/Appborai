/**
 * 🃏 Concierge simulado: pedido → cartões por etapa → escolhas → plano. Sem internet.
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mockConcierge, fraseEscolha } from "../services/concierge/mockConcierge.ts";
import { agruparOpcoes } from "../services/concierge/opcoes.ts";

const base = { conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP" };

test("pedido de viagem: até 3 cartões por etapa, sem plano; escolhendo tudo, vem o plano", async () => {
    const history = [];
    const ir = async (text) => {
        const r = await mockConcierge.send({ ...base, text, history: [...history] });
        history.push({ id: String(history.length), role: "viajante", text, at: 1 }, ...r.messages);
        return r.messages[0];
    };
    const m = await ir("Quero um fim de semana em Ubatuba com jantar romântico");
    assert.ok(m.options?.length, "veio com opções");
    assert.equal(m.plan, undefined);
    const etapas = agruparOpcoes(m.options);
    assert.ok(etapas.length >= 2);
    for (const e of etapas) assert.ok(e.items.length >= 1 && e.items.length <= 3);
    for (const o of m.options) assert.ok(o.reason && o.inside, "cada cartão diz por que e como é lá dentro");

    let r;
    for (const e of etapas) r = await ir(fraseEscolha(e.items[0]));
    assert.deepEqual(
        r.plan.items.map((i) => i.placeId),
        etapas.map((e) => e.items[0].placeId),
    );
});
