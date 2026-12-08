import { test } from "node:test";
import assert from "node:assert/strict";
import { barraDoNivel, PONTUACAO_DEMO, pontosDoParceiroDemo, pontuacaoDoMotor } from "../services/pontuacao.ts";
import { lugarDoMotor, statusDoEstado } from "../services/motor/formato.ts";

test("viajante: o app mostra o que o motor manda, sem refazer a conta", () => {
    const p = pontuacaoDoMotor({
        pontos: 37, nivel: "viajante", notaMedia: 4.5, totalAvaliacoes: 2,
        detalhes: { reservasCumpridas: 3, avaliacoesEscritas: 2, avaliacoesComFoto: 0, faltas: 1 },
        avaliacoesRecebidas: [{ id: "a1", pedidoId: "p1", lugarId: "l1", lugarNome: "Bistrô", nota: 5, texto: " Ótimo " }, { id: "a2", nota: 4 }],
    });
    assert.equal(p.pontos, 37);
    assert.equal(p.nivel, "viajante");
    assert.equal(p.detalhes.faltas, 1);
    assert.deepEqual(p.avaliacoesRecebidas, [{ id: "a1", lugarNome: "Bistrô", nota: 5, texto: "Ótimo" }]);
});

test("viajante: resposta estranha do motor não quebra a tela", () => {
    const p = pontuacaoDoMotor({ pontos: -5, nivel: "rei" });
    assert.equal(p.pontos, 0);
    assert.equal(p.nivel, "novo");
    assert.equal(p.notaMedia, null);
    assert.deepEqual(p.detalhes, { reservasCumpridas: 0, avaliacoesEscritas: 0, avaliacoesComFoto: 0, faltas: 0 });
});

test("barra do nível: novo 0, viajante 30, explorador 100, embaixador 300", () => {
    assert.deepEqual(barraDoNivel(0, "novo"), { proximo: "viajante", faltam: 30, progresso: 0 });
    assert.equal(barraDoNivel(65, "viajante").faltam, 35);
    assert.equal(barraDoNivel(65, "viajante").progresso, 0.5);
    assert.deepEqual(barraDoNivel(999, "embaixador"), { proximo: null, faltam: 0, progresso: 1 });
});

test("demonstração: números fixos", () => {
    assert.equal(PONTUACAO_DEMO.pontos, 58);
    assert.ok(PONTUACAO_DEMO.avaliacoesRecebidas.every((a) => a.nota >= 4 && a.texto));
    assert.equal(pontosDoParceiroDemo("sp-bistro-tapera-alta"), pontosDoParceiroDemo("sp-bistro-tapera-alta"));
    const v = pontosDoParceiroDemo("qualquer");
    assert.ok(v >= 72 && v <= 97);
});

test("parceiro: pontos vêm de /lugares e de /lugares/:id; falta vira status próprio", () => {
    assert.equal(lugarDoMotor({ id: "l1", nome: "A", pontos: 81 }).pontos, 81);
    assert.equal(lugarDoMotor({ id: "l1", nome: "A", pontos: 81 }, { id: "l1", nome: "A", pontuacao: { pontos: 90, maximo: 100 } }).pontos, 90);
    assert.equal(lugarDoMotor({ id: "l1", nome: "A" }).pontos, undefined);
    assert.equal(statusDoEstado("faltou"), "faltou");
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
