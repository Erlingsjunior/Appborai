import { test } from "node:test";
import assert from "node:assert/strict";
import { afazeres, chaveDoDia, diasDaSemana, emQuanto, enderecoCurto, inicioDe, montarAgenda, planejarAvisos, temPontoConfirmado, textoEmQuanto } from "../services/agenda.ts";
import { linksDeRota } from "../services/rota.ts";
import { enderecoDeDemonstracao, CENTRO_DA_CIDADE } from "../services/enderecoDemo.ts";
import { enderecoDoMotor, reservaDoPedido } from "../services/motor/formato.ts";

// quarta-feira, 9/12/2026, 17h (hora do aparelho)
const AGORA = new Date(2026, 11, 9, 17, 0);
const cat = () => "comer";
const r = (o) => ({ id: "b", placeId: "p", dayLabelKey: "hoje", time: "19:30", people: 2, detail: { pt: "" }, code: "X", status: "confirmada", ...o });

test("o início vem do motor (inicioEm); sem ele, do dia e da hora; sem hora, não chuta", () => {
    const iso = new Date(2026, 11, 12, 19, 30).toISOString();
    assert.equal(inicioDe(r({ inicioEm: iso }), AGORA).getTime(), new Date(2026, 11, 12, 19, 30).getTime());
    assert.equal(inicioDe(r({ dayLabelKey: "amanha", time: "10:00" }), AGORA).getTime(), new Date(2026, 11, 10, 10, 0).getTime());
    assert.equal(inicioDe(r({ time: "" }), AGORA), null);
});

test("reserva feita com data já passada fica no passado (não vira o ano que vem)", () => {
    const d = inicioDe(r({ status: "feita", dayLabelKey: "data", dateLabel: "02/11", time: "12:00" }), AGORA);
    assert.equal(d.getFullYear(), 2026);
    assert.equal(d.getMonth(), 10);
});

