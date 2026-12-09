import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { codigoDoQr, codigoValido, cupomDoLugar, erroDoGuardarQr, lerRespostaQr, voltaSegura } from "../services/qr.ts";

test("qr: lê o código do link do site, do borai:// e sozinho", () => {
    assert.equal(codigoDoQr("https://appborai.com/q/AB12-CD34-EF"), "AB12-CD34-EF");
    assert.equal(codigoDoQr("https://www.appborai.com/q/ab12-cd34-ef/?utm=x"), "AB12-CD34-EF");
    assert.equal(codigoDoQr("borai://q/AB12-CD34-EF"), "AB12-CD34-EF");
    assert.equal(codigoDoQr(" ab12-cd34-ef "), "AB12-CD34-EF");
    assert.equal(codigoDoQr("https://outro.com/q/AB12-CD34-EF"), null, "só o site do Boraí");
    assert.equal(codigoDoQr("AB12CD34EF"), null);
    assert.equal(codigoDoQr(undefined), null);
    assert.ok(codigoValido("AB12-CD34-EF"));
    assert.ok(!codigoValido("ab12-cd34-ef"));
});

test("qr: a resposta do motor vira uma das 4 situações", () => {
    assert.deepEqual(lerRespostaQr({ situacao: "ativo", lugar: { id: "l1", nome: "Café" }, desconto: { id: "d1", titulo: "10% no café" } }), { situacao: "ativo", lugar: { id: "l1", nome: "Café" }, desconto: { titulo: "10% no café", id: "d1" } });
    assert.deepEqual(lerRespostaQr({ situacao: "ativo", lugar: { id: "l1" } }), { situacao: "ativo", lugar: { id: "l1" } }, "sem desconto, só a página");
    assert.deepEqual(lerRespostaQr({ situacao: "ativo" }), { situacao: "desconhecido" }, "ativo sem lugar não abre nada");
    assert.deepEqual(lerRespostaQr({ situacao: "virgem", convite: "https://appborai.com/parceiro" }), { situacao: "virgem", convite: "https://appborai.com/parceiro" });
    assert.deepEqual(lerRespostaQr({ situacao: "virgem", convite: "https://golpe.com" }), { situacao: "virgem", convite: "https://appborai.com/parceiro" }, "convite só do site do Boraí");
    assert.deepEqual(lerRespostaQr({ situacao: "pausado", lugar: { id: "x" } }), { situacao: "pausado" });
    assert.deepEqual(lerRespostaQr({ situacao: "qualquer" }), { situacao: "desconhecido" });
    assert.deepEqual(lerRespostaQr(null), { situacao: "desconhecido" });
});

test("qr: respostas de guardar o desconto", () => {
    assert.equal(erroDoGuardarQr(400), "proprio");
    assert.equal(erroDoGuardarQr(404), "semDesconto");
    assert.equal(erroDoGuardarQr(409), "usado");
    assert.equal(erroDoGuardarQr(401), "login");
    assert.equal(erroDoGuardarQr(0), "rede");
});

test("qr: na reserva, o cupom valendo daquele lugar (o que vence antes)", () => {
    const d = (titulo) => ({ titulo });
    const cupons = [
        { lugarId: "l1", situacao: "usado", validoAte: "2026-12-10", desconto: d("usado") },
        { lugarId: "l1", situacao: "valido", validoAte: "2026-12-20", desconto: d("depois") },
        { lugarId: "l1", situacao: "valido", validoAte: "2026-12-15", desconto: d("antes") },
        { lugarId: "l2", situacao: "valido", validoAte: "2026-12-11", desconto: d("outro") },
    ];
    assert.equal(cupomDoLugar(cupons, "l1").desconto.titulo, "antes");
    assert.equal(cupomDoLugar(cupons, "l3"), undefined);
});

test("qr: depois do login só volta para um QR do próprio app", () => {
    assert.equal(voltaSegura("/q/AB12-CD34-EF"), "/q/AB12-CD34-EF");
    assert.equal(voltaSegura("https://mal.com"), null);
    assert.equal(voltaSegura("/perfil"), null);
});

test("qr: App Link do appborai.com/q/ e textos nos 3 idiomas", () => {
    const app = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));
    const f = app.expo.android.intentFilters.find((x) => x.autoVerify);
    assert.deepEqual(f.data, [{ scheme: "https", host: "appborai.com", pathPrefix: "/q/" }]);
    assert.equal(app.expo.scheme, "borai");
    for (const l of ["pt-BR", "en", "es"]) {
        const j = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8"));
        for (const k of ["descontoDeste", "guardar", "virgemTitulo", "virarParceiro", "pausadoTitulo", "desconhecidoTitulo", "naReserva"]) assert.ok(j.qr?.[k]?.trim(), `${l} qr.${k}`);
        for (const k of ["proprio", "semDesconto", "usado", "login", "rede"]) assert.ok(j.qr.erros[k]?.trim(), `${l} qr.erros.${k}`);
        assert.ok(j.qr.naReserva.includes("{titulo}"));
    }
});

test("login de teste: só com o motor na própria máquina", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../services/auth/taggedAuth.ts", import.meta.url), "utf8");
    const corpo = src.match(/export function modoTeste[\s\S]*?\n\}/)[0].replace(/export function modoTeste\(uid: string \| undefined, motor: string \| undefined\): string \| null/, "return function (uid, motor)");
    const modoTeste = new Function(corpo + "")();
    assert.equal(modoTeste("viajante-teste", "http://10.0.2.2:3011"), "viajante-teste");
    assert.equal(modoTeste("viajante-teste", "http://localhost:3011/"), "viajante-teste");
    assert.equal(modoTeste("viajante-teste", "https://motor.exemplo.com"), null, "motor de verdade: nunca");
    assert.equal(modoTeste("", "http://10.0.2.2:3011"), null);
    assert.equal(modoTeste(undefined, undefined), null);
});
