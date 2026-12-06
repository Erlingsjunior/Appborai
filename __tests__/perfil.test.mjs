/**
 * 👤 Perfil: a pessoa logada é sempre ela mesma, e o próprio perfil nunca tem "Seguir".
 * Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { acoesDoPerfil, arrobaDoEmail, nomeDoEmail, perfilDaPessoa } from "../services/perfil.ts";

test("perfil da pessoa logada NUNCA tem botão Seguir", () => {
    const acoes = acoesDoPerfil("erling", "erling");
    assert.ok(!acoes.includes("seguir"), `veio ${acoes}`);
    assert.deepEqual(acoes, ["editar", "verTagged"]);
});

test("Seguir só aparece no perfil de outro viajante", () => {
    assert.ok(acoesDoPerfil("erling", "v12").includes("seguir"));
    assert.ok(acoesDoPerfil(null, "v12").includes("seguir"));
});

test("a tela do perfil monta os botões só por acoesDoPerfil (sem Seguir solto)", () => {
    const tela = readFileSync(new URL("../app/(tabs)/perfil.tsx", import.meta.url), "utf8");
    assert.match(tela, /acoesDoPerfil\(user\?\.uid, me\.id\)/);
    assert.match(tela, /acoes\.map\(/);
    // "Seguir" só pode existir dentro da tabela BOTAO, que acoesDoPerfil decide se mostra.
    assert.equal((tela.match(/perfil\.seguir"/g) ?? []).length, 1);
    assert.doesNotMatch(tela, /setFollowing|perfil\.seguindo/);
});

test("logado: nome e @ são os da pessoa, nunca de um viajante inventado", () => {
    const me = perfilDaPessoa({ uid: "erling", name: "Erling Junior", handle: "@erling" });
    assert.equal(me.id, "erling");
    assert.equal(me.name, "Erling Junior");
    assert.equal(me.handle, "@erling");
    assert.equal(acoesDoPerfil("erling", me.id).includes("seguir"), false);
});

test("os números são só os dela: zerados sem visitas, contados com visitas", () => {
    const zero = perfilDaPessoa({ uid: "e", name: "E", handle: "@e" });
    assert.deepEqual([zero.visits, zero.photos, zero.advice, zero.followers], [0, 0, 0, 0]);
    const duas = perfilDaPessoa({ uid: "e", name: "E", handle: "@e" }, [{ cidade: "Ubatuba" }, { cidade: "Ubatuba" }]);
    assert.equal(duas.visits, 2);
    assert.deepEqual(duas.cities, ["Ubatuba"]);
});

test("sem login: visitante sem nome, nunca a Marina da demonstração", () => {
    const v = perfilDaPessoa(null);
    assert.equal(v.name, "");
    assert.equal(v.id, "visitante");
});

test("o catálogo não devolve mais o primeiro viajante inventado como 'eu'", () => {
    const cat = readFileSync(new URL("../services/catalogo.ts", import.meta.url), "utf8");
    assert.doesNotMatch(cat, /travellers\[0\]/);
});

test("login de rascunho: nome e @ saem do e-mail digitado", () => {
    assert.equal(nomeDoEmail("erling.junior@exemplo.com"), "Erling Junior");
    assert.equal(nomeDoEmail("ana_paula2@x.com"), "Ana Paula");
    assert.equal(arrobaDoEmail("Erling.Junior@exemplo.com"), "@erling.junior");
    assert.equal(arrobaDoEmail("@x.com"), "");
});
