import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarChip, chipLigado, corpoDaSurpresa, faixaDeGasto, montarSurpresa, surpresaDoMotor, trocarParada } from "../services/surpresa.ts";
import { gerarDemo } from "../demo/index.ts";

const demo = gerarDemo();
const lugares = demo.places;
const ctx = (h, extra = {}) => ({ agora: new Date(2026, 11, 9, h, 20), cidade: "São Paulo", favoritos: [], reservados: [], faixa: "media", ajustes: {}, ...extra });
const doLugar = (id) => lugares.find((p) => p.id === id);
const minutos = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

test("faixa de gasto: sem histórico é baixa (valor acessível); só a faixa sai do aparelho", () => {
    assert.equal(faixaDeGasto([]), "baixa");
    assert.equal(faixaDeGasto([40, 60]), "baixa");
    assert.equal(faixaDeGasto([120, 140]), "media");
    assert.equal(faixaDeGasto([300, 250]), "alta");
    const corpo = corpoDaSurpresa({ ...ctx(17, { reservados: ["x1"] }), faixa: faixaDeGasto([120, 140]), lang: "pt", subtipoDe: () => "pub" });
    assert.equal(corpo.faixaGasto, "media");
    assert.deepEqual(corpo.reservados, [{ id: "x1", subtipo: "pub" }]);
    assert.equal(corpo.quando, "2026-12-09T17:20");
    assert.equal(corpo.cidade, "São Paulo");
    assert.ok(!("lat" in corpo), "sem localização não manda lat/lng");
    assert.ok(!("faixaGasto" in corpoDaSurpresa({ ...ctx(17), lang: "pt" })), "sem histórico não manda a faixa");
    assert.deepEqual(corpoDaSurpresa({ ...ctx(17, { ajustes: { companhia: "acompanhado", clima: "agito" } }), lang: "pt" }).ajustes, { clima: "agito", acompanhado: true });
    assert.ok(!JSON.stringify(corpo).includes("140"), "o valor das compras não vai para o motor");
});

test("primeira surpresa de fim de tarde: 2 ou 3 paradas encadeadas, horários em ordem, perto uma da outra", () => {
    const s = montarSurpresa(lugares, ctx(17));
    assert.ok(s);
    assert.ok(s.paradas.length >= 2 && s.paradas.length <= 3);
    for (let i = 1; i < s.paradas.length; i++) {
        const a = s.paradas[i - 1];
        assert.ok(minutos(s.paradas[i].hora) >= minutos(a.hora) + a.duracaoMin, "a parada seguinte começa depois da anterior");
        assert.ok((s.paradas[i].distanciaM ?? 0) <= 8000);
    }
    assert.ok(minutos(s.paradas[0].hora) >= 17 * 60 + 40, "dá tempo de sair");
    assert.ok(typeof s.titulo === "object" && s.titulo.pt.length > 3);
    assert.ok(!/sozinh/i.test(JSON.stringify(s)), "nunca fala em estar sozinho");
});

test("nada que peça preparo ou equipamento próprio, nada de hospedagem, transporte ou trabalho", () => {
    for (const h of [9, 13, 17, 21]) {
        for (const aj of [{}, { clima: "agito" }, { orcamento: "mais" }, { distancia: "longe" }]) {
            const s = montarSurpresa(lugares, ctx(h, { ajustes: aj }));
            if (!s) continue;
            for (const p of s.paradas) {
                const l = doLugar(p.lugarId);
                assert.ok(!["escalada", "rafting", "trilha", "cachoeira", "surf", "sup"].includes(l.subtype), `${l.subtype} não entra`);
                assert.ok(!["hospedagem", "transporte", "trabalho"].includes(l.category));
                assert.notEqual(l.exemplo, true);
            }
            const tipos = s.paradas.map((p) => p.subtipo);
            assert.equal(new Set(tipos).size, tipos.length, "dois lugares do mesmo tipo, não");
        }
    }
});

test("faixa de gasto limita o preço de cada parada; 'Mais barato' baixa, 'Posso gastar mais' sobe", () => {
    const baixa = montarSurpresa(lugares, ctx(17, { faixa: "baixa" }));
    assert.ok(baixa.paradas.every((p) => (p.preco ?? 0) <= 60));
    const barato = montarSurpresa(lugares, ctx(17, { ajustes: { orcamento: "menos" } }));
    assert.ok(barato.paradas.every((p) => (p.preco ?? 0) <= 60));
    const mais = montarSurpresa(lugares, ctx(17, { ajustes: { orcamento: "mais" } }));
    assert.ok(mais.gastoEstimado >= baixa.gastoEstimado);
});

