import { test } from "node:test";
import assert from "node:assert/strict";
import { jaExistia, motivoDoCadastro, normalizarApelido, pedidoDoCadastro, pedidoDoEmail, problemaNoApelido, SEGUE_AO_NASCER } from "../services/auth/cadastroTagged.ts";

test("o @ segue as regras do cadastro da Tagged (3 a 30, letras, números, ponto e underline)", () => {
    assert.equal(problemaNoApelido("maria.silva_1"), null);
    assert.equal(problemaNoApelido("@maria"), null);
    assert.equal(problemaNoApelido("ab"), "curto");
    assert.equal(problemaNoApelido("a".repeat(31)), "longo");
    assert.equal(problemaNoApelido("maria silva"), "letras");
    assert.equal(problemaNoApelido("joão"), "letras");
});

test("o id do @ no índice da Tagged é minúsculo, sem @ e sem espaço nas pontas", () => {
    assert.equal(normalizarApelido(" @Maria.Silva "), "maria.silva");
});

test("erros do Firebase viram mensagens claras: e-mail já usado, senha fraca, rede", () => {
    assert.equal(motivoDoCadastro("EMAIL_EXISTS"), "emailUsado");
    assert.equal(motivoDoCadastro("WEAK_PASSWORD : Password should be at least 6 characters"), "senhaFraca");
    assert.equal(motivoDoCadastro("INVALID_EMAIL"), "email");
    assert.equal(motivoDoCadastro("TOO_MANY_ATTEMPTS_TRY_LATER"), "tentativas");
    assert.equal(motivoDoCadastro(undefined), "rede");
});

test("@ tomado no meio do caminho (corrida) é reconhecido", () => {
    assert.equal(jaExistia(409, undefined), true);
    assert.equal(jaExistia(400, "FAILED_PRECONDITION"), true);
    assert.equal(jaExistia(503, "UNAVAILABLE"), false);
});

test("o cadastro reserva o @ e cria o perfil num pedido só, como usuário comum da Tagged", () => {
    const p = pedidoDoCadastro("proj", "uid1", " maria@x.com ", "Maria.Silva");
    assert.equal(p.writes.length, 2);
    const [nick, perfil] = p.writes;
    assert.equal(nick.update.name, "projects/proj/databases/(default)/documents/usernames/maria.silva");
    assert.deepEqual(nick.update.fields.userId, { stringValue: "uid1" });
    assert.deepEqual(nick.currentDocument, { exists: false });
    assert.equal(perfil.update.name, "projects/proj/databases/(default)/documents/users/uid1");
    const f = perfil.update.fields;
    assert.deepEqual(f.email, { stringValue: "maria@x.com" });
    assert.deepEqual(f.nickname, { stringValue: "Maria.Silva" });
    assert.deepEqual(f.nicknameLower, { stringValue: "maria.silva" });
    assert.deepEqual(f.name, { stringValue: "Maria.Silva" });
    // as regras da Tagged só aceitam conta nova comum: sem cargo, sem verificado, sem plano
    assert.deepEqual(f.role, { stringValue: "user" });
    assert.deepEqual(f.verified, { booleanValue: false });
    for (const k of ["professional", "professionalType", "lifetimePremium", "premiumUntil", "proSince"]) assert.equal(k in f, false);
    assert.deepEqual(f.following.arrayValue.values.map((v) => v.stringValue), SEGUE_AO_NASCER);
    assert.deepEqual(perfil.currentDocument, { exists: false });
    assert.deepEqual(perfil.updateTransforms.map((t) => t.fieldPath), ["createdAt", "updatedAt"]);
});

test("o e-mail entra no índice em minúsculas", () => {
    const p = pedidoDoEmail("proj", "uid1", " Maria@X.com ");
    assert.equal(p.writes[0].update.name, "projects/proj/databases/(default)/documents/emailIndex/maria@x.com");
});
