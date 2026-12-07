import { test } from "node:test";
import assert from "node:assert/strict";
import { codigoDeConvite, LINKS_ESPALHAR, linkDeConvite } from "../config/espalhar.ts";
import pt from "../i18n/pt-BR.json" with { type: "json" };
import en from "../i18n/en.json" with { type: "json" };
import es from "../i18n/es.json" with { type: "json" };

test("espalhar: links vão para a página de download, nunca para o arquivo .apk", () => {
    for (const url of Object.values(LINKS_ESPALHAR)) {
        assert.match(url, /^https:\/\/appborai\.com\//);
        assert.doesNotMatch(url, /\.apk/i);
    }
});

test("espalhar: o código de quem espalhou vai antes do #", () => {
    assert.equal(linkDeConvite("viajante", "@erling.jr"), "https://appborai.com/?c=erling.jr#baixar");
    assert.equal(linkDeConvite("parceiro", "@ana"), "https://appborai.com/parceiro?c=ana");
    assert.equal(linkDeConvite("viajante", ""), "https://appborai.com/#baixar");
    assert.equal(codigoDeConvite("@a b<c>"), "abc");
});

test("espalhar: textos em pt, en e es, sem falar em Airbnb", () => {
    for (const l of [pt, en, es]) {
        const e = l.espalhar;
        for (const k of ["titulo", "dica", "viajante", "viajanteDica", "parceiro", "parceiroDica", "msgViajante", "msgParceiro"]) assert.ok(e[k], k);
        assert.doesNotMatch(JSON.stringify(e), /airbnb/i);
        assert.match(e.msgViajante, /\{link\}/);
        assert.match(e.msgParceiro, /\{link\}/);
    }
});
