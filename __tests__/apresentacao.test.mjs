import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contagemDoAto2, desenhoDeQr, destinoDaApresentacao, DURACAO_ATOS, ESCOLHIDOS, PANORAMA, redeDoAto2, TOTAL_TELAS } from "../services/apresentacao.ts";

const lingua = (l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).apresentacao;

test("apresentação: os 6 atos e a cena têm todos os textos em pt, en e es", () => {
    const chavesCena = Object.keys(lingua("pt-BR").cena);
    for (const l of ["pt-BR", "en", "es"]) {
        const a = lingua(l);
        assert.equal(a.atos.length, TOTAL_TELAS, l);
        for (const ato of a.atos) for (const k of ["selo", "titulo", "texto"]) assert.ok(ato[k]?.trim(), l + ": " + k);
        for (const k of ["pular", "proximo", "comecar", "voltarPerfil", "rotulo", "nota", "verDeNovo", "verDeNovoDica", "verAgora"]) assert.ok(a[k]?.trim(), l + ": " + k);
        assert.deepEqual(Object.keys(a.cena), chavesCena, l);
        for (const k of chavesCena) assert.ok(a.cena[k]?.trim(), l + ": cena." + k);
    }
});

test("apresentação: mesma ordem e mesmos títulos dos atos do site", () => {
    assert.deepEqual(
        lingua("pt-BR").atos.map((a) => a.selo),
        ["Você pede", "Ele pergunta a todos", "Monta o panorama", "Você escolhe, ele reserva", "Viaje sem dinheiro preso", "Ele segue com você"],
    );
    assert.equal(DURACAO_ATOS.length, TOTAL_TELAS);
    assert.equal(PANORAMA.length, 7);
    assert.deepEqual(ESCOLHIDOS.map((l) => l.nome), ["Pousada Pinheirinho Bravo", "Cozinha Caiçara Água Fria", "Escola de Surf Juçara do Morro"]);
});

test("ato 2: a rede tem 3 escolhidos e o painel chega aos 66 lugares antes do fim do ato", () => {
    const { nos } = redeDoAto2();
    assert.deepEqual(nos.filter((n) => n.esc >= 0).map((n) => n.esc), [0, 1, 2]);
    for (const n of nos) assert.ok(n.x > 0 && n.x < 1 && n.y > 0 && n.y < 1 && n.volta > n.ida);
    assert.deepEqual(contagemDoAto2(nos, 0), { lugares: 0, perguntas: 0, respostas: 0 });
    const fim = contagemDoAto2(nos, DURACAO_ATOS[1]);
    assert.deepEqual(fim, { lugares: 66, perguntas: 198, respostas: 198 });
    const meio = contagemDoAto2(nos, 2);
    assert.ok(meio.lugares > 0 && meio.respostas < fim.respostas);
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
    assert.equal(destinoDaApresentacao(false, false), "/inicio", "sem conta também entra no app (cadastro opcional)");
    assert.equal(destinoDaApresentacao(false, true), "/inicio");
});
