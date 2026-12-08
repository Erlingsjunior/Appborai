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

test("Início: cada faixa de tema tem várias opções, de tipos variados, e o Ver todos abre o mesmo tema", async () => {
    const { catalogo } = await import("../services/catalogo.ts");
    const { TEMAS_INICIO, lugaresDoTema, chamada, chamadasComLugares, MIN_FAIXA } = await import("../services/chamadas.ts");
    const places = catalogo.places();
    for (const key of TEMAS_INICIO) {
        const faixa = lugaresDoTema(places, key);
        assert.ok(faixa.length >= MIN_FAIXA + 2, `${key}: ${faixa.length}`);
        assert.ok(new Set(faixa.map((p) => p.subtype)).size >= 3, `${key} sem variedade`);
        // tudo o que a faixa mostra aparece no Explorar filtrado pelo tema
        assert.ok(faixa.every(chamada(key).filtro));
    }
    // temas não enchem a fileira de chamadas do Explorar
    assert.ok(chamadasComLugares(places).every((x) => !x.chamada.tema));
    // nada de hospedagem nem trabalho em "Essa noite" e "Para agora"
    assert.ok(lugaresDoTema(places, "temaNoite").every((p) => p.category === "comer" || p.category === "beber"));
    assert.ok(lugaresDoTema(places, "temaAgora").every((p) => !["hospedagem", "trabalho", "transporte"].includes(p.category)));
});

test("Início: faixas de tema têm título e frase em pt, en e es", async () => {
    const { TEMAS_INICIO } = await import("../services/chamadas.ts");
    for (const l of ["pt-BR", "en", "es"]) {
        const j = (await import(`../i18n/${l}.json`, { with: { type: "json" } })).default;
        for (const k of TEMAS_INICIO) {
            assert.ok(j.inicio.temas[k]?.titulo && j.inicio.temas[k]?.dica, `${l} ${k}`);
            assert.ok(j.chamadas[k], `${l} chamadas.${k}`);
        }
    }
});
