import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { desenhoDeQr, destinoDaApresentacao, TOTAL_TELAS } from "../services/apresentacao.ts";

const lingua = (l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).apresentacao;

test("apresentação: as 6 telas têm todos os textos em pt, en e es", () => {
    for (const l of ["pt-BR", "en", "es"]) {
        const a = lingua(l);
        assert.equal(a.telas.length, TOTAL_TELAS, l);
        for (const tela of a.telas) for (const k of ["selo", "titulo", "texto", "lado"]) assert.ok(tela[k]?.trim(), `${l}: ${k}`);
        for (const k of ["pular", "proximo", "comecar", "outroLado", "verDeNovo"]) assert.ok(a[k]?.trim(), `${l}: ${k}`);
        assert.equal(a.mock.etapas.length, 6, l);
        assert.equal(a.mock.resto.length, 3, l);
    }
});

test("QR de ilustração: cantos fixos, mesmo texto dá o mesmo desenho", () => {
    const q = desenhoDeQr("Pousada Maré Mansa");
    assert.equal(q.length, 21);
    assert.ok(q[0][0] && q[0][6] && q[6][0] && q[3][3]); // quadrado do canto
    assert.equal(q[1][1], false);
    assert.deepEqual(q, desenhoDeQr("Pousada Maré Mansa"));
    assert.notDeepEqual(q, desenhoDeQr("Bistrô Lua Cheia"));
});

test("depois da apresentação: do perfil volta; na primeira abertura vai à entrada ou ao início", () => {
    assert.equal(destinoDaApresentacao(true, true), "voltar");
    assert.equal(destinoDaApresentacao(false, false), "/entrada");
    assert.equal(destinoDaApresentacao(false, true), "/inicio");
});
