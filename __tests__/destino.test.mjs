/**
 * 🧭 Base da busca: cidade ou país. Litoral, Serra e Interior valem perto da cidade (no mesmo país)
 * ou dentro do país; sem base, Cidade é qualquer cidade grande.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { destinoDe, nomeDaCidade, noDestino, paisDoLugar } from "../services/cidades.ts";

const sp = { city: "São Paulo", region: "cidade" };
const ubatuba = { city: "Ubatuba", region: "litoral" };
const campos = { city: "Campos do Jordão", region: "serra" };
const ny = { city: "Nova York", region: "cidade" };

test("escolher país vira destino só de país, com nome no idioma", () => {
    const d = destinoDe("Portugal");
    assert.deepEqual(d, { cidade: "", pais: "Portugal", codigoPais: "PT", soPais: true });
    assert.equal(nomeDaCidade(d, "en"), "Portugal");
    assert.equal(nomeDaCidade(destinoDe("EUA"), "en"), "United States");
    assert.equal(destinoDe("NYC").cidade, "Nova York");
});

test("sem base: Cidade = qualquer cidade grande; Litoral = todo o litoral", () => {
    assert.equal(noDestino(sp, null, "cidade"), true);
    assert.equal(noDestino(ny, null, "cidade"), true);
    assert.equal(noDestino(ubatuba, null, "cidade"), false);
    assert.equal(noDestino(ubatuba, null, "litoral"), true);
    assert.equal(noDestino(ubatuba, null, ""), true);
});

test("cidade escolhida: Cidade é a própria; Litoral e Serra perto dela (mesmo país)", () => {
    const d = destinoDe("São Paulo");
    assert.equal(noDestino(sp, d, "cidade"), true);
    assert.equal(noDestino(ny, d, "cidade"), false);
    assert.equal(noDestino(ubatuba, d, "litoral"), true);
    assert.equal(noDestino(campos, d, "litoral"), false);
    assert.equal(noDestino(campos, d, "serra"), true);
    assert.equal(noDestino(ny, d, ""), false);
});

test("país escolhido: só lugares daquele país", () => {
    assert.equal(paisDoLugar("Ubatuba"), "BR");
    assert.equal(paisDoLugar("Nova York"), "US");
    assert.equal(noDestino(ubatuba, destinoDe("Brasil"), "litoral"), true);
    assert.equal(noDestino(ny, destinoDe("Brasil"), "cidade"), false);
    assert.equal(noDestino(ny, destinoDe("Estados Unidos"), "cidade"), true);
    assert.equal(noDestino(ubatuba, destinoDe("Portugal"), ""), false);
});
