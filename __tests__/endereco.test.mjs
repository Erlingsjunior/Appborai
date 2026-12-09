import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { enderecoAceito, lerMotorJson } from "../services/motor/enderecoRegras.ts";
const src = readFileSync(new URL("../services/motor/endereco.ts", import.meta.url), "utf8") + readFileSync(new URL("../services/motor/enderecoRegras.ts", import.meta.url), "utf8");

test("motor.json: só https em trycloudflare.com ou appborai.com", () => {
    assert.equal(enderecoAceito("https://forecast-going-sega-payday.trycloudflare.com/"), "https://forecast-going-sega-payday.trycloudflare.com");
    assert.equal(enderecoAceito("https://motor.appborai.com"), "https://motor.appborai.com");
    assert.equal(lerMotorJson({ motor: "https://a-b.trycloudflare.com" }), "https://a-b.trycloudflare.com");
    assert.equal(lerMotorJson({ motor: "https://evil.com" }), null);
    for (const ruim of ["http://x.trycloudflare.com", "https://evil.com", "https://trycloudflare.com.evil.com", "javascript:alert(1)", "", 42, null]) assert.equal(enderecoAceito(ruim), null, String(ruim));
});

test("motor.json: lido ao abrir, ao voltar do fundo e numa falha de rede", () => {
    assert.match(src, /https:\/\/appborai\.com\/motor\.json/);
    const layout = readFileSync(new URL("../app/_layout.tsx", import.meta.url), "utf8");
    assert.match(layout, /carregarEndereco\(\)/);
    assert.match(layout, /st !== "active"[\s\S]*atualizarEndereco\(\)/);
    const cliente = readFileSync(new URL("../services/motor/cliente.ts", import.meta.url), "utf8");
    assert.match(cliente, /semConexao\(e\.status\)[\s\S]*atualizarEndereco\(\)/);
    const conc = readFileSync(new URL("../services/concierge/botaiConcierge.ts", import.meta.url), "utf8");
    assert.match(conc, /SemConexao[\s\S]*atualizarEndereco\(\)/);
    assert.doesNotMatch(conc, /process\.env\.EXPO_PUBLIC_BOTAI_MOTOR_URL/);
});

test("demonstração (lugares e viajantes fictícios) ligada: só os lugares reais de fora (mapa, colhidos) ficam de fora", () => {
    assert.match(readFileSync(new URL("../config/demo.ts", import.meta.url), "utf8"), /export const DEMO_PADRAO = true;/);
    assert.match(readFileSync(new URL("../services/soParceiros.ts", import.meta.url), "utf8"), /export const SO_PARCEIROS = true;/);
});
