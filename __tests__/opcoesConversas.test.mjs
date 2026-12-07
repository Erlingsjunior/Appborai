/**
 * 🃏 Cartões de opção do concierge e 💬 lista de conversas (partes puras).
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparOpcoes, escolhas, limparOpcoes, ultimaComOpcoes, MAX_POR_ETAPA, MAX_OPCOES } from "../services/concierge/opcoes.ts";
import { novaConversa, separarConversas, tituloDaConversa } from "../services/concierge/conversas.ts";

const op = (group, placeId, extra = {}) => ({ group, placeId, name: `Lugar ${placeId}`, city: "Ubatuba", rating: 4.8, reason: "Vista do mar", inside: "Varanda", ...extra });
const existe = (id) => !id.startsWith("inventado");
const frase = (o) => `Escolho o ${o.name} para ${o.group}`;

test("limparOpcoes: só lugares conhecidos, no máximo 3 por etapa e 15 no total", () => {
    const raw = [
        ...["a", "b", "c", "d"].map((id) => op("Onde ficar", id)),
        op("Onde ficar", "inventado-1"),
        op("Onde ficar", "a"), // repetido
        ...["e", "f", "g"].map((id) => op("Jantar", id)),
        ...["h", "i", "j"].map((id) => op("Passeio", id)),
        ...["k", "l"].map((id) => op("Noite", id)),
        { group: "Sem nome", placeId: "z" },
        null,
    ];
    const r = limparOpcoes(raw, existe);
    assert.equal(r.filter((o) => o.group === "Onde ficar").length, MAX_POR_ETAPA);
    assert.ok(r.length <= MAX_OPCOES);
    assert.ok(!r.some((o) => o.placeId.startsWith("inventado")));
    assert.ok(!r.some((o) => o.group === "Sem nome"));
    assert.deepEqual(limparOpcoes("lixo", existe), []);
});

test("limparOpcoes: preço zerado ou estranho some; números em texto viram número", () => {
    const [a, b] = limparOpcoes([op("X", "a", { priceFrom: 0 }), op("X", "b", { priceFrom: "320", rating: "4.9" })], existe);
    assert.equal("priceFrom" in a, false);
    assert.equal(b.priceFrom, 320);
    assert.equal(b.rating, 4.9);
});

test("agruparOpcoes mantém a ordem das etapas", () => {
    const g = agruparOpcoes([op("Onde ficar", "a"), op("Jantar", "b"), op("Onde ficar", "c")]);
    assert.deepEqual(g.map((x) => x.group), ["Onde ficar", "Jantar"]);
    assert.deepEqual(g[0].items.map((o) => o.placeId), ["a", "c"]);
});

test("escolhas: a última escolha de cada etapa vale; texto solto não conta", () => {
    const options = [op("Onde ficar", "a"), op("Onde ficar", "b"), op("Jantar", "c")];
    const msgs = [
        { id: "1", role: "viajante", text: "fim de semana em Ubatuba", at: 1 },
        { id: "2", role: "concierge", text: "Veja as opções", at: 2, options },
        { id: "3", role: "viajante", text: frase(options[0]), at: 3 },
        { id: "4", role: "viajante", text: "hmm", at: 4 },
        { id: "5", role: "viajante", text: frase(options[1]), at: 5 },
    ];
    assert.equal(ultimaComOpcoes(msgs), 1);
    assert.deepEqual(escolhas(msgs, 1, frase), { "Onde ficar": "b" });
    msgs.push({ id: "6", role: "viajante", text: frase(options[2]), at: 6 });
    assert.deepEqual(escolhas(msgs, 1, frase), { "Onde ficar": "b", Jantar: "c" });
    assert.equal(ultimaComOpcoes([{ id: "x", role: "concierge", text: "oi", at: 1 }]), -1);
});

test("título da conversa: o do plano, senão a primeira frase (curta)", () => {
    const bv = { id: "b", role: "concierge", text: "Oi!", at: 1 };
    assert.equal(tituloDaConversa([bv], "Conversa"), "Conversa");
    assert.equal(tituloDaConversa([bv, { id: "v", role: "viajante", text: "Jantar a dois hoje. Algo calmo.", at: 2 }], "Conversa"), "Jantar a dois hoje.");
    const longo = "Quero um fim de semana inteiro na serra com trilha, cachoeira e comida boa";
    const t = tituloDaConversa([{ id: "v", role: "viajante", text: longo, at: 2 }], "Conversa");
    assert.ok(t.length <= 48 && t.endsWith("…"));
    const comPlano = [{ id: "v", role: "viajante", text: "x", at: 1 }, { id: "p", role: "concierge", text: "plano", at: 2, plan: { title: "Noite em Ubatuba", people: 2, items: [] } }];
    assert.equal(tituloDaConversa(comPlano, "Conversa"), "Noite em Ubatuba");
});

test("separarConversas: só conversas com pedido, mais novas primeiro, arquivadas à parte", () => {
    const bv = { id: "b", role: "concierge", text: "Oi", at: 1 };
    const pedido = { id: "v", role: "viajante", text: "oi", at: 2 };
    const vazia = novaConversa(bv, "Conversa", 10);
    const velha = { ...novaConversa(bv, "Conversa", 20), messages: [bv, pedido], updatedAt: 20 };
    const nova = { ...novaConversa(bv, "Conversa", 30), messages: [bv, pedido], updatedAt: 30 };
    const arq = { ...novaConversa(bv, "Conversa", 40), messages: [bv, pedido], updatedAt: 40, archived: true };
    const { ativas, arquivadas } = separarConversas([vazia, velha, arq, nova]);
    assert.deepEqual(ativas.map((c) => c.id), [nova.id, velha.id]);
    assert.deepEqual(arquivadas.map((c) => c.id), [arq.id]);
    assert.notEqual(vazia.id, velha.id);
});
