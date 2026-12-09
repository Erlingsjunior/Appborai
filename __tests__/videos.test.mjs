import { test } from "node:test";
import assert from "node:assert/strict";
import { limiteDeVideos, slidesDoTopo, videoDaFaixa, videosDoMotor } from "../services/videos.ts";
import { lugarDoMotor } from "../services/motor/formato.ts";

test("limite por tipo: bar/restaurante 4, prestador 2, hospedagem 5, transporte 2", () => {
    assert.equal(limiteDeVideos("negocio_local", "comer"), 4);
    assert.equal(limiteDeVideos("prestador", "bemestar"), 2);
    assert.equal(limiteDeVideos("anfitriao", "hospedagem"), 5);
    assert.equal(limiteDeVideos("transporte", "transporte"), 2);
    // sem o tipo do motor (demonstração), pela categoria
    assert.equal(limiteDeVideos(undefined, "hospedagem"), 5);
    assert.equal(limiteDeVideos(undefined, "beber"), 4);
    assert.equal(limiteDeVideos(undefined, "experiencias"), 2);
});

test("vídeos do motor: só endereço de verdade, sem repetir, até o limite; [] quando não é lista", () => {
    const base = "https://motor.exemplo/videos/";
    const lista = [
        { id: "a", url: base + "a.mp4", capa: base + "a.jpg", duracaoMs: 5200, item: "Chalé do Rio" },
        { id: "b", url: "javascript:alert(1)" },
        { id: "c", url: base + "a.mp4" },
        { id: "d", url: base + "d.mp4", capa: "nada" },
        { id: "e", url: base + "e.mp4" },
    ];
    const v = videosDoMotor(lista, 2);
    assert.deepEqual(v, [
        { id: "a", fonte: base + "a.mp4", capa: base + "a.jpg", duracaoMs: 5200, item: "Chalé do Rio" },
        { id: "d", fonte: base + "d.mp4" },
    ]);
    assert.deepEqual(videosDoMotor(undefined, 4), []);
    assert.deepEqual(videosDoMotor("x", 4), []);
});

test("a página do motor leva os vídeos para o lugar, com o limite do tipo", () => {
    const url = (n) => `https://m.x/videos/${n}.mp4`;
    const p = lugarDoMotor({ id: "p1", nome: "Guia", tipo: "prestador" }, { id: "p1", nome: "Guia", tipo: "prestador", videos: [1, 2, 3].map((n) => ({ id: `v${n}`, url: url(n) })) });
    assert.equal(p.videos.length, 2);
    const sem = lugarDoMotor({ id: "p2", nome: "Bar" }, { id: "p2", nome: "Bar", videos: [] });
    assert.equal(sem.videos, undefined);
});

// tela de 400 × 900, menu de 100: altura útil 800, faixa do meio de 160 a 640 (centro 400)
const TELA = { w: 400, h: 900, menu: 100 };

test("faixa do meio: toca só um, o mais perto do meio; fora da faixa, nenhum", () => {
    const cx = (id, y, x = 0) => ({ id, x, y, w: 380, h: 150 });
    assert.equal(videoDaFaixa([cx("topo", 0), cx("meio", 330), cx("baixo", 520)], TELA), "meio");
    // centro em 75 (acima de 160) e em 715 (abaixo de 640): nenhum toca
    assert.equal(videoDaFaixa([cx("a", 0), cx("b", 640)], TELA), null);
    // cartão de uma lista de lado, fora da tela à direita: não toca
    assert.equal(videoDaFaixa([cx("fora", 330, 500)], TELA), null);
    // medida que falhou (0 × 0) não conta
    assert.equal(videoDaFaixa([{ id: "z", x: 0, y: 330, w: 0, h: 0 }], TELA), null);
});

test("carrossel do topo: capa, vídeos, depois as outras fotos", () => {
    const v = [{ id: "v1", fonte: "x" }];
    assert.deepEqual(
        slidesDoTopo(["f1", "f2"], v).map((s) => (s.tipo === "foto" ? s.foto : s.video.id)),
        ["f1", "v1", "f2"],
    );
    assert.deepEqual(slidesDoTopo([], v).map((s) => s.tipo), ["video"]);
});
