import { test } from "node:test";
import assert from "node:assert/strict";
import { comPrazo, PRAZO_POSICAO_MS } from "../services/perto.ts";

test("posição que nunca chega: desiste no prazo (não fica esperando para sempre)", async () => {
    const nunca = new Promise(() => {});
    assert.equal(await comPrazo(nunca, 20), null);
});

test("posição que chega a tempo: usa ela", async () => {
    assert.deepEqual(await comPrazo(Promise.resolve({ lat: -22.357, lng: -47.384 }), 1000), { lat: -22.357, lng: -47.384 });
});

test("erro do celular passa adiante (para tentar o próximo jeito)", async () => {
    await assert.rejects(comPrazo(Promise.reject(new Error("sem gps")), 1000));
});

test("o prazo é curto o bastante para a tela não travar", () => {
    assert.ok(PRAZO_POSICAO_MS > 0 && PRAZO_POSICAO_MS <= 15_000);
});