test("a semana vai de segunda a domingo", () => {
    const dias = diasDaSemana(AGORA).map(chaveDoDia);
    assert.deepEqual(dias, ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
});

test("a primeira que ainda vai acontecer é a próxima; feita fica feita; recusada sai", () => {
    const itens = montarAgenda(
        [
            r({ id: "a", time: "19:30" }),
            r({ id: "b", dayLabelKey: "amanha", time: "10:00" }),
            r({ id: "c", status: "feita", dayLabelKey: "data", dateLabel: "07/12", time: "09:00" }),
            r({ id: "d", status: "recusada" }),
            r({ id: "e", time: "12:00" }),
        ],
        cat,
        AGORA,
    );
    const sit = Object.fromEntries(itens.map((i) => [i.b.id, i.situacao]));
    assert.deepEqual(sit, { c: "feita", e: "passou", a: "proxima", b: "futura" });
});

test("horário que bate ou fica apertado ganha aviso", () => {
    const itens = montarAgenda(
        [r({ id: "a", placeId: "jantar", time: "19:00", duracaoMediaMin: 90 }), r({ id: "b", placeId: "bar", time: "20:45" }), r({ id: "c", placeId: "show", time: "21:00" })],
        cat,
        AGORA,
    );
    const ch = Object.fromEntries(itens.map((i) => [i.b.id, i.choque]));
    assert.equal(ch.a, undefined);
    assert.deepEqual(ch.b, { com: "jantar", tipo: "apertado" });
    assert.deepEqual(ch.c, { com: "bar", tipo: "bate" });
});

test("contagem: em 35 min, em 2h, em 2h15; longe demais não conta", () => {
    assert.deepEqual(textoEmQuanto(35), { chave: "min", h: 0, m: 35 });
    assert.deepEqual(textoEmQuanto(120), { chave: "horas", h: 2, m: 0 });
    assert.deepEqual(textoEmQuanto(135), { chave: "horasMin", h: 2, m: 15 });
    assert.equal(emQuanto(new Date(2026, 11, 11, 17, 0), AGORA), null);
});

test("o a fazer: sair 25 min antes, levar o QR; aguardando pede para esperar a confirmação", () => {
    const [i] = montarAgenda([r({ time: "19:30" })], cat, AGORA);
    assert.deepEqual(afazeres(i, "comer").map((a) => [a.chave, a.hora]), [["sair", "19:05"], ["qr", undefined]]);
    const [j] = montarAgenda([r({ status: "aguardando", pontoDeEncontro: true })], cat, AGORA);
    assert.deepEqual(afazeres(j, "comer").map((a) => a.chave), ["encontro", "confirmar"]);
});

test("avisos 1h, 30 e 15 min antes, só de confirmada e só os que ainda não passaram; mudou a hora, mudou o id", () => {
    const itens = montarAgenda([r({ id: "a", time: "17:40" }), r({ id: "b", status: "aguardando", time: "20:00" })], cat, AGORA);
    const av = planejarAvisos(itens, AGORA);
    assert.deepEqual(av.map((a) => a.min), [30, 15]);
    const outra = planejarAvisos(montarAgenda([r({ id: "a", time: "18:00" })], cat, AGORA), AGORA);
    assert.notEqual(outra.find((a) => a.min === 30).id, av[0].id);
});

test("a rota só sai com o ponto confirmado no mapa", () => {
    assert.equal(temPontoConfirmado({ lat: -23.4, lng: -45.1, confirmadoNoMapa: true }), true);
    assert.equal(temPontoConfirmado({ lat: -23.4, lng: -45.1, confirmadoNoMapa: false }), false);
    assert.equal(temPontoConfirmado({ lat: null, lng: null, confirmadoNoMapa: true }), false);
    assert.equal(temPontoConfirmado({ lat: 0, lng: 0, confirmadoNoMapa: true }), false);
    assert.equal(temPontoConfirmado(null), false);
});

test("links da rota: Waze primeiro, depois Google Maps navegando, pelas coordenadas", () => {
    const l = linksDeRota(-23.4336, -45.0838, "Bar da Praia");
    assert.deepEqual(l.map((x) => x.app), ["waze", "googleMaps", "mapa", "navegador"]);
    assert.equal(l[0].url, "waze://?ll=-23.433600,-45.083800&navigate=yes");
    assert.equal(l[1].url, "google.navigation:q=-23.433600,-45.083800&mode=d");
    assert.match(l[3].url, /destination=-23\.433600,-45\.083800/);
});

test("endereço de demonstração: perto do centro da cidade, sempre o mesmo; cidade desconhecida não tem rota", () => {
    const a = enderecoDeDemonstracao("lugar-1", "Ubatuba");
    assert.deepEqual(a, enderecoDeDemonstracao("lugar-1", "Ubatuba"));
    const [lat, lng] = CENTRO_DA_CIDADE.Ubatuba;
    assert.ok(Math.abs(a.lat - lat) < 0.02 && Math.abs(a.lng - lng) < 0.02);
    assert.equal(a.confirmadoNoMapa, true);
    assert.equal(enderecoDeDemonstracao("x", "Cidade Inventada"), null);
    assert.equal(enderecoCurto({ rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Ubatuba" }), "Rua A, 10 · Centro, Ubatuba");
});

test("do motor: coordenada inválida não vira ponto; confirmado só com coordenada", () => {
    assert.deepEqual(enderecoDoMotor({ rua: " Rua B ", lat: "-23.5", lng: "-45.1", confirmadoNoMapa: true }).lat, -23.5);
    const ruim = enderecoDoMotor({ lat: "abc", lng: 10, confirmadoNoMapa: true });
    assert.equal(ruim.lat, null);
    assert.equal(ruim.confirmadoNoMapa, false);
    const b = reservaDoPedido({ id: "p1", lugarId: "l", dia: "2026-12-12", horario: "19:30", estado: "aceito", pessoas: 2, inicioEm: "2026-12-12T19:30:00-03:00", duracaoMediaMin: 90, endereco: { lat: -23.4, lng: -45.1, confirmadoNoMapa: true } }, AGORA);
    assert.equal(b.inicioEm, "2026-12-12T19:30:00-03:00");
    assert.equal(b.duracaoMediaMin, 90);
    assert.equal(b.endereco.confirmadoNoMapa, true);
});
