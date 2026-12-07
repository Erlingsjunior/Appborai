/**
 * 🏙️ Cidade e Negócios: nomes de cidade, guia "Antes de ir", dicas de quem não é parceiro,
 * a agenda de negócios da demonstração e o que o app aceita do motor. Sem internet: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cidadeConhecida, destinoDe, guiaDemo, mesmaCidade, sugerirCidades } from "../services/cidades.ts";
import { dentroDaRegua } from "../services/concierge/foco.ts";
import { limparOpcoes } from "../services/concierge/opcoes.ts";
import { limparRespostaDoMotor } from "../services/concierge/comVolta.ts";
import { escolhidosEmOrdem, estadoDoPanorama, unidadeDoPreco } from "../services/concierge/panorama.ts";
import { mockConcierge } from "../services/concierge/mockConcierge.ts";
import { catalogo } from "../services/catalogo.ts";

const pedir = (extra) => mockConcierge.send({ conversationId: "c", travellerId: "t", language: "pt-BR", city: "SP", history: [], ...extra });

test("cidade: o nome do jeito que a pessoa escreve vira a cidade certa", () => {
    assert.equal(cidadeConhecida("NYC").nome.pt, "Nova York");
    assert.equal(cidadeConhecida("tokyo").nome.pt, "Tóquio");
    assert.equal(cidadeConhecida("Sampa").nome.pt, "São Paulo");
    assert.deepEqual(destinoDe(" new york "), { cidade: "Nova York", pais: "Estados Unidos", codigoPais: "US" });
    assert.deepEqual(destinoDe("Curitiba"), { cidade: "Curitiba" }, "fora da lista vai como a pessoa escreveu");
    assert.equal(destinoDe("  "), null);
    assert.ok(mesmaCidade("sao paulo", "São Paulo") && mesmaCidade("SP", "Sampa") && !mesmaCidade("Rio", "São Paulo"));
    assert.equal(sugerirCidades("ny", "pt")[0], "Nova York");
    assert.equal(sugerirCidades("lon", "en")[0], "London");
});

test("guia Antes de ir: só fora do Brasil, e nunca afirma que não precisa de visto", () => {
    assert.equal(guiaDemo({ cidade: "São Paulo" }, "pt"), undefined);
    assert.equal(guiaDemo({ cidade: "Rio de Janeiro" }, "pt"), undefined);
    assert.equal(guiaDemo({ cidade: "Curitiba" }, "pt"), undefined);
    for (const c of ["Nova York", "Tóquio", "Xangai", "Paris", "Londres", "Lisboa", "Buenos Aires", "Cidade do México"]) {
        for (const l of ["pt", "en", "es"]) {
            const g = guiaDemo({ cidade: c }, l);
            assert.ok(g, c);
            for (const k of ["moeda", "fuso", "idioma", "gorjeta", "tomada", "documentos"]) assert.ok(g[k].trim(), `${c} ${k}`);
            assert.ok(!/n[aã]o precisa de visto|no visa needed|no necesita visa/i.test(g.documentos));
        }
    }
});

test("régua Cidade: só a cidade escolhida; sem cidade, qualquer cidade grande", () => {
    const sp = { region: "cidade", city: "São Paulo", priceFrom: 100 };
    const ubatuba = { region: "litoral", city: "Ubatuba", priceFrom: 100 };
    assert.ok(dentroDaRegua(sp, "cidade", 0, "São Paulo"));
    assert.ok(!dentroDaRegua(sp, "cidade", 0, "Nova York"));
    assert.ok(dentroDaRegua(sp, "cidade", 0));
    assert.ok(!dentroDaRegua(ubatuba, "cidade", 0));
    assert.ok(dentroDaRegua(ubatuba, "", 0));
});

test("motor, caminho misto com selo: dica de quem não é parceiro entra sem preço, sem horário e sem reserva", () => {
    const conhecido = (id) => id === "p1";
    const ops = limparOpcoes(
        [
            { group: "Hotel", placeId: "p1", name: "Parceiro", priceFrom: 500, time: "14:00", desconto: { id: "d1", titulo: "10% off" }, trajeto: { de: "Faria Lima", minutos: 8, meio: "a pé", estimado: true } },
            { group: "Hotel", placeId: "osm:9", name: "Hotel da Esquina", parceiro: false, reservavel: false, fonte: "OpenStreetMap", priceFrom: 300, time: "10:00", bairro: "Midtown" },
            { group: "Hotel", placeId: "x9", name: "Parceiro que o app não conhece" },
            { group: "Hotel", placeId: "p1b", name: "Trajeto torto", parceiro: false, trajeto: { minutos: -3, meio: "voando" } },
        ],
        conhecido,
    );
    assert.deepEqual(ops.map((o) => o.placeId), ["p1", "osm:9", "p1b"]);
    assert.equal(ops[0].desconto.id, "d1");
    assert.equal(ops[0].trajeto.minutos, 8);
    const dica = ops[1];
    assert.equal(dica.parceiro, false);
    assert.equal(dica.reservavel, false);
    assert.equal(dica.fonte, "OpenStreetMap");
    assert.equal(dica.priceFrom, undefined);
    assert.equal(dica.time, undefined);
    assert.equal(dica.bairro, "Midtown");
    assert.equal(ops[2].trajeto, undefined);
});

test("panorama: etapa só com dicas não conta e dica nunca vira reserva", () => {
    const op = (group, placeId, parceiro) => ({ group, placeId, name: placeId, category: "comer", city: "X", region: "cidade", rating: 0, visits: 0, description: "", reason: "", inside: "", ...(parceiro === false ? { parceiro: false, reservavel: false } : {}) });
    const ops = [op("Hotel", "h1"), op("Hotel", "osm1", false), op("Noite", "osm2", false)];
    const e = estadoDoPanorama(ops, { Hotel: "osm1", Noite: "osm2" });
    assert.equal(e.total, 1);
    assert.equal(e.feitas, 0);
    assert.equal(e.podeReservar, false);
    assert.deepEqual(escolhidosEmOrdem(ops, { Hotel: "osm1" }), []);
    assert.deepEqual(escolhidosEmOrdem(ops, { Hotel: "h1" }), ["h1"]);
});

test("motor: guia, semParceiros e trajeto do plano passam; guia incompleto não", () => {
    const guia = { cidade: "Nova York", pais: "Estados Unidos", moeda: "USD", fuso: "UTC−5", idioma: "inglês", gorjeta: "18%", tomada: "A/B", documentos: "Passaporte", verificadoEm: "2026-12-01" };
    const r = limparRespostaDoMotor({ messages: [{ text: "Nova York", guia, semParceiros: true }, { text: "x", guia: { cidade: "Paris" } }] }, () => true);
    assert.deepEqual(r.messages[0].guia, guia);
    assert.equal(r.messages[0].semParceiros, true);
    assert.equal(r.messages[1].guia, undefined);
    const p = limparRespostaDoMotor({ messages: [{ text: "plano", plan: { title: "t", people: 1, items: [{ placeId: "a", label: "", time: "09:00", dayLabel: "", dayKey: "hoje" }, { placeId: "b", label: "", time: "12:00", dayLabel: "", dayKey: "hoje", trajeto: { de: "A", minutos: 12, meio: "carro", estimado: true } }] } }] }, () => true);
    assert.equal(p.messages[0].plan.items[1].trajeto.minutos, 12);
});

test("preço: noite na hospedagem, trecho no transporte, hora no coworking", () => {
    assert.equal(unidadeDoPreco("hospedagem"), "noite");
    assert.equal(unidadeDoPreco("transporte"), "trecho");
    assert.equal(unidadeDoPreco("trabalho"), "hora");
    assert.equal(unidadeDoPreco("comer"), "pessoa");
});

test("demonstração: cidade sem parceiros fala só da cidade, com o guia quando é fora do Brasil", async () => {
    const nomes = catalogo.places().map((p) => p.name);
    const ny = (await pedir({ text: "Vou a trabalho para NYC na terça", region: "cidade", destino: { cidade: "NYC" }, focus: "negocios" })).messages[0];
    assert.equal(ny.semParceiros, true);
    assert.equal(ny.options, undefined);
    assert.equal(ny.guia.cidade, "Nova York");
    assert.ok(!nomes.some((n) => ny.text.includes(n)), "não cita estabelecimento");
    const rio = (await pedir({ text: "Quero jantar no Rio", region: "cidade", destino: { cidade: "Rio de Janeiro" } })).messages[0];
    assert.equal(rio.semParceiros, true);
    assert.equal(rio.guia, undefined, "Rio é no Brasil: sem guia");
});

test("demonstração: agenda de negócios em São Paulo, tudo perto do compromisso", async () => {
    const r = await pedir({
        text: "Tenho um compromisso em São Paulo, perto de Faria Lima, ter., 15/12 às 10:00. Organize: hotel perto, almoço ou jantar de negócios, transporte e noite livre.",
        region: "cidade",
        destino: { cidade: "São Paulo", pais: "Brasil", codigoPais: "BR" },
        focus: "negocios",
        negocios: { compromisso: { local: "Faria Lima", dia: "2026-12-15", hora: "10:00" }, noiteLivre: true },
    });
    const m = r.messages[0];
    assert.equal(m.guia, undefined);
    assert.ok(m.text.includes("Faria Lima"));
    const grupos = [...new Set(m.options.map((o) => o.group))];
    assert.deepEqual(grupos, ["Hotel perto do compromisso", "Jantar de negócios", "Transporte", "Para a noite livre"]);
    for (const o of m.options) {
        assert.equal(o.city, "São Paulo");
        if (o.category === "transporte") assert.equal(o.trajeto, undefined);
        else assert.ok(o.trajeto && o.trajeto.de === "Faria Lima" && o.trajeto.estimado && o.trajeto.minutos >= 4 && o.trajeto.minutos < 20, o.name);
    }
});

test("textos de Cidade e Negócios existem em pt, en e es, com as mesmas chaves", () => {
    const ler = (l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
    const chaves = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? chaves(v, `${p}${k}.`) : [`${p}${k}`]));
    const pt = ler("pt-BR");
    for (const l of ["en", "es"]) {
        const j = ler(l);
        for (const g of ["negocios", "cidade", "trajeto", "naoParceiro", "guia"]) assert.deepEqual(chaves(j[g]).sort(), chaves(pt[g]).sort(), `${l}: ${g}`);
        for (const k of ["restauranteNegocios", "translado", "motorista", "coworking", "salaReuniao"]) assert.ok(j.subtipos[k], `${l}: ${k}`);
        assert.ok(j.concierge.opcoes.porTrecho && j.concierge.opcoes.porHora && j.regioes.cidade && j.categorias.trabalho && j.categorias.transporte);
    }
});
