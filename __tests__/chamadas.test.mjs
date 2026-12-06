/**
 * 📣 Chamadas por assunto: o número é contado do catálogo, e cada chamada tem texto nas 3 línguas.
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAMADAS, chamada, chamadasComLugares } from "../services/chamadas.ts";

const T = (pt) => ({ pt, en: pt, es: pt });
const lugar = (category, slots, tags = []) => ({ category, slots, tags: tags.map(T) });

const catalogo = [
    lugar("beber", ["19:00"], ["Música ao vivo"]),
    lugar("beber", ["17:00"], ["Cerveja da casa"]),
    lugar("comer", ["19:30", "20:30"]),
    lugar("comer", ["12:00", "13:00"]),
    lugar("cultura", ["10:00"]),
    lugar("passeios", ["08:30", "10:00"]),
    lugar("passeios", ["13:00"]),
    lugar("bemestar", ["10:00"]),
    lugar("hospedagem", []),
];

const conta = (key) => chamadasComLugares(catalogo).find((x) => x.chamada.key === key)?.n ?? 0;

test("cada chamada conta só os lugares certos", () => {
    assert.equal(conta("vagaAgora"), 8);
    assert.equal(conta("barMusica"), 1);
    assert.equal(conta("jantarHoje"), 1);
    assert.equal(conta("culturaAberta"), 1);
    assert.equal(conta("passeioCedo"), 1);
    assert.equal(conta("bemEstarLivre"), 1);
});

test("chamada sem lugar não aparece (nunca '0 lugares')", () => {
    const so = chamadasComLugares([lugar("comer", ["20:00"])]);
    assert.deepEqual(so.map((x) => x.chamada.key).sort(), ["jantarHoje", "vagaAgora"]);
    assert.ok(so.every((x) => x.n > 0));
    assert.deepEqual(chamadasComLugares([]), []);
});

test("chave desconhecida da URL é ignorada", () => {
    assert.equal(chamada("qualquer"), undefined);
    assert.equal(chamada(undefined), undefined);
    assert.equal(chamada("vagaAgora")?.key, "vagaAgora");
});

test("todas as chamadas têm texto em pt, en e es", () => {
    for (const lang of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${lang}.json`, import.meta.url), "utf8"));
        for (const c of CHAMADAS) assert.ok(j.chamadas?.[c.key], `${lang} sem chamadas.${c.key}`);
        assert.ok(j.explorar.lugaresN.includes("{n}"));
        assert.ok(j.inicio.ver);
        for (const k of ["editar", "verTagged", "visitante", "semLogin"]) assert.ok(j.perfil[k], `${lang} sem perfil.${k}`);
    }
});
