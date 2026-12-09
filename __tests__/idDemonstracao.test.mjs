import { test } from "node:test";
import assert from "node:assert/strict";
import { idDaDemonstracao } from "../services/idDemonstracao.ts";

const tem = (id) => id === "pousada-bambuzal-sereno";

test("link ou concierge com 'demo-x' abre a página completa da demonstração do aparelho", () => {
    assert.equal(idDaDemonstracao("demo-pousada-bambuzal-sereno", true, tem), "pousada-bambuzal-sereno");
});

test("parceiro de verdade e lugar que o aparelho não tem seguem com o id do motor", () => {
    assert.equal(idDaDemonstracao("parceiro-123", true, tem), "parceiro-123");
    assert.equal(idDaDemonstracao("demo-outro-lugar", true, tem), "demo-outro-lugar");
});

test("demonstração desligada: não troca nada", () => {
    assert.equal(idDaDemonstracao("demo-pousada-bambuzal-sereno", false, tem), "demo-pousada-bambuzal-sereno");
    assert.equal(idDaDemonstracao(undefined, true, tem), "");
});
