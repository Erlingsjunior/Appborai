import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CICLO_ICONE_MS, FRASES_ESPERA, ICONES_ESPERA, temaDaEspera, TROCA_FRASE_MS } from "../services/concierge/espera.ts";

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
    assert.equal(temaDaEspera("marcar um jantar"), "cidade", "'mar' só no começo da palavra");
    assert.equal(temaDaEspera("reunião com cliente e jantar de negócios"), "negocios");
    assert.equal(temaDaEspera("business meeting downtown"), "negocios");
    assert.equal(temaDaEspera("Fim de semana romântico em Ilhabela"), "praia", "praias conhecidas pelo nome");
});

test("espera: ícones em ciclo começando no sino, e as frases de efeito nos 3 idiomas", () => {
    assert.equal(ICONES_ESPERA[0], "sino");
    assert.deepEqual(ICONES_ESPERA.slice(0, 3), ["sino", "acordo", "dinheiro"], "sino, aperto de mãos e dinheiro, nessa ordem");
    assert.ok(TROCA_FRASE_MS >= 2000 && TROCA_FRASE_MS <= 3000, "troca a cada 2 ou 3 segundos");
    assert.ok(CICLO_ICONE_MS >= 1200 && CICLO_ICONE_MS <= 3200);
    assert.ok(FRASES_ESPERA >= 13);
    for (const l of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
        const fr = j.concierge.espera.frases;
        assert.equal(Object.keys(fr).length, FRASES_ESPERA, l);
        for (let k = 1; k <= FRASES_ESPERA; k++) assert.ok(fr[`f${k}`]?.trim(), `${l} f${k}`);
        assert.ok(j.concierge.espera.calmo?.trim());
    }
});
