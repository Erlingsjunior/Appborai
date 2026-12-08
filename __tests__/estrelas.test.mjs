import { test } from "node:test";
import assert from "node:assert/strict";
import { estrelasDe, notaTexto } from "../services/estrelas.ts";
import { CAPAS, perfilVisivel, trocarCapa } from "../services/perfilBorai.ts";

test("estrelas: menos de 3 avaliações é \"Novo\"", () => {
    assert.deepEqual(estrelasDe(5, 2), { novo: true, total: 2 });
    assert.deepEqual(estrelasDe(null, 10), { novo: true, total: 10 });
    assert.deepEqual(estrelasDe(0, 0), { novo: true, total: 0 });
});

test("estrelas: abaixo de 4 acende o aviso; 4 em diante, não", () => {
    assert.deepEqual(estrelasDe(4.8, 12), { novo: false, nota: 4.8, total: 12, alerta: false });
    assert.equal(estrelasDe(4, 3).alerta, false);
    assert.equal(estrelasDe(3.94, 3).alerta, true); // 3,9
    assert.equal(estrelasDe(3.96, 3).alerta, false); // arredonda para 4,0
    assert.equal(estrelasDe(7, 5).nota, 5);
});

test("estrelas: número com uma casa no idioma", () => {
    assert.equal(notaTexto(4.8, "pt-BR"), "4,8");
    assert.equal(notaTexto(4, "en"), "4.0");
});

test("capa: padrão maré, cores prontas ou foto do celular", () => {
    assert.deepEqual(perfilVisivel(null, {}).capaCores, CAPAS[0]);
    assert.equal(perfilVisivel(null, {}).capaFoto, null);
    const cor = trocarCapa({ nome: "Ana" }, { tipo: "cores", cores: CAPAS[2] });
    assert.deepEqual(perfilVisivel(null, cor).capaCores, CAPAS[2]);
    assert.equal(cor.nome, "Ana");
    const foto = trocarCapa(cor, { tipo: "arquivo", uri: "file:///capa.jpg", largura: 1200, altura: 400 });
    assert.deepEqual(perfilVisivel(null, foto).capaFoto, { uri: "file:///capa.jpg", largura: 1200, altura: 400 });
    assert.equal(trocarCapa(foto, { tipo: "cores", cores: CAPAS[0] }).capa, undefined);
});
