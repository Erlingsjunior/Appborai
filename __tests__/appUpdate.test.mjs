/**
 * 🚀 Atualização do app: os mesmos casos que a Tagged testa, mais os do Boraí.
 * Nenhum caso pode lançar erro: tudo que falha vira "sem aviso" (null).
 * Não usa internet: o fetch é simulado.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { APK_PADRAO, MANIFEST_URL, checkForUpdate, lerManifesto } from "../services/appUpdate/core.ts";

const resposta = (body, { ok = true, status = 200 } = {}) => async () => ({ ok, status, json: async () => body });

test("versão igual → sem aviso", async () => {
    assert.equal(await checkForUpdate({ instalado: 3, buscar: resposta({ version: "0.1.2", versionCode: 3 }) }), null);
});

test("versão mais velha → sem aviso", async () => {
    assert.equal(await checkForUpdate({ instalado: 3, buscar: resposta({ versionCode: 2 }) }), null);
});

test("versão nova → aviso com versão, APK e novidades; busca sem cache no endereço certo", async () => {
    let chamada;
    const buscar = async (url, init) => {
        chamada = { url, init };
        return { ok: true, status: 200, json: async () => ({ version: "0.1.3", versionCode: 4, apkUrl: "https://github.com/x/borai.apk", notes: ["Explorar novo", "Correções"] }) };
    };
    assert.deepEqual(await checkForUpdate({ instalado: 3, buscar }), {
        version: "0.1.3",
        versionCode: 4,
        apkUrl: "https://github.com/x/borai.apk",
        mandatory: false,
        notes: ["Explorar novo", "Correções"],
    });
    assert.equal(chamada.url, MANIFEST_URL);
    assert.deepEqual(chamada.init, { headers: { "Cache-Control": "no-cache" } });
    assert.match(MANIFEST_URL, /Erlingsjunior\/borai-releases\/releases\/latest\/download\/latest\.json$/);
});

test("sem internet (fetch falha) → sem aviso, sem erro", async () => {
    const buscar = async () => {
        throw new TypeError("Network request failed");
    };
    assert.equal(await checkForUpdate({ instalado: 3, buscar }), null);
});

test("sem fetch nenhum no aparelho → sem aviso", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = undefined; // garante que o teste nunca toca a internet de verdade
    try {
        assert.equal(await checkForUpdate({ instalado: 3 }), null);
    } finally {
        globalThis.fetch = original;
    }
});

test("HTTP de erro (404 do repositório ainda não criado, 504 do GitHub) → sem aviso", async () => {
    assert.equal(await checkForUpdate({ instalado: 3, buscar: resposta(null, { ok: false, status: 404 }) }), null);
    assert.equal(await checkForUpdate({ instalado: 3, buscar: resposta(null, { ok: false, status: 504 }) }), null);
});

test("latest.json quebrado → sem aviso, sem erro", async () => {
    const quebrado = async () => ({ ok: true, status: 200, json: async () => JSON.parse("{ versao: 0.1.3,") });
    assert.equal(await checkForUpdate({ instalado: 3, buscar: quebrado }), null);
    for (const lixo of [null, "texto", 42, [], { version: "9.9.9" }, { versionCode: "abc" }]) {
        assert.equal(await checkForUpdate({ instalado: 3, buscar: resposta(lixo) }), null, JSON.stringify(lixo));
    }
});

test("versão instalada ilegível (0) → nem busca", async () => {
    let buscou = false;
    const buscar = async () => {
        buscou = true;
        return { ok: true, status: 200, json: async () => ({ versionCode: 99 }) };
    };
    assert.equal(await checkForUpdate({ instalado: 0, buscar }), null);
    assert.equal(buscou, false);
});

test("obrigatória só quando mandatory é true de verdade", () => {
    assert.equal(lerManifesto({ versionCode: 4, mandatory: true }, 3).mandatory, true);
    assert.equal(lerManifesto({ versionCode: 4, mandatory: "true" }, 3).mandatory, false);
    assert.equal(lerManifesto({ versionCode: 4 }, 3).mandatory, false);
});

test("novidades por idioma; sem o idioma, usa português; texto solto vira lista vazia; no máximo 6", () => {
    const notes = { pt: ["Novo ícone"], en: ["New icon"], es: ["Nuevo ícono"] };
    assert.deepEqual(lerManifesto({ versionCode: 4, notes }, 3, "en").notes, ["New icon"]);
    assert.deepEqual(lerManifesto({ versionCode: 4, notes }, 3, "es").notes, ["Nuevo ícono"]);
    assert.deepEqual(lerManifesto({ versionCode: 4, notes: { pt: ["Só em português"] } }, 3, "en").notes, ["Só em português"]);
    assert.deepEqual(lerManifesto({ versionCode: 4, notes: "texto solto" }, 3).notes, []);
    assert.equal(lerManifesto({ versionCode: 4, notes: [1, 2, 3, 4, 5, 6, 7, 8] }, 3).notes.length, 6);
});

test("versionCode como texto conta; sem apkUrl (ou apkUrl sem https) usa o APK do release mais novo", () => {
    const r = lerManifesto({ versionCode: "4" }, 3);
    assert.equal(r.versionCode, 4);
    assert.equal(r.apkUrl, APK_PADRAO);
    assert.equal(lerManifesto({ versionCode: 4, apkUrl: "http://inseguro/x.apk" }, 3).apkUrl, APK_PADRAO);
});

test("download: só aceita resposta que é mesmo um APK", async () => {
    const { respostaEhApk, MIN_APK_BYTES } = await import("../services/appUpdate/core.ts");
    assert.equal(respostaEhApk(200, "application/vnd.android.package-archive", 100 * 1024 * 1024), true);
    assert.equal(respostaEhApk(200, "application/octet-stream", MIN_APK_BYTES), true);
    assert.equal(respostaEhApk(504, "text/html", 92), false, "504 do GitHub");
    assert.equal(respostaEhApk(200, "text/html; charset=utf-8", 100 * 1024 * 1024), false, "página HTML");
    assert.equal(respostaEhApk(200, "application/octet-stream", 1024), false, "arquivo minúsculo");
    assert.equal(respostaEhApk(0, "", 0), false, "sem resposta");
});
