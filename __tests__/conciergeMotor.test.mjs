/**
 * 🛟 Concierge de verdade com volta para o simulado. Sem internet: o motor é simulado aqui.
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { conciergeComVolta, limparRespostaDoMotor } from "../services/concierge/comVolta.ts";

const existe = (id) => ["quiosque-ceu-de-agosto", "balada-vagalume-azul"].includes(id);
const pedido = { conversationId: "c", travellerId: "erling", language: "pt-BR", city: "SP", text: "balada com música", history: [] };
const simulado = { name: "simulado", send: async () => ({ messages: [{ id: "s1", role: "concierge", text: "resposta simulada", at: 1 }] }) };
const motorQue = (fn) => ({ name: "botai", send: fn });

test("motor respondeu: usa a resposta dele e marca como motor (o selo Demonstração some)", async () => {
    const c = conciergeComVolta(motorQue(async () => ({ messages: [{ id: "m1", role: "concierge", text: "Tem a Balada Vagalume Azul", at: 2 }] })), simulado, existe);
    const r = await c.send(pedido);
    assert.equal(r.messages[0].text, "Tem a Balada Vagalume Azul");
    assert.equal(r.messages[0].source, "motor");
});

test("motor fora do ar: o simulado responde, sem erro", async () => {
    const c = conciergeComVolta(motorQue(async () => { throw new Error("túnel caiu"); }), simulado, existe);
    const r = await c.send(pedido);
    assert.equal(r.messages[0].text, "resposta simulada");
    assert.equal(r.messages[0].source, "simulado");
});

test("motor mandou algo estranho: o simulado responde", async () => {
    for (const lixo of [null, {}, { messages: "x" }, { messages: [] }, { messages: [{ text: "   " }] }, "<html>502</html>"]) {
        const c = conciergeComVolta(motorQue(async () => lixo), simulado, existe);
        assert.equal((await c.send(pedido)).messages[0].source, "simulado", JSON.stringify(lixo));
    }
});

test("plano só com lugares que o app conhece; plano vazio some, o texto fica", () => {
    const r = limparRespostaDoMotor(
        { messages: [{ text: "Plano", plan: { title: "Noite", people: 4, items: [
            { placeId: "balada-vagalume-azul", label: "Pista", time: "23:00", dayLabel: "sábado", dayKey: "data" },
            { placeId: "lugar-inventado", label: "?", time: "01:00", dayLabel: "sábado", dayKey: "data" },
        ] } }] },
        existe,
    );
    assert.deepEqual(r.messages[0].plan.items.map((i) => i.placeId), ["balada-vagalume-azul"]);
    assert.equal(r.messages[0].plan.people, 4);
    const so = limparRespostaDoMotor({ messages: [{ text: "Não achei", plan: { title: "x", people: 2, items: [{ placeId: "nada" }] } }] }, existe);
    assert.equal(so.messages[0].plan, undefined);
    assert.equal(so.messages[0].text, "Não achei");
});

test("no máximo 3 respostas prontas, e só texto", () => {
    const r = limparRespostaDoMotor({ messages: [{ text: "Quantas pessoas?", quickReplies: ["2", "", 4, "3", "4", "5"] }] }, existe);
    assert.deepEqual(r.messages[0].quickReplies, ["2", "3", "4"]);
});
