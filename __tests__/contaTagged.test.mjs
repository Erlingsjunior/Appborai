import { test } from "node:test";
import assert from "node:assert/strict";
import { contaDaTagged, motivoDoErro, primeiroNome } from "../services/auth/contaTagged.ts";

// Documento como a API REST do Firestore devolve users/{uid} da Tagged (dados inventados).
const doc = {
    fields: {
        name: { stringValue: "Marina Albuquerque Prado" },
        nickname: { stringValue: "marina.prado" },
        avatar: { stringValue: "https://exemplo.test/avatar.jpg" },
        bio: { stringValue: "Café, trilha e mar" },
        location: { mapValue: { fields: { city: { stringValue: "Ubatuba" }, state: { stringValue: "SP" } } } },
    },
};
const auth = { localId: "uid123", email: "marina@exemplo.test" };

test("perfil da Tagged vira o perfil do Boraí: nome, @, e-mail, foto, bio e cidade", () => {
    const u = contaDaTagged(auth, doc);
    assert.deepEqual(u, {
        uid: "uid123",
        name: "Marina Albuquerque Prado",
        email: "marina@exemplo.test",
        handle: "@marina.prado",
        photoURL: "https://exemplo.test/avatar.jpg",
        bio: "Café, trilha e mar",
        city: "Ubatuba",
    });
});

test("sem o documento da Tagged, entra com o nome da conta", () => {
    const u = contaDaTagged({ ...auth, displayName: "Marina Prado" }, null);
    assert.equal(u.name, "Marina Prado");
    assert.equal(u.photoURL, null);
    assert.equal(u.city, null);
});

test("saudação usa o primeiro nome", () => {
    assert.equal(primeiroNome("Erling Junior"), "Erling");
    assert.equal(primeiroNome("  Ana  "), "Ana");
    assert.equal(primeiroNome(""), "");
    assert.equal(primeiroNome(null), "");
});

test("erros do login viram mensagens claras", () => {
    assert.equal(motivoDoErro("INVALID_LOGIN_CREDENTIALS"), "credenciais");
    assert.equal(motivoDoErro("EMAIL_NOT_FOUND"), "credenciais");
    assert.equal(motivoDoErro("TOO_MANY_ATTEMPTS_TRY_LATER : x"), "tentativas");
    assert.equal(motivoDoErro(undefined), "rede");
});
