/**
 * Ligação com o motor: só as contas de formato (sem internet, sem o motor de verdade).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { categoriaDe, corpoDoPedido, diaDoPedido, juntarCupons, juntarPedidos, lugarDoMotor, paginaDoMotor, regiaoDe, reservaDoPedido, rotuloDoDia, statusDoEstado } from "../services/motor/formato.ts";
import { catalogo } from "../services/catalogo.ts";

const agora = new Date(2026, 11, 7, 10, 0); // 07/12/2026

const lugar = { id: "uid-pousada", nome: "Pousada Maré Mansa", tipo: "anfitriao", subtipo: "pousada", cidade: "Ubatuba", regiao: "litoral", precoAPartirDeBRL: 480, foto: "https://exemplo.test/capa.jpg", media: 4.8, total: 3, visitas: 5, temDesconto: true };

test("lugar da vitrine vira Place marcado como do motor", () => {
    const p = lugarDoMotor(lugar);
    assert.equal(p.id, "uid-pousada");
    assert.equal(p.category, "hospedagem");
    assert.equal(p.region, "litoral");
    assert.equal(p.priceFrom, 480);
    assert.equal(p.photoKey, "https://exemplo.test/capa.jpg");
    assert.equal(p.origem, "motor");
    assert.equal(p.rating, 4.8);
});

test("foto que não é https nem imagem embutida não entra", () => {
    assert.equal(lugarDoMotor({ ...lugar, foto: "http://192.168.0.1/x.jpg" }).photoKey, undefined);
    assert.equal(lugarDoMotor({ ...lugar, foto: "javascript:alert(1)" }).photoKey, undefined);
});

test("categoria e região: subtipo conhecido, senão pelo tipo; região desconhecida vira cidade", () => {
    assert.equal(categoriaDe("negocio_local", "bistro"), "comer");
    assert.equal(categoriaDe("prestador", "inventado"), "experiencias");
    assert.equal(categoriaDe("negocio_local", ""), "cultura");
    assert.equal(regiaoDe("serra"), "serra");
    assert.equal(regiaoDe("lua"), "cidade");
});

test("página do motor: só comentários 4 e 5, idiomas conhecidos e endereço aproximado", () => {
    const pg = paginaDoMotor(
        {
            ...lugar,
            idiomas: ["pt", "fr", "en"],
            localAproximado: { bairro: "Itaguá", cidade: "Ubatuba", regiao: "litoral" },
            avaliacoes: { media: 4.5, total: 2, comentarios: [{ nome: "Ana", nota: 5, texto: "Café da manhã ótimo", em: "2026-10-01T10:00:00Z" }, { nome: "Leo", nota: 3, texto: "frio", em: "2026-11-01T10:00:00Z" }] },
            acessibilidade: true,
        },
        agora,
    );
    assert.deepEqual(pg.idiomas, ["pt", "en"]);
    assert.equal(pg.localAproximado.bairro, "Itaguá");
    assert.equal(pg.comentarios.length, 1);
    assert.equal(pg.comentarios[0].monthsAgo, 2);
    assert.ok(pg.acessibilidade);
});

test("dia do pedido: hoje, amanhã e data que já passou vai para o ano que vem", () => {
    assert.equal(diaDoPedido({ dayLabelKey: "hoje" }, agora), "2026-12-07");
    assert.equal(diaDoPedido({ dayLabelKey: "amanha" }, agora), "2026-12-08");
    assert.equal(diaDoPedido({ dayLabelKey: "data", dateLabel: "24/12" }, agora), "2026-12-24");
    assert.equal(diaDoPedido({ dayLabelKey: "data", dateLabel: "05/01" }, agora), "2027-01-05");
    assert.deepEqual(rotuloDoDia("2026-12-08", agora), { dayLabelKey: "amanha" });
    assert.deepEqual(rotuloDoDia("2027-01-05", agora), { dayLabelKey: "data", dateLabel: "05/01" });
});

test("corpo do pedido leva o tipo de venda, o dia e o horário", () => {
    const corpo = corpoDoPedido({ dayLabelKey: "amanha", time: "14:00", people: 2, detail: { pt: "Quarto casal", en: "", es: "" } }, lugarDoMotor(lugar), agora);
    assert.deepEqual(corpo, { lugarId: "uid-pousada", tipo: "hospedagem", pessoas: 2, item: "Quarto casal", dia: "2026-12-08", horario: "14:00", valorBRL: 480 });
});

test("estado do motor vira o status da reserva", () => {
    assert.equal(statusDoEstado("aguardando"), "aguardando");
    assert.equal(statusDoEstado("aceito"), "confirmada");
    assert.equal(statusDoEstado("chegou"), "feita");
    assert.equal(statusDoEstado("sugerido"), "sugerida");
    assert.equal(statusDoEstado("recusado"), "recusada");
    assert.equal(statusDoEstado("cancelado"), "recusada");
});

test("pedido aceito traz o QR assinado e o código curto; a reserva do aparelho mantém o id", () => {
    const base = { id: "bk-1", placeId: "uid-pousada", dayLabelKey: "amanha", time: "14:00", people: 2, detail: { pt: "Quarto casal", en: "Double", es: "Doble" }, code: "", status: "aguardando", pedidoId: "ped-1" };
    const r = reservaDoPedido({ id: "ped-1", lugarId: "uid-pousada", dia: "2026-12-08", horario: "14:00", estado: "aceito", qr: { codigo: "ped-1.abc.sig", curto: "K7M2QX" }, viajante: { pessoas: 2 } }, agora, base);
    assert.equal(r.id, "bk-1");
    assert.equal(r.status, "confirmada");
    assert.equal(r.qr, "ped-1.abc.sig");
    assert.equal(r.code, "K7M2QX");
    assert.equal(r.detail.en, "Double");
});

test("juntar pedidos: atualiza os conhecidos e traz os que faltam no aparelho", () => {
    const locais = [
        { id: "bk-1", placeId: "a", dayLabelKey: "hoje", time: "20:00", people: 2, detail: { pt: "Mesa", en: "", es: "" }, code: "", status: "aguardando", pedidoId: "ped-1" },
        { id: "bk-demo", placeId: "demo", dayLabelKey: "hoje", time: "19:00", people: 2, detail: { pt: "Mesa", en: "", es: "" }, code: "BRA-ABCD", status: "confirmada" },
    ];
    const pedidos = [
        { id: "ped-1", lugarId: "a", dia: "2026-12-07", horario: "20:00", estado: "sugerido", sugestao: { horario: "21:00" } },
        { id: "ped-2", lugarId: "b", dia: "2026-12-09", horario: "10:00", estado: "chegou", item: "Passeio de barco" },
    ];
    const juntas = juntarPedidos(locais, pedidos, agora);
    assert.equal(juntas.length, 3);
    assert.equal(juntas[0].status, "sugerida");
    assert.deepEqual(juntas[0].sugestao, { horario: "21:00" });
    assert.equal(juntas[1].code, "BRA-ABCD");
    assert.equal(juntas[2].id, "ped-2");
    assert.equal(juntas[2].status, "feita");
    assert.equal(juntas[2].detail.pt, "Passeio de barco");
});

test("juntar cupons: os do motor substituem os do motor; os da demonstração ficam", () => {
    const demo = { id: "c-demo", descontoId: "d-demo", situacao: "valido" };
    const velho = { id: "c-velho", descontoId: "d-1", situacao: "valido", origem: "motor" };
    const sumiu = { id: "c-sumiu", descontoId: "d-2", situacao: "valido", origem: "motor" };
    const juntos = juntarCupons([demo, velho, sumiu], [{ id: "c-novo", descontoId: "d-1", situacao: "usado" }]);
    assert.deepEqual(juntos.map((c) => c.id), ["c-novo", "c-demo"]);
    assert.equal(juntos[0].origem, "motor");
});

test("catálogo: parceiros de verdade primeiro, a demonstração continua, e a página e os descontos vêm do motor", () => {
    const antes = catalogo.places().length;
    const p = lugarDoMotor(lugar);
    const desconto = { id: "d-9", titulo: "10% na diária", alvo: "loja", tipo: "percentual", valor: 10, validoAte: null, ativo: true, tipoVenda: "hospedagem", precoComDescontoBRL: null };
    catalogo.usarDoMotor([p], { [p.id]: { ...lugar, descontos: [desconto, { ...desconto, id: "d-10", ativo: false }], avaliacoes: { comentarios: [] } } });
    try {
        assert.equal(catalogo.places()[0].id, "uid-pousada");
        assert.equal(catalogo.places().length, antes + 1);
        assert.deepEqual(catalogo.descontos(p).map((d) => d.id), ["d-9"]);
        assert.equal(catalogo.photo(p.photoKey)?.source.uri, "https://exemplo.test/capa.jpg");
        assert.equal(catalogo.pagina(p).comentarios.length, 0);
    } finally {
        catalogo.usarDoMotor([], {});
    }
    assert.equal(catalogo.places().length, antes);
});
