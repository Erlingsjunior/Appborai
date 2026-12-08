import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cenaNoCiclo, CENAS_ESPERA, temaDaEspera, TEMAS_ESPERA } from "../services/concierge/espera.ts";

test("espera: o cenário vem do pedido; sem pista, da régua; sem nada, cidade", () => {
    assert.equal(temaDaEspera("quero um fim de semana na praia com surf"), "praia");
    assert.equal(temaDaEspera("Chalé com lareira na serra"), "serra");
    assert.equal(temaDaEspera("cachoeira e fazenda no interior"), "interior");
    assert.equal(temaDaEspera("picanha no almoço, piscina e um pub"), "cidade");
    assert.equal(temaDaEspera("jantar a dois", "litoral"), "praia");
    assert.equal(temaDaEspera("jantar a dois", "serra"), "serra");
    assert.equal(temaDaEspera("beach day in Ubatuba"), "praia");
    assert.equal(temaDaEspera("primeiro a trilha, depois a praia"), "interior", "o que aparece primeiro no pedido manda");
    assert.equal(temaDaEspera(undefined), "cidade");
    assert.equal(temaDaEspera("marcar uma reunião"), "cidade", "'mar' só no começo da palavra");
});

test("espera: 4 cenas no ciclo, e cada uma tem frase nos 3 idiomas e nos 4 cenários", () => {
    assert.deepEqual([0, 0.1, 0.25, 0.5, 0.9, 1.05].map(cenaNoCiclo), [0, 0, 1, 2, 3, 0]);
    for (const l of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
        for (const tema of TEMAS_ESPERA) for (const c of CENAS_ESPERA) assert.ok(j.concierge.espera[tema]?.[c.chave]?.trim(), `${l} ${tema} ${c.chave}`);
    }
});
