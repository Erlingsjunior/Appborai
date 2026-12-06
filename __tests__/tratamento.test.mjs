/**
 * 🛎️ Tratamento escolhido e fala de chegada do sino. Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { falaDeChegada, tratamentoDaResposta, vocativo } from "../services/concierge/tratamento.ts";

const sino = (l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).sino;

test("sem escolha, a fala fica neutra; nunca adivinha pelo nome", () => {
    const pt = sino("pt-BR");
    assert.equal(vocativo(null, pt.palavras, "Ana Souza"), "");
    assert.equal(vocativo("", pt.palavras, "Ana Souza"), "");
    assert.equal(falaDeChegada(["Me chamou{trat}?"], vocativo(null, pt.palavras, "Ana")), "Me chamou?");
});

test("com escolha: senhor, milady ou o primeiro nome", () => {
    const pt = sino("pt-BR");
    assert.equal(falaDeChegada(["A seu dispor{trat}."], vocativo("milady", pt.palavras)), "A seu dispor, milady.");
    assert.equal(vocativo("nome", pt.palavras, "Ana Souza"), ", Ana");
    assert.equal(vocativo("nome", pt.palavras, ""), "");
    assert.equal(vocativo("senhor", sino("en").palavras), ", sir");
});

test("as três línguas têm 10 falas com {trat} e os 5 chips", () => {
    for (const l of ["pt-BR", "en", "es"]) {
        const s = sino(l);
        assert.equal(s.chegada.length, 10, l);
        for (const f of s.chegada) assert.ok(f.includes("{trat}"), `${l}: ${f}`);
        assert.equal(Object.keys(s.rotulos).length, 5, l);
    }
});

test("o chip tocado vira o tratamento guardado", () => {
    const pt = sino("pt-BR");
    assert.equal(tratamentoDaResposta("Milady", pt.rotulos), "milady");
    assert.equal(tratamentoDaResposta(" pelo meu nome ", pt.rotulos), "nome");
    assert.equal(tratamentoDaResposta("Quero jantar", pt.rotulos), null);
});

test("o sorteio sempre cai numa fala da lista", () => {
    const falas = ["a{trat}", "b{trat}", "c{trat}"];
    assert.equal(falaDeChegada(falas, "", 0), "a");
    assert.equal(falaDeChegada(falas, "", 0.9999), "c");
    assert.equal(falaDeChegada(falas, "", 1), "c");
});
