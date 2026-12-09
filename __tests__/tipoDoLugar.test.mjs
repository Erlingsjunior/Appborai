import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { linhaDoTipo, nomeDoTipo } from "../services/tipoDoLugar.ts";
import { horarioValido, horariosParaReservar, CHEGADA_HOSPEDAGEM, HORARIOS_COMUNS } from "../services/horarios.ts";

const pt = JSON.parse(readFileSync(new URL("../i18n/pt-BR.json", import.meta.url), "utf8"));
const t = (k) => k.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), pt) ?? k;

test("tipo do lugar: nunca mostra a chave crua 'subtipos.'", () => {
    assert.equal(nomeDoTipo("", t, "hospedagem"), pt.categorias.hospedagem);
    assert.equal(nomeDoTipo(undefined, t, "hospedagem"), pt.categorias.hospedagem);
    assert.equal(nomeDoTipo("coisa-que-nao-existe", t, ""), "");
    assert.equal(linhaDoTipo({ subtype: "", category: "hospedagem", city: "Ubatuba" }, t), `${pt.categorias.hospedagem} · Ubatuba`);
    assert.equal(linhaDoTipo({ subtype: "", city: "Ubatuba" }, t), "Ubatuba");
    const sub = Object.keys(pt.subtipos)[0];
    assert.equal(linhaDoTipo({ subtype: sub, category: "comer", city: "Araras" }, t, "2 km"), `${pt.subtipos[sub]} · Araras · 2 km`);
    for (const l of [linhaDoTipo({ subtype: "", city: "X" }, t), nomeDoTipo("", t)]) assert.ok(!l.includes("subtipos."));
});

test("reserva: sempre há horário para escolher e só sai com horário de verdade", () => {
    assert.deepEqual(horariosParaReservar({ slots: [], category: "hospedagem" }), CHEGADA_HOSPEDAGEM);
    assert.deepEqual(horariosParaReservar({ category: "comer" }), HORARIOS_COMUNS);
    assert.deepEqual(horariosParaReservar({ slots: ["12:00", "", "19:30"], category: "comer" }), ["12:00", "19:30"]);
    assert.equal(horarioValido("19:30"), true);
    for (const v of ["", undefined, "25:00", "hoje"]) assert.equal(horarioValido(v), false);
    const tela = readFileSync(new URL("../app/lugar/[id].tsx", import.meta.url), "utf8");
    assert.match(tela, /if \(!horarioValido\(slot\)\) return;/);
    assert.match(tela, /disabled=\{!horarioValido\(slot\)\}/);
    for (const l of ["pt-BR", "en", "es"]) assert.ok(JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), "utf8")).reservar.escolhaHorario);
});

test("distância: só a de verdade (Perto de mim); nunca a inventada da demonstração, nunca '0 m'", () => {
    const card = readFileSync(new URL("../components/PlaceCard.tsx", import.meta.url), "utf8");
    const pagina = readFileSync(new URL("../app/lugar/[id].tsx", import.meta.url), "utf8");
    for (const src of [card, pagina]) {
        assert.doesNotMatch(src, /distanceKm/, "a distância de exemplo (medida de São Paulo) não aparece");
        assert.doesNotMatch(src, /distanceLabel/);
    }
    assert.match(pagina, /typeof place\.pertoKm === "number" \? textoDistancia\(place\.pertoKm/);
});
