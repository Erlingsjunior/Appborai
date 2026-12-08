/**
 * 🚐 Transporte: "Como chegar" no panorama do concierge simulado e os tipos novos no formato do motor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mockConcierge } from "../services/concierge/mockConcierge.ts";
import { categoriaDe } from "../services/motor/formato.ts";

const base = { conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP", history: [] };

test("pedido com traslado do aeroporto ganha a etapa Como chegar", async () => {
    const r = await mockConcierge.send({ ...base, text: "em São Paulo quero traslado do aeroporto, almoçar picanha e um pub à noite" });
    const grupos = [...new Set(r.messages[0].options.map((o) => o.group))];
    assert.equal(grupos[0], "Como chegar");
    assert.equal(r.messages[0].options[0].placeId, "sp-translado-guara-executivo");
});

test("alugar carro traz primeiro o aluguel de carro", async () => {
    const r = await mockConcierge.send({ ...base, text: "em São Paulo preciso alugar um carro e jantar num japonês" });
    assert.equal(r.messages[0].options[0].placeId, "sp-aluguel-carro-rodas-do-ipiranga");
});

test("tipos de transporte do motor caem na categoria transporte", () => {
    for (const s of ["translado", "motorista", "van", "aluguelCarro", "travessia"]) assert.equal(categoriaDe("prestador", s), "transporte");
    assert.equal(categoriaDe(undefined, undefined, "transporte"), "transporte");
});

import { subtipoDoApp, lugarDoMotor } from "../services/motor/formato.ts";

test("nomes de transporte do motor viram as chaves do app", () => {
    assert.equal(subtipoDoApp("traslado-aeroporto"), "translado");
    assert.equal(subtipoDoApp("transfer-intermunicipal"), "transfer");
    assert.equal(subtipoDoApp("motorista-particular"), "motorista");
    assert.equal(subtipoDoApp("van-turismo"), "van");
    assert.equal(subtipoDoApp("aluguel-carro"), "aluguelCarro");
    assert.equal(subtipoDoApp("barco-lancha"), "travessia");
    assert.equal(subtipoDoApp("buggy"), "buggy");
    assert.equal(subtipoDoApp("pub"), "pub");
    assert.equal(categoriaDe(undefined, "barco-lancha"), "transporte");
    const p = lugarDoMotor({ id: "x", nome: "Lancha Azul", subtipo: "barco-lancha" });
    assert.equal(p.subtype, "travessia");
    assert.equal(p.category, "transporte");
});

import { limparOpcoes, agruparOpcoes } from "../services/concierge/opcoes.ts";

test("opção do motor traz o tipo e a ordem das etapas é a do motor", () => {
    const raw = [
        { group: "Como chegar", placeId: "a", name: "Traslado Sol", category: "transporte", subtype: "traslado-aeroporto" },
        { group: "Onde ficar", placeId: "b", name: "Hotel Lua", category: "hospedagem" },
    ];
    const ops = limparOpcoes(raw, () => true);
    assert.equal(ops[0].subtype, "translado");
    assert.equal(ops[1].subtype, undefined);
    assert.deepEqual(agruparOpcoes(ops).map((g) => g.group), ["Como chegar", "Onde ficar"]);
});
