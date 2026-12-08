import { test } from "node:test";
import assert from "node:assert/strict";
import { avaliacoesRecebidasDemo, mediaDe, nivelDe, pontosDoViajante, pontuacaoDoParceiro } from "../services/pontuacao.ts";

test("viajante: +20 por reserva cumprida, +10 por avaliação, +5 por foto", () => {
    assert.equal(pontosDoViajante({ reservasCumpridas: 3, avaliacoes: 2, fotos: 4 }), 100);
    assert.equal(pontosDoViajante({ reservasCumpridas: 0, avaliacoes: 0, fotos: 0 }), 0);
});

test("viajante: nível, próximo nível e barra", () => {
    assert.deepEqual(nivelDe(0), { nivel: "explorador", proximo: "viajante", faltam: 100, progresso: 0 });
    assert.equal(nivelDe(150).nivel, "viajante");
    assert.equal(nivelDe(150).faltam, 150);
    assert.equal(nivelDe(300).nivel, "desbravador");
    assert.deepEqual(nivelDe(999), { nivel: "embaixador", proximo: null, faltam: 0, progresso: 1 });
});

test("parceiro: nota, rapidez e QRs lidos somam até 100", () => {
    assert.equal(pontuacaoDoParceiro({ nota: 5, tempoRespostaMin: 9, visitas: 80 }), 100);
    assert.equal(pontuacaoDoParceiro({ nota: 4.5, tempoRespostaMin: 45, visitas: 20 }), 74);
    assert.equal(pontuacaoDoParceiro({ nota: 0, tempoRespostaMin: null, visitas: 0 }), 10);
    assert.equal(pontuacaoDoParceiro({ nota: 4, tempoRespostaMin: 600, visitas: 4 }), 49);
});

test("avaliações recebidas da demonstração: só das visitas, nota 4 ou 5, sempre com texto", () => {
    const r = avaliacoesRecebidasDemo([{ id: "bk-1", lugarNome: "A" }, { id: "bk-2", lugarNome: "B" }]);
    assert.equal(r.length, 2);
    assert.ok(r.every((a) => a.nota >= 4 && a.texto));
    assert.equal(mediaDe([5, 4]), 4.5);
    assert.equal(mediaDe([]), null);
});

test("tratamento com o nome junto: \"milorde Erling\"; sem a escolha, só o título", async () => {
    const { vocativo } = await import("../services/concierge/tratamento.ts");
    const palavras = { milorde: "milorde", senhora: "senhora" };
    assert.equal(vocativo("milorde", palavras, "Erling Junior", true), ", milorde Erling");
    assert.equal(vocativo("milorde", palavras, "Erling Junior"), ", milorde");
    assert.equal(vocativo("milorde", palavras, "", true), ", milorde");
    assert.equal(vocativo("nome", palavras, "Erling Junior", true), ", Erling");
});

test("fotos do Perfil: favoritas primeiro, depois as mais recentes, até 6", async () => {
    const { fotosDoPerfil } = await import("../services/fotos.ts");
    const f = (chave) => ({ chave, lugarId: "x", lugarNome: "X", cidade: "Y" });
    const todas = ["a", "b", "c", "d", "e", "f", "g"].map(f);
    assert.deepEqual(fotosDoPerfil(todas, ["e", "zz", "b"]).map((x) => x.chave), ["e", "b", "a", "c", "d", "f"]);
    assert.deepEqual(fotosDoPerfil(todas, []).map((x) => x.chave), ["a", "b", "c", "d", "e", "f"]);
});
