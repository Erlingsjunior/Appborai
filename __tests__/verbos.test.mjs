/**
 * ✨ Verbo que troca no título do Início. Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dividirPergunta, proximoVerbo } from "../services/verbos.ts";

const ler = (l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).inicio;

test("a pergunta se divide no lugar do verbo", () => {
    assert.deepEqual(dividirPergunta("Já decidiu o que vai {verbo} hoje?"), { antes: "Já decidiu o que vai", depois: "hoje?" });
    assert.deepEqual(dividirPergunta("Sem verbo"), { antes: "Sem verbo", depois: "" });
});

test("depois do último verbo volta ao primeiro", () => {
    assert.equal(proximoVerbo(0, 8), 1);
    assert.equal(proximoVerbo(7, 8), 0);
    assert.equal(proximoVerbo(0, 0), 0);
});

test("pt começa em conhecer e termina em reservar; as três línguas têm {verbo} e 8 verbos", () => {
    assert.equal(ler("pt-BR").verbos[0], "conhecer");
    assert.equal(ler("pt-BR").verbos.at(-1), "reservar");
    for (const l of ["pt-BR", "en", "es"]) {
        assert.ok(ler(l).pergunta.includes("{verbo}"), l);
        assert.equal(ler(l).verbos.length, 8, l);
    }
});
