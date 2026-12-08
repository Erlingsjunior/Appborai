import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arredondar, baseDoPedido, cidadeEDistancia, corpoDicasPerto, corpoLugaresPerto, ordenarPorDistancia, posicaoValida, RAIO_FDS_KM, RAIO_HOJE_KM, semBase, soDoFimDeSemana, textoDistancia } from "../services/perto.ts";
import { limparOpcoes } from "../services/concierge/opcoes.ts";
import { lugarDoMotor } from "../services/motor/formato.ts";

// Araras (SP), com mais casas do que o app deixa sair
const ARARAS = { lat: -22.357212, lng: -47.384591 };

test("perto: a posição sai do aparelho só aproximada (3 casas)", () => {
    assert.deepEqual(arredondar(ARARAS), { lat: -22.357, lng: -47.385 });
    assert.ok(posicaoValida(ARARAS));
    assert.ok(!posicaoValida({ lat: 0, lng: 0 }), "0,0 é posição torta");
    assert.ok(!posicaoValida({ lat: 91, lng: 0 }));
    assert.ok(!posicaoValida(null));
});

test("perto: raios regionais (hoje até 40 km, fim de semana até 120 km)", () => {
    assert.equal(RAIO_HOJE_KM, 40);
    assert.equal(RAIO_FDS_KM, 120);
});

test("perto: a base do pedido ao concierge (GPS primeiro, depois a cidade de casa; destino de viagem manda)", () => {
    assert.deepEqual(baseDoPedido({ ligado: true, pos: ARARAS, casa: "Araras" }), { perto: { lat: -22.357, lng: -47.385, raioKm: 40 } });
    assert.deepEqual(baseDoPedido({ ligado: true, pos: null, casa: " Araras " }), { casa: "Araras" });
    assert.deepEqual(baseDoPedido({ ligado: false, pos: ARARAS, casa: "Araras" }), {}, "desligado não manda nada");
    assert.deepEqual(baseDoPedido({ ligado: true, pos: ARARAS, destino: { cidade: "Paris" } }), {}, "cidade de viagem escolhida vale mais");
    assert.deepEqual(semBase({ text: "oi", perto: { lat: 1, lng: 2 }, casa: "Araras" }), { text: "oi" });
});

test("perto: a posição só no corpo, arredondada (rotas /lugares/perto e /concierge/dicas)", () => {
    assert.deepEqual(corpoLugaresPerto(ARARAS, 40, "pt-BR"), { lat: -22.357, lng: -47.385, raioKm: 40, idioma: "pt-BR" });
    assert.deepEqual(corpoDicasPerto(ARARAS, { ja: ["a"], regiao: "serra" }), { perto: { lat: -22.357, lng: -47.385 }, n: 4, ja: ["a"], regiao: "serra" });
    // o caminho GET das dicas não leva posição
    const dicas = readFileSync(new URL("../stores/dicasStore.ts", import.meta.url), "utf8");
    assert.ok(/metodo: "POST", corpo: corpoDicasPerto/.test(dicas));
});

test("perto: a posição nunca é guardada no aparelho", () => {
    const store = readFileSync(new URL("../stores/pertoStore.ts", import.meta.url), "utf8");
    const guardado = store.match(/type Guardado = \{([^}]*)\}/)[1];
    assert.ok(!/pos|lat|lng/.test(guardado), "o que vai para o AsyncStorage não tem posição");
});

test("perto: cartão mostra a cidade e a distância", () => {
    assert.equal(cidadeEDistancia("Rio Claro", 30, "pt-BR"), "Rio Claro · 30 km");
    assert.equal(cidadeEDistancia("Araras", 2.4, "pt-BR"), "Araras · 2,4 km");
    assert.equal(textoDistancia(0.73, "pt-BR"), "700 m");
    assert.equal(textoDistancia(12.6, "pt-BR"), "13 km");
    assert.equal(cidadeEDistancia("Leme", undefined), "Leme");
});

test("perto: ordem e fim de semana", () => {
    const hoje = ordenarPorDistancia([{ id: "rc", pertoKm: 30 }, { id: "ar", pertoKm: 1.2 }, { id: "li", pertoKm: 20 }]);
    assert.deepEqual(hoje.map((x) => x.id), ["ar", "li", "rc"]);
    const fds = soDoFimDeSemana([{ id: "ar", pertoKm: 1.2, rating: 5 }, { id: "aq", pertoKm: 80, rating: 4.2 }, { id: "bt", pertoKm: 110, rating: 4.8 }], hoje);
    assert.deepEqual(fds.map((x) => x.id), ["bt", "aq"], "fora do que já aparece para hoje, dos melhores para baixo");
});

test("perto: distanciaKm do motor chega no cartão e no panorama", () => {
    const l = lugarDoMotor({ id: "x1", nome: "Café da Praça", cidade: "Rio Claro", distanciaKm: 29.6 });
    assert.equal(l.pertoKm, 29.6);
    assert.equal(lugarDoMotor({ id: "x2", nome: "Sem distância" }).pertoKm, undefined);
    const [o] = limparOpcoes([{ group: "Jantar", placeId: "p1", name: "Bistrô", city: "Limeira", distanciaKm: 19.84 }], () => true);
    assert.equal(o.distanciaKm, 19.8);
    const [semDist] = limparOpcoes([{ group: "Jantar", placeId: "p1", name: "Bistrô", distanciaKm: "perto" }], () => true);
    assert.equal(semDist.distanciaKm, undefined);
});

test("perto: textos nos 3 idiomas", () => {
    for (const l of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
        for (const k of ["chip", "deCasa", "outraCidade", "motivo", "pedirTitulo", "pedirTexto", "permitir", "digoCidade", "agoraNao", "casaTitulo", "fdsTitulo", "fdsDica"]) assert.ok(j.perto?.[k]?.trim(), `${l} perto.${k}`);
        assert.ok(j.perto.deCasa.includes("{cidade}"));
    }
});
