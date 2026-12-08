/**
 * 💡 Dicas novas do motor (GET /concierge/dicas): endereço, resposta e o "ja" para não repetir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caminhoDasDicas, dicasDoMotor, lembrarMostradas, MAX_JA } from "../services/concierge/dicas.ts";

test("endereço: cidade, região (cidade, litoral, serra, interior), n e ja", () => {
    assert.equal(caminhoDasDicas({ cidade: "São Paulo", regiao: "cidade", ja: ["a", "b"] }), "/concierge/dicas?cidade=S%C3%A3o%20Paulo&regiao=cidade&n=4&ja=a,b");
    assert.equal(caminhoDasDicas({ regiao: "serra" }), "/concierge/dicas?regiao=serra&n=4");
    assert.equal(caminhoDasDicas({}), "/concierge/dicas?n=4");
});

test("resposta: só dicas completas; en/es que faltam ficam em português", () => {
    const d = dicasDoMotor({
        dicas: [
            { id: "sp-1", title: { pt: "Picanha", en: "Steak", es: "" }, ask: { pt: "Quero picanha", en: "I want steak", es: "Quiero picanha" } },
            { id: "x", title: { pt: "" }, ask: { pt: "nada" } },
            null,
        ],
    });
    assert.equal(d.length, 1);
    assert.equal(d[0].title.es, "Picanha");
    assert.deepEqual(dicasDoMotor({}), []);
    assert.deepEqual(dicasDoMotor(null), []);
});

test("ja: junta sem repetir e guarda só os últimos", () => {
    assert.deepEqual(lembrarMostradas(["a", "b"], ["b", "c"]), ["a", "b", "c"]);
    const muitos = Array.from({ length: MAX_JA + 5 }, (_, i) => `d${i}`);
    assert.equal(lembrarMostradas([], muitos).length, MAX_JA);
});
