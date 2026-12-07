/**
 * 🏷️ Desconto com QR, lado do viajante: guardar, validade, código curto e o que o concierge oferece.
 * Sem internet e sem o motor. Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CURTO_ALFABETO, descontoDisponivel, gerarCurto, guardarNaCarteira, melhorDesconto, precoComDesconto, situacaoHoje, validadeDoCupom } from "../services/descontos.ts";
import { descontosDemo } from "../demo/descontos.ts";
import { catalogo } from "../services/catalogo.ts";
import { mockConcierge } from "../services/concierge/mockConcierge.ts";

const HOJE = new Date(2026, 11, 7, 10, 0); // 07/12/2026
const D = (x = {}) => ({ id: "d1", titulo: "R$ 15 off: Canga", alvo: "item", item: { nome: "Canga", precoBRL: 89 }, tipo: "valor", valor: 15, validoAte: null, ativo: true, tipoVenda: "loja", precoComDescontoBRL: null, ...x });
const LUGAR = { id: "atelie", name: "Ateliê Maré" };

test("código curto: 6 letras e números, sem 0/O nem 1/I/L", () => {
    for (const proibida of ["0", "O", "1", "I", "L"]) assert.ok(!CURTO_ALFABETO.includes(proibida), proibida);
    for (let i = 0; i < 200; i++) assert.match(gerarCurto(), /^[A-HJKMNP-Z2-9]{6}$/);
});

test("validade: 7 dias, ou a data da loja se vier antes", () => {
    assert.equal(validadeDoCupom(D(), HOJE), "2026-12-14");
    assert.equal(validadeDoCupom(D({ validoAte: "2026-12-10" }), HOJE), "2026-12-10");
    assert.equal(validadeDoCupom(D({ validoAte: "2027-01-31" }), HOJE), "2026-12-14");
});

test("preço com desconto: em reais e em porcentagem", () => {
    assert.equal(precoComDesconto(D()), 74);
    assert.equal(precoComDesconto(D({ tipo: "percentual", valor: 10 })), 80.1);
    assert.equal(precoComDesconto(D({ alvo: "loja", item: undefined, tipo: "percentual", valor: 10 })), null);
    assert.equal(precoComDesconto(D({ precoComDescontoBRL: 70 })), 70, "o que o motor manda vale mais");
});

test("guardar: novo, de novo (o mesmo cupom), já usado (409) e pausado ou vencido (404)", () => {
    const primeiro = guardarNaCarteira([], D(), LUGAR, HOJE);
    assert.equal(primeiro.resultado.novo, true);
    const cupom = primeiro.resultado.cupom;
    assert.equal(cupom.situacao, "valido");
    assert.equal(cupom.validoAte, "2026-12-14");
    assert.equal(cupom.lugarNome, "Ateliê Maré");
    assert.ok(cupom.codigo.includes(cupom.curto));

    const segundo = guardarNaCarteira(primeiro.cupons, D(), LUGAR, HOJE);
    assert.equal(segundo.resultado.novo, false);
    assert.equal(segundo.resultado.cupom.id, cupom.id);
    assert.equal(segundo.cupons.length, 1);

    const usado = [{ ...cupom, usadoEm: "2026-12-08T15:00:00.000Z", situacao: "usado" }];
    assert.deepEqual(guardarNaCarteira(usado, D(), LUGAR, HOJE).resultado, { erro: "usado" });

    assert.deepEqual(guardarNaCarteira([], D({ ativo: false }), LUGAR, HOJE).resultado, { erro: "indisponivel" });
    assert.deepEqual(guardarNaCarteira([], D({ validoAte: "2026-12-06" }), LUGAR, HOJE).resultado, { erro: "indisponivel" });
    assert.equal(descontoDisponivel(D({ validoAte: "2026-12-07" }), HOJE), true, "vale até o fim do último dia");
});

test("situação do cupom: valendo até o último dia, depois vencido; usado é usado", () => {
    assert.equal(situacaoHoje({ usadoEm: null, validoAte: "2026-12-07" }, HOJE), "valido");
    assert.equal(situacaoHoje({ usadoEm: null, validoAte: "2026-12-06" }, HOJE), "vencido");
    assert.equal(situacaoHoje({ usadoEm: "2026-12-05T10:00:00Z", validoAte: "2026-12-14" }, HOJE), "usado");
});

test("melhor desconto: o que economiza mais, só entre os que ainda valem", () => {
    const pouco = D({ id: "a", valor: 5 });
    const muito = D({ id: "b", valor: 20 });
    const pausado = D({ id: "c", valor: 50, ativo: false });
    assert.equal(melhorDesconto([pouco, muito, pausado], HOJE).id, "b");
    assert.equal(melhorDesconto([pausado], HOJE), undefined);
    // regra combinada com o concierge: reais de economia primeiro; sem preço, o maior percentual; empate, o que vence antes
    const loja15 = D({ id: "l15", alvo: "loja", item: undefined, tipo: "percentual", valor: 15 });
    const loja10 = D({ id: "l10", alvo: "loja", item: undefined, tipo: "percentual", valor: 10 });
    assert.equal(melhorDesconto([loja15, pouco], HOJE).id, "a", "com preço para comparar, ganha a economia em reais");
    assert.equal(melhorDesconto([loja10, loja15], HOJE).id, "l15");
    const tarde = D({ id: "t", valor: 20, validoAte: "2027-01-31" });
    const cedo = D({ id: "e", valor: 20, validoAte: "2026-12-20" });
    assert.equal(melhorDesconto([muito, tarde, cedo], HOJE).id, "e", "empate: o que vence primeiro");
});

test("demonstração: muitos lugares com desconto, sempre os mesmos, no formato do motor", () => {
    const lugares = catalogo.places();
    const com = lugares.filter((p) => descontosDemo(p, HOJE).length);
    assert.ok(com.length >= lugares.length / 3, `${com.length} de ${lugares.length}`);
    for (const p of lugares) {
        const a = descontosDemo(p, HOJE);
        assert.deepEqual(a, descontosDemo(p, HOJE));
        for (const d of a) {
            assert.ok(d.titulo.trim() && !/undefined|NaN/.test(d.titulo), d.titulo);
            assert.ok(["item", "loja"].includes(d.alvo) && ["percentual", "valor"].includes(d.tipo));
            assert.ok(d.valor > 0);
            if (d.alvo === "item") assert.ok(d.item && d.precoComDescontoBRL > 0 && d.precoComDescontoBRL < d.item.precoBRL, d.titulo);
            assert.ok(d.validoAte === null || d.validoAte >= "2026-12-07");
            assert.ok(descontoDisponivel(d, HOJE));
        }
    }
});

test("concierge: a opção traz o melhor desconto do lugar, com o mesmo id de guardar", async () => {
    const r = await mockConcierge.send({ conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP", text: "Quero um fim de semana em Ubatuba com jantar romântico. Somos 2.", history: [] });
    const opcoes = r.messages[0].options ?? [];
    assert.ok(opcoes.length);
    for (const o of opcoes) {
        const lista = catalogo.descontos(catalogo.place(o.placeId));
        if (!lista.length) assert.equal(o.desconto, undefined);
        else assert.equal(o.desconto.id, melhorDesconto(lista, new Date()).id);
    }
});

test("textos do desconto existem em pt, en e es, com as mesmas chaves", () => {
    const pt = JSON.parse(readFileSync(new URL("../i18n/pt-BR.json", import.meta.url), "utf8")).descontos;
    for (const l of ["en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).descontos;
        assert.deepEqual(Object.keys(j), Object.keys(pt), l);
        for (const k of Object.keys(pt)) assert.ok(j[k].trim(), `${l}: ${k}`);
    }
});