test("favorito entra, com o selo; atividade nova ganha o selo de novidade", () => {
    const s0 = montarSurpresa(lugares, ctx(19));
    const comer = s0.paradas.find((p) => doLugar(p.lugarId).category === "comer");
    const fav = lugares.find((p) => p.city === "São Paulo" && p.category === "comer" && p.id !== comer?.lugarId && p.priceFrom <= 150 && p.slots.includes("19:30"));
    const s = montarSurpresa(lugares, ctx(19, { favoritos: [fav.id] }));
    const p = s.paradas.find((x) => x.lugarId === fav.id);
    assert.ok(p, "o favorito entra no roteiro");
    assert.equal(p.selo, "favorito");
});

test("Mais longe vai para outra cidade; tarde da noite, só comer e beber", () => {
    const longe = montarSurpresa(lugares, ctx(17, { ajustes: { distancia: "longe" } }));
    assert.ok(longe);
    assert.notEqual(longe.cidade, "São Paulo");
    const noite = montarSurpresa(lugares, ctx(21));
    assert.ok(noite.paradas.every((p) => ["comer", "beber"].includes(doLugar(p.lugarId).category)));
});

test("chips: ligam, desligam e trocam o oposto; Outra ideia muda a sorte", () => {
    let a = aplicarChip({}, "maisCalmo");
    assert.ok(chipLigado(a, "maisCalmo"));
    a = aplicarChip(a, "maisAgito");
    assert.ok(chipLigado(a, "maisAgito") && !chipLigado(a, "maisCalmo"));
    a = aplicarChip(a, "maisAgito");
    assert.ok(!chipLigado(a, "maisAgito"));
    assert.equal(aplicarChip(aplicarChip({}, "outraIdeia"), "outraIdeia").sorte, 2);
});

test("trocar uma parada mantém as de antes e não repete a trocada", () => {
    const s = montarSurpresa(lugares, ctx(17));
    const t = trocarParada(lugares, s, 1, ctx(17));
    assert.ok(t);
    assert.equal(t.paradas[0].lugarId, s.paradas[0].lugarId);
    assert.notEqual(t.paradas[1].lugarId, s.paradas[1].lugarId);
});

test("resposta do motor: parceiro e cultura pública (sem reserva, com link e 'confira antes')", () => {
    const s = surpresaDoMotor(
        {
            id: "s1",
            titulo: "Exposição e jantar",
            convite: "Uma noite sem pressa.",
            cidade: "Ubatuba",
            paradas: [
                { lugarId: "cultura:sp-123", tipo: "cultura", nome: "Casa de Cultura", horaSugerida: "17:45", duracaoMin: 60, distanciaKm: 0.9, gratuito: true, link: "https://exemplo.gov.br", conferirAntes: true, lat: -23.4, lng: -45.1 },
                { lugarId: "p1", nome: "Cozinha", horaSugerida: "19:30", precoMedioPessoa: 55, novidade: true },
                { lugarId: "p2", nome: "Remo", horaSugerida: "21:00", precoMedioPessoa: 80, selos: ["material incluso"], reservavel: false },
                { nome: "sem id" },
            ],
        },
        {},
    );
    assert.equal(s.paradas.length, 3);
    assert.equal(s.paradas[2].selo, "material");
    assert.equal(s.paradas[2].reservavel, false);
    const c = s.paradas[0];
    assert.equal(c.tipo, "cultura");
    assert.equal(c.reservavel, false);
    assert.equal(c.selo, "cultura");
    assert.equal(c.conferirAntes, true);
    assert.equal(c.distanciaM, 900);
    assert.equal(s.paradas[1].reservavel, true);
    assert.equal(s.paradas[1].selo, "novidade");
    assert.equal(surpresaDoMotor({ paradas: [] }, {}), null);
});

test("tarde da noite sem nada aberto: a saída fica para amanhã; sem cidade, tenta outras cidades", async () => {
    const { gerarDemo } = await import("../demo/index.ts");
    const S = await import("../services/surpresa.ts");
    const d = gerarDemo();
    const res = d.bookings.map((b) => b.placeId);
    const noite = S.montarSurpresa(d.places, { agora: new Date(2026, 11, 9, 19, 0), cidade: "Ubatuba", favoritos: [], reservados: res, faixa: "media", ajustes: {} });
    assert.ok(noite, "Ubatuba às 19h tem que sair alguma coisa (para amanhã)");
    assert.equal(noite.quando, "amanha");
    const semCidade = S.montarSurpresa(d.places, { agora: new Date(2026, 11, 9, 22, 42), cidade: undefined, favoritos: [], reservados: res, faixa: "media", ajustes: {} });
    assert.ok(semCidade, "sem cidade e sem localização também sai uma surpresa");
});
