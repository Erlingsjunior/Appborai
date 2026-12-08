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

test("motor: estrelas prontas no lugar; \"Novo\" do motor vale", async () => {
    const { lugarDoMotor } = await import("../services/motor/formato.ts");
    const { estrelasDoLugar } = await import("../services/estrelas.ts");
    const a = lugarDoMotor({ id: "l1", nome: "A", estrelas: { media: 4.6, total: 9, novo: false }, visibilidade: 1 });
    assert.equal(a.rating, 4.6);
    assert.deepEqual(estrelasDoLugar(a), { novo: false, nota: 4.6, total: 9, alerta: false });
    const b = lugarDoMotor({ id: "l2", nome: "B", estrelas: { media: null, total: 2, novo: true } });
    assert.deepEqual(estrelasDoLugar(b), { novo: true, total: 2 });
    const c = lugarDoMotor({ id: "l3", nome: "C" }, { id: "l3", nome: "C", estrelas: { media: 3.7, total: 5, novo: false } });
    assert.equal(estrelasDoLugar(c).novo === false && estrelasDoLugar(c).alerta, true);
});

test("motor: estrelas e aviso de nota baixa do viajante", async () => {
    const { pontuacaoDoMotor } = await import("../services/pontuacao.ts");
    const p = pontuacaoDoMotor({ pontos: 10, nivel: "novo", estrelas: { media: 3.6, total: 5, novo: false, baixa: true }, avisos: [{ tipo: "outro", texto: "x" }, { tipo: "nota_baixa", texto: " Chegue no horário. " }] });
    assert.equal(p.notaMedia, 3.6);
    assert.equal(p.totalAvaliacoes, 5);
    assert.equal(p.baixa, true);
    assert.equal(p.avisoNotaBaixa, "Chegue no horário.");
    assert.equal(pontuacaoDoMotor({ estrelas: { media: null, total: 1, novo: true } }).novo, true);
});

test("motor: pedido recusado por nota baixa guarda o motivo", async () => {
    const { reservaDoPedido } = await import("../services/motor/formato.ts");
    const r = reservaDoPedido({ id: "p1", lugarId: "l1", estado: "recusado", motivo: "nota_baixa" }, new Date(2026, 11, 7));
    assert.equal(r.status, "recusada");
    assert.equal(r.motivo, "nota_baixa");
});
