/**
 * 🧪 Lugares de EXEMPLO do motor (fase de teste): GET /lugares manda "demo-<id>", demo: true, reservavel: false.
 * O app mostra o lugar, com selo "Exemplo", mas sem botão de reservar.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { lugarDoMotor } from "../services/motor/formato.ts";

const cartao = {
    id: "demo-sp-pub-raposa-e-lupulo",
    nome: "Pub Raposa e Lúpulo",
    tipo: "estabelecimento",
    subtipo: "pub",
    categoria: "beber",
    cidade: "São Paulo",
    regiao: "cidade",
    precoAPartirDeBRL: 60,
    media: 4.6,
    total: 0,
    estrelas: { media: 4.6, total: 0, novo: false },
    agora: "Mesa livre às 19h30",
    demo: true,
    reservavel: false,
};

test("cartão de exemplo: categoria, frase do momento e sem reserva", () => {
    const p = lugarDoMotor(cartao);
    assert.equal(p.category, "beber");
    assert.equal(p.now.pt, "Mesa livre às 19h30");
    assert.equal(p.exemplo, true);
    assert.equal(p.reservavel, false);
    assert.equal(p.origem, "motor");
});

test("página de exemplo: horário único, descrição e tags", () => {
    const pagina = { ...cartao, descricao: "Pub inglês em Pinheiros.", horario: { abre: "17:00", fecha: "01:00" }, tags: ["Pinheiros", "Chope"] };
    const p = lugarDoMotor(cartao, pagina);
    assert.equal(p.opens, "17:00");
    assert.equal(p.closes, "01:00");
    assert.equal(p.description.pt, "Pub inglês em Pinheiros.");
    assert.deepEqual(p.tags.map((t) => t.pt), ["Pinheiros", "Chope"]);
});

test("parceiro de verdade continua reservável", () => {
    const p = lugarDoMotor({ id: "abc", nome: "Bar do Zé", subtipo: "cervejaria" });
    assert.equal(p.reservavel, undefined);
    assert.equal(p.exemplo, undefined);
    assert.equal(p.category, "beber");
});
