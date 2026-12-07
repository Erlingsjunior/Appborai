import { test } from "node:test";
import assert from "node:assert/strict";
import { ajustesDoFormulario, perfilVisivel, trocarFoto } from "../services/perfilBorai.ts";
import { dentroDaRegua, ehFoco, paradaNoPonto, PARADAS_GASTO, FOCOS, BUSCA_DO_FOCO } from "../services/concierge/foco.ts";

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

test("foto: só no Boraí nunca marca o Tagged", () => {
    const ilu = { tipo: "ilustracao", cores: ["#fff", "#000"] };
    const so = trocarFoto({}, ilu, "borai");
    assert.equal(so.fotoParaTagged, false);
    assert.equal(perfilVisivel(conta, so).photoURL, null);
    assert.deepEqual(perfilVisivel(conta, so).cores, ["#fff", "#000"]);
    assert.equal(trocarFoto(so, ilu, "ambos").fotoParaTagged, true);
});

test("régua: região e gasto por item", () => {
    assert.ok(dentroDaRegua({ region: "serra", priceFrom: 150 }, "", 0));
    assert.ok(!dentroDaRegua({ region: "serra", priceFrom: 150 }, "litoral", 0));
    assert.ok(!dentroDaRegua({ region: "serra", priceFrom: 250 }, "serra", 200));
    assert.ok(dentroDaRegua({ region: "serra" }, "serra", 100));
    assert.equal(PARADAS_GASTO[paradaNoPonto(0)], 100);
    assert.equal(PARADAS_GASTO[paradaNoPonto(1)], 0);
    assert.equal(PARADAS_GASTO[paradaNoPonto(2)], 0);
});

test("focos: as 11 chaves do motor, cada uma com busca", () => {
    assert.equal(FOCOS.length, 11);
    for (const f of FOCOS) assert.ok(BUSCA_DO_FOCO[f].length > 0);
    assert.ok(ehFoco("negocios"));
    assert.ok(!ehFoco("outra"));
});
