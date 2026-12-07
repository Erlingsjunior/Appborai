/**
 * 🪗 Panorama em sanfona, a viagem do concierge (espera) e a página do parceiro.
 * Sem internet e sem o motor: só o catálogo da demonstração. Roda com o Node puro: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { escolhidosEmOrdem, estadoDoPanorama, LOOP_MS, QUADROS_ESPERA, quadroNoTempo, respondeRapido, unidadeDoPreco } from "../services/concierge/panorama.ts";
import { mockConcierge, planoDasEscolhas } from "../services/concierge/mockConcierge.ts";
import { catalogo } from "../services/catalogo.ts";
import { paginaDemo } from "../demo/pagina.ts";

const op = (group, placeId, category = "comer") => ({ group, placeId, name: placeId, category, city: "X", region: "litoral", rating: 4.5, visits: 3, description: "", reason: "", inside: "" });
const OPCOES = [op("Onde ficar", "a", "hospedagem"), op("Onde ficar", "b", "hospedagem"), op("Jantar", "c"), op("Jantar", "d"), op("Barco", "e", "passeios")];

test("panorama: conta os escolhidos, diz o que falta e só reserva com pelo menos 1", () => {
    let e = estadoDoPanorama(OPCOES, {});
    assert.equal(e.total, 3);
    assert.equal(e.feitas, 0);
    assert.equal(e.falta, "Onde ficar");
    assert.equal(e.podeReservar, false);

    e = estadoDoPanorama(OPCOES, { "Onde ficar": "b", Jantar: "c" });
    assert.equal(e.feitas, 2);
    assert.equal(e.falta, "Barco");
    assert.equal(e.podeReservar, true);

    // escolha que não existe naquela etapa não vale
    e = estadoDoPanorama(OPCOES, { Jantar: "a" });
    assert.equal(e.feitas, 0);
    assert.equal(e.podeReservar, false);
});

test("panorama: os escolhidos saem na ordem das etapas", () => {
    assert.deepEqual(escolhidosEmOrdem(OPCOES, { Barco: "e", "Onde ficar": "a" }), ["a", "e"]);
});

test("panorama: preço por noite na hospedagem e por pessoa no resto; 'responde rápido' até 15 min", () => {
    assert.equal(unidadeDoPreco("hospedagem"), "noite");
    assert.equal(unidadeDoPreco("comer"), "pessoa");
    assert.equal(respondeRapido(15), true);
    assert.equal(respondeRapido(16), false);
    assert.equal(respondeRapido(null), false);
    assert.equal(respondeRapido(undefined), false);
});

test("espera: 6 quadros na ordem sino → sai → táxi → avião → balões → volta, em looping de ~8 s", () => {
    assert.deepEqual([...QUADROS_ESPERA], ["sino", "sai", "taxi", "aviao", "baloes", "volta"]);
    assert.ok(LOOP_MS >= 7000 && LOOP_MS <= 9000);
    assert.equal(quadroNoTempo(0).quadro, "sino");
    assert.equal(quadroNoTempo(LOOP_MS - 1).quadro, "volta");
    assert.equal(quadroNoTempo(LOOP_MS).quadro, "sino", "volta ao começo");
    const meio = quadroNoTempo(LOOP_MS / 12);
    assert.ok(meio.p > 0.4 && meio.p < 0.6);
});

test("espera: as frases dos 6 quadros e do modo calmo existem em pt, en e es", () => {
    for (const l of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
        for (let i = 0; i < 6; i++) assert.ok(j.concierge.espera[`q${i}`]?.trim(), `${l}: q${i}`);
        for (const k of ["calmo", "vaga", "livre", "valor", "taxi"]) assert.ok(j.concierge.espera[k]?.trim(), `${l}: ${k}`);
        for (const grupo of ["panorama", "pagina", "comentarios"]) assert.deepEqual(Object.keys(j[grupo]), Object.keys(JSON.parse(readFileSync(new URL("../i18n/pt-BR.json", import.meta.url), "utf8"))[grupo]), `${l}: ${grupo}`);
        assert.ok(j.avaliar.soComQrTitulo && j.avaliar.soComQrTexto, `${l}: trava da avaliação`);
        assert.ok(j.reservas.aguardando && j.reservas.qrDepois, `${l}: reserva aguardando`);
    }
});

test("reservar os escolhidos: o plano sai só com os lugares escolhidos, lendo o pedido", async () => {
    const pedido = "Quero um fim de semana em Ubatuba com jantar romântico. Somos 4.";
    const r = await mockConcierge.send({ conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP", text: pedido, history: [] });
    const m = r.messages[0];
    assert.ok(m.options?.length);
    const history = [{ id: "v", role: "viajante", text: pedido, at: 1 }, m];
    const primeiro = m.options[0];
    const plano = planoDasEscolhas(history, 1, [catalogo.place(primeiro.placeId)], "pt-BR");
    assert.deepEqual(plano.items.map((i) => i.placeId), [primeiro.placeId]);
    assert.equal(plano.people, 4);
    assert.equal(planoDasEscolhas(history, 1, [], "pt-BR"), null);
});

test("página do parceiro: cada lugar tem a própria história, sempre a mesma, nos 3 idiomas", () => {
    const lugares = catalogo.places();
    assert.ok(lugares.length > 20);
    const textos = new Set();
    for (const p of lugares) {
        const a = paginaDemo(p);
        const b = paginaDemo(p);
        assert.deepEqual(a, b, "mesma conta, mesmo resultado");
        for (const l of ["pt", "en", "es"]) {
            assert.ok(a.anfitriao.texto[l].includes(p.name), `${p.id}: o texto fala do próprio lugar (${l})`);
            assert.ok(a.anfitriao.texto[l].includes(p.city), `${p.id}: e da cidade (${l})`);
        }
        textos.add(a.anfitriao.texto.pt);
        assert.ok(a.inclui.length >= 1);
        assert.ok(a.idiomas.includes("pt"));
        assert.equal(a.localAproximado.cidade, p.city);
        assert.equal("rua" in a.localAproximado, false, "a página pública nunca mostra a rua");
    }
    assert.equal(textos.size, lugares.length, "nenhum texto repetido entre parceiros");
});

test("página do parceiro: só comentários de nota 4 e 5 (nenhum exemplo negativo publicado)", () => {
    for (const p of catalogo.places()) {
        const pg = catalogo.pagina(p);
        for (const c of pg.comentarios) assert.ok(c.nota >= 4, `${p.id}: nota ${c.nota}`);
        assert.equal(pg.respondeRapido, respondeRapido(pg.tempoRespostaMin));
    }
});

test("página do parceiro: longe do litoral, o comentário em destaque não fala de mar nem de praia", () => {
    const fala = /\b(mar|praias?|areia|ondas?)\b/i;
    for (const p of catalogo.places().filter((x) => x.region !== "litoral")) {
        const pg = catalogo.pagina(p);
        const temOutro = p.reviews.some((r) => r.kind === "celebracao" && r.stars >= 4 && !fala.test(r.text.pt));
        if (temOutro) for (const c of pg.comentarios) assert.ok(!fala.test(c.texto.pt), `${p.id}: ${c.texto.pt}`);
    }
});

test("página do parceiro: o texto em pt nunca diz 'o Pousada' ou 'do Trilha'", () => {
    for (const p of catalogo.places()) {
        const t = paginaDemo(p).anfitriao.texto.pt;
        assert.ok(!new RegExp(`\b(o|do|no) ${p.name}`).test(t), t);
    }
});
