import { test } from "node:test";
import assert from "node:assert/strict";
import { ajustesDoFormulario, perfilVisivel, trocarFoto } from "../services/perfilBorai.ts";
import { dentroDaRegua, ehFoco, fracaoDoGasto, gastoDaFracao, GASTO_MAX, GASTO_MIN, FOCOS, BUSCA_DO_FOCO } from "../services/concierge/foco.ts";

const conta = { uid: "u1", name: "Ana Souza", handle: "@ana", photoURL: "https://x/foto.jpg", bio: "Gosto de trilha", city: "Campinas" };

test("perfil do Boraí vem preenchido da conta única", () => {
    const p = perfilVisivel(conta);
    assert.equal(p.nome, "Ana Souza");
    assert.equal(p.handle, "@ana");
    assert.equal(p.bio, "Gosto de trilha");
    assert.equal(p.cidade, "Campinas");
    assert.equal(p.photoURL, "https://x/foto.jpg");
});

test("o que ficou igual à conta continua seguindo a conta", () => {
    const a = ajustesDoFormulario(conta, { nome: "Ana Souza", bio: "Gosto de trilha", cidade: "Campinas" });
    assert.deepEqual(a, {});
    const b = ajustesDoFormulario(conta, { nome: "Ana", bio: "Gosto de trilha", cidade: " Santos " });
    assert.deepEqual(b, { nome: "Ana", cidade: "Santos" });
    assert.equal(perfilVisivel(conta, b).cidade, "Santos");
    assert.equal(perfilVisivel(conta, b).handle, "@ana");
});

test("nome apagado volta para o da conta", () => {
    const a = ajustesDoFormulario(conta, { nome: "  ", bio: "", cidade: "Campinas" });
    assert.equal(perfilVisivel(conta, a).nome, "Ana Souza");
    assert.equal(perfilVisivel(conta, a).bio, "");
});

test("foto: a padrão é a da Tagged; a do Boraí fica só no Boraí", () => {
    assert.equal(perfilVisivel(conta).photoURL, "https://x/foto.jpg");
    assert.equal(perfilVisivel(conta).fotoDaTagged, true);
    const ilu = { tipo: "ilustracao", cores: ["#fff", "#000"] };
    const so = trocarFoto({}, ilu);
    assert.equal(perfilVisivel(conta, so).photoURL, null);
    assert.equal(perfilVisivel(conta, so).fotoDaTagged, false);
    assert.deepEqual(perfilVisivel(conta, so).cores, ["#fff", "#000"]);
    // foto do celular: só no Boraí
    const cel = trocarFoto(so, { tipo: "arquivo", uri: "file:///foto.jpg" });
    assert.equal(perfilVisivel(conta, cel).photoURL, "file:///foto.jpg");
    // voltar para a da Tagged apaga a do Boraí e nada marca para escrever na Tagged
    const volta = trocarFoto({ ...cel, fotoParaTagged: true }, { tipo: "conta" });
    assert.deepEqual(volta, {});
    assert.equal(perfilVisivel(conta, volta).photoURL, "https://x/foto.jpg");
});

test("régua: região e gasto por item", () => {
    assert.ok(dentroDaRegua({ region: "serra", priceFrom: 150 }, "", 0));
    assert.ok(!dentroDaRegua({ region: "serra", priceFrom: 150 }, "litoral", 0));
    assert.ok(!dentroDaRegua({ region: "serra", priceFrom: 250 }, "serra", 200));
    assert.ok(dentroDaRegua({ region: "serra" }, "serra", 100));
});

test("gasto: régua contínua de R$ 200 a R$ 50 mil, valores redondos", () => {
    assert.equal(gastoDaFracao(0), GASTO_MIN);
    assert.equal(gastoDaFracao(1), GASTO_MAX);
    assert.equal(gastoDaFracao(-3), GASTO_MIN);
    assert.equal(gastoDaFracao(9), GASTO_MAX);
    const meio = gastoDaFracao(0.5);
    assert.ok(meio > 2000 && meio < 4000, String(meio));
    assert.equal(meio % 100, 0);
    assert.equal(gastoDaFracao(0.1) % 10, 0);
    // ida e volta fica no mesmo lugar
    for (const v of [200, 450, 1500, 12000, 50000]) assert.equal(gastoDaFracao(fracaoDoGasto(v)), v);
    // valor antigo "0 = sem limite" vira o fim da régua
    assert.equal(fracaoDoGasto(0), 1);
    // muitos valores diferentes: sem travinhas
    const vistos = new Set();
    for (let i = 0; i <= 200; i++) vistos.add(gastoDaFracao(i / 200));
    assert.ok(vistos.size > 100, String(vistos.size));
});

test("focos: as 11 chaves do motor, cada uma com busca", () => {
    assert.equal(FOCOS.length, 11);
    for (const f of FOCOS) assert.ok(BUSCA_DO_FOCO[f].length > 0);
    assert.ok(ehFoco("negocios"));
    assert.ok(!ehFoco("outra"));
});
