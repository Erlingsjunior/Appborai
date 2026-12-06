/**
 * 🎯 Corte pelo ponto de foco (testes vindos da Tagged v1.8.1, mais os casos do Boraí).
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_FOCUS, focusCropLayout } from "../components/UI/focusCrop.ts";
import { FOTOS_MEDIDAS } from "../demo/fotosMedidas.ts";

const perto = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test("cobre o espaço todo (sem borda vazia)", () => {
    const r = focusCropLayout(450, 280, 1600, 2844, { x: 0.5, y: 0.5 });
    perto(r.width, 450);
    perto(r.height, 799.875);
    assert.equal(r.left, 0);
    assert.ok(r.top <= 0);
    assert.ok(r.top + r.height >= 280);
});

test("rosto a 25% da altura fica no meio do card", () => {
    const r = focusCropLayout(450, 280, 1600, 2844, { x: 0.5, y: 0.25 });
    perto(r.top + 0.25 * r.height, 140);
    assert.ok(r.top + 0.18 * r.height > 0);
});

test("foco na borda não deixa faixa vazia", () => {
    assert.equal(focusCropLayout(450, 280, 1600, 2844, { x: 0.5, y: 0 }).top, 0);
    const base = focusCropLayout(450, 280, 1600, 2844, { x: 0.5, y: 1 });
    perto(base.top + base.height, 280);
});

test("foto deitada larga: corta nas laterais seguindo o x", () => {
    const r = focusCropLayout(450, 280, 4000, 1000, { x: 0.6, y: 0.5 });
    perto(r.height, 280);
    assert.ok(r.left < 0);
    perto(r.left + 0.6 * r.width, 225);
});

test("sem foco usa o terço de cima; valor inválido vira o padrão", () => {
    assert.deepEqual(DEFAULT_FOCUS, { x: 0.5, y: 0.3 });
    assert.deepEqual(
        focusCropLayout(450, 280, 1600, 2844, { x: NaN, y: NaN }),
        focusCropLayout(450, 280, 1600, 2844, DEFAULT_FOCUS),
    );
});

test("Boraí: paisagem no cartão largo (341×150) com foco embaixo mostra o assunto, não o céu", () => {
    const foco = { x: 0.5, y: 0.6 };
    const r = focusCropLayout(341, 150, 1080, 720, foco);
    perto(r.top + foco.y * r.height, 75, 0.5); // o assunto fica no meio do cartão
    assert.ok(r.top < 0); // cortou céu em cima
});

test("Boraí: toda foto do catálogo cobre os cartões com pelo menos 2x de pixels na largura", () => {
    // cartões do app: largo (341), carrossel (220), galeria (375)
    for (const [k, [w, h]] of Object.entries(FOTOS_MEDIDAS)) {
        for (const [cw, ch] of [[341, 150], [220, 120], [375, 280]]) {
            const escala = Math.max(cw / w, ch / h);
            assert.ok(escala <= 0.5, `${k} ficaria ampliada no cartão ${cw}×${ch} (escala ${escala.toFixed(2)})`);
        }
    }
});

test("Boraí: toda foto do catálogo tem medida e foco marcado à mão, dentro de 0..1", async () => {
    const { FOTOS_FOCO } = await import("../demo/fotosFoco.ts");
    for (const k of Object.keys(FOTOS_MEDIDAS)) {
        const f = FOTOS_FOCO[k];
        assert.ok(f, `${k} sem foco`);
        assert.ok(f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1, `${k} foco fora de 0..1`);
    }
});
