/**
 * 🛎️ Pedido aberto do Erling: "quero comer picanha no almoço, nadar em uma piscina e jantar em um pub".
 * O concierge simulado (o que responde quando o motor não responde) precisa:
 *  - perguntar a cidade quando o dia tem várias etapas e nenhuma cidade;
 *  - montar uma etapa para cada desejo (almoço, piscina, jantar no pub), com horário certo.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mockConcierge, planoDasEscolhas, horarioPerto } from "../services/concierge/mockConcierge.ts";

const base = { conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP" };
const PEDIDO = "quero comer picanha no almoço, nadar em uma piscina e jantar em um pub";

test("sem cidade, o concierge pergunta onde antes de montar", async () => {
    const r = await mockConcierge.send({ ...base, text: PEDIDO, history: [] });
    const m = r.messages[0];
    assert.match(m.text, /onde/i);
    assert.ok(m.quickReplies.length >= 2);
    assert.ok(!m.options);
});

test("respondida a cidade: uma etapa por desejo, almoço perto do meio-dia e jantar à noite", async () => {
    const r1 = await mockConcierge.send({ ...base, text: PEDIDO, history: [] });
    const pergunta = r1.messages[0];
    const history = [{ id: "v1", role: "viajante", text: PEDIDO, at: 1 }, pergunta];
    const cidade = pergunta.quickReplies[0];
    const r2 = await mockConcierge.send({ ...base, text: cidade, history });
    const m = r2.messages[0];
    const grupos = [...new Set(m.options.map((o) => o.group))];
    assert.deepEqual(grupos, ["Almoço · Churrasco", "Piscina", "Jantar · Pub"]);
    const almoco = m.options.filter((o) => o.group === "Almoço · Churrasco");
    assert.ok(almoco.every((o) => o.category === "comer" && o.time && o.time >= "11:30" && o.time <= "14:00"), JSON.stringify(almoco.map((o) => o.time)));
    const piscina = m.options.filter((o) => o.group === "Piscina");
    assert.ok(piscina.length && piscina.every((o) => ["hospedagem", "bemestar"].includes(o.category)));
    const pub = m.options.filter((o) => o.group === "Jantar · Pub");
    assert.ok(pub.every((o) => o.category === "beber"));
    assert.ok(pub.every((o) => o.time && o.time >= "18:00"), JSON.stringify(pub.map((o) => o.time)));

    // Reservando os escolhidos, cada um sai no horário do seu cartão.
    const lugares = [almoco[0], piscina[0], pub[0]].map((o) => ({ id: o.placeId }));
    const { catalogo } = await import("../services/catalogo.ts");
    const conversa = [...history, { id: "v2", role: "viajante", text: cidade, at: 2 }, m];
    const plano = planoDasEscolhas(conversa, conversa.length - 1, lugares.map((x) => catalogo.place(x.id)), "pt-BR");
    const hora = Object.fromEntries(plano.items.map((i) => [i.placeId, i.time]));
    assert.equal(hora[almoco[0].placeId], almoco[0].time);
    assert.equal(hora[pub[0].placeId], pub[0].time);
});

test("\"tanto faz\" também monta, sem perguntar de novo", async () => {
    const r1 = await mockConcierge.send({ ...base, text: PEDIDO, history: [] });
    const pergunta = r1.messages[0];
    const tanto = pergunta.quickReplies[pergunta.quickReplies.length - 1];
    const r2 = await mockConcierge.send({ ...base, text: tanto, history: [{ id: "v1", role: "viajante", text: PEDIDO, at: 1 }, pergunta] });
    assert.ok(r2.messages[0].options.length >= 3);
});

test("com a cidade no pedido, não pergunta; pedido simples também não", async () => {
    const r = await mockConcierge.send({ ...base, text: PEDIDO + " em São Paulo", history: [] });
    assert.ok(r.messages[0].options?.length);
    const s = await mockConcierge.send({ ...base, text: "Jantar a dois hoje. Algo calmo.", history: [] });
    assert.ok(!/onde\?/i.test(s.messages[0].text));
});

test("horário: o mais perto do que a pessoa quer, entre os do lugar", () => {
    assert.equal(horarioPerto(["12:00", "12:30", "20:00"], "12:30"), "12:30");
    assert.equal(horarioPerto(["19:30", "20:30", "21:00"], "20:00"), "19:30");
    assert.equal(horarioPerto([], "12:30"), undefined);
});
