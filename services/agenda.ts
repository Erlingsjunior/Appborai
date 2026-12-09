/**
 * 🗓️ Agenda do viajante: as reservas viram uma linha do tempo por dia, com o "a fazer" de cada uma,
 * o aviso de horário apertado e a contagem ("em 2h"). Arquivo puro (sem React Native) para os testes.
 *
 * O horário vem do motor completo (inicioEm/fimEm, com fuso). Reserva antiga, sem ele, usa o dia
 * ("hoje", "amanhã", "12/12") e a hora do aparelho. Sem hora certa, não há aviso nem contagem: nunca chuta.
 */
import type { Booking, Category, Endereco } from "@/types/borai";
import { diaDoPedido } from "@/services/motor/formato";

/** Quanto tempo cada tipo de lugar costuma durar, quando o motor não diz (minutos). */
const DURACAO_PADRAO: Record<Category, number> = {
    comer: 90,
    beber: 120,
    experiencias: 120,
    passeios: 180,
    bemestar: 90,
    cultura: 90,
    hospedagem: 0, // vai até o check-out do dia seguinte
    trabalho: 60,
    transporte: 60,
};

/** Quanto antes sair, quando não sabemos o trajeto (minutos). */
export const SAIR_ANTES_MIN = 25;
/** Menos que isso entre o fim de uma e o começo da outra: "apertado". */
export const FOLGA_MIN = 30;

const HORA = /^(\d{1,2}):(\d{2})$/;

/** A hora em que a reserva começa (Date), ou null se não há hora certa. */
export function inicioDe(b: Pick<Booking, "inicioEm" | "dayLabelKey" | "dateLabel" | "time" | "status" | "sugestao">, agora: Date): Date | null {
    if (b.inicioEm) {
        const d = new Date(b.inicioEm);
        if (!isNaN(d.getTime())) return d;
    }
    const m = HORA.exec(b.time ?? "");
    if (!m) return null;
    const dia = diaDoPedido(b, agora);
    const [a, mes, d] = dia.split("-").map(Number);
    const data = new Date(a, mes - 1, d, Number(m[1]), Number(m[2]));
    // "02/11" de uma reserva já feita é do passado, não do ano que vem
    if (b.status === "feita" && data > agora) data.setFullYear(data.getFullYear() - 1);
    return data;
}

/** A hora em que termina: fimEm do motor, ou início + duração média (hospedagem: check-out às 12h do dia seguinte). */
export function fimDe(b: Pick<Booking, "fimEm" | "duracaoMediaMin">, inicio: Date, categoria: Category): Date {
    if (b.fimEm) {
        const d = new Date(b.fimEm);
        if (!isNaN(d.getTime()) && d > inicio) return d;
    }
    if (b.duracaoMediaMin && b.duracaoMediaMin > 0) return new Date(inicio.getTime() + b.duracaoMediaMin * 60_000);
    if (categoria === "hospedagem") return new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 1, 12, 0);
    return new Date(inicio.getTime() + DURACAO_PADRAO[categoria] * 60_000);
}

/** "AAAA-MM-DD" do dia local (a chave dos dias da agenda). */
export function chaveDoDia(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Os 7 dias da semana de `d`, de segunda a domingo. */
export function diasDaSemana(d: Date): Date[] {
    const seg = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => new Date(seg.getFullYear(), seg.getMonth(), seg.getDate() + i));
}

/** Contagem até começar: "agora", "em 35 min", "em 2h", "em 2h15". null se já passou ou falta mais de 1 dia. */
export function emQuanto(inicio: Date, agora: Date): { min: number } | null {
    const min = Math.round((inicio.getTime() - agora.getTime()) / 60_000);
    if (min < -5 || min > 24 * 60) return null;
    return { min: Math.max(0, min) };
}

export function textoEmQuanto(min: number): { chave: "agora" | "min" | "horas" | "horasMin"; h: number; m: number } {
    if (min <= 0) return { chave: "agora", h: 0, m: 0 };
    if (min < 60) return { chave: "min", h: 0, m: min };
    const h = Math.floor(min / 60);
    const m = min % 60;
    return { chave: m ? "horasMin" : "horas", h, m };
}

/** feita: QR lido na chegada (✓). passou: o horário já foi, sem a chegada registrada. */
export type SituacaoAgenda = "feita" | "passou" | "proxima" | "futura" | "pendente";

export type ItemAgenda = {
    b: Booking;
    inicio: Date | null;
    fim: Date | null;
    dia: string;
    situacao: SituacaoAgenda;
    /** outra reserva bate no horário (sobrepõe) ou fica apertada (menos de 30 min entre uma e outra) */
    choque?: { com: string; tipo: "bate" | "apertado" };
};

const ATIVA = (b: Booking) => b.status !== "recusada" && b.status !== "faltou";

/**
 * Monta a agenda: cada reserva com início, fim, dia e situação; a primeira que ainda vai acontecer é a "proxima".
 * Recusadas e faltas ficam de fora. Reserva sem hora vai para o dia dela como "pendente" (sem contagem).
 */
export function montarAgenda(reservas: Booking[], categoriaDe: (placeId: string) => Category | undefined, agora: Date): ItemAgenda[] {
    const itens: ItemAgenda[] = reservas.filter(ATIVA).map((b) => {
        const inicio = inicioDe(b, agora);
        const fim = inicio ? fimDe(b, inicio, categoriaDe(b.placeId) ?? "experiencias") : null;
        const dia = inicio ? chaveDoDia(inicio) : diaDoPedido(b, agora);
        const situacao: SituacaoAgenda = b.status === "feita" ? "feita" : fim !== null && fim < agora ? "passou" : inicio ? "futura" : "pendente";
        return { b, inicio, fim, dia, situacao };
    });
    itens.sort((x, y) => (x.inicio?.getTime() ?? Date.parse(x.dia)) - (y.inicio?.getTime() ?? Date.parse(y.dia)));
    const proxima = itens.find((i) => i.situacao === "futura");
    if (proxima) proxima.situacao = "proxima";
    // choques entre reservas que ainda vão acontecer, em ordem de início
    const vindo = itens.filter((i) => (i.situacao === "proxima" || i.situacao === "futura") && i.inicio && i.fim);
    for (let k = 1; k < vindo.length; k++) {
        const a = vindo[k - 1];
        const b = vindo[k];
        const folga = (b.inicio!.getTime() - a.fim!.getTime()) / 60_000;
        if (folga < 0) b.choque = { com: a.b.placeId, tipo: "bate" };
        else if (folga < FOLGA_MIN) b.choque = { com: a.b.placeId, tipo: "apertado" };
    }
    return itens;
}

export type Afazer = { id: string; chave: "sair" | "qr" | "confirmar" | "checkin" | "encontro"; hora?: string };

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** O "a fazer" que nasce da reserva: sair a tempo, levar o QR, esperar a confirmação. */
export function afazeres(i: ItemAgenda, categoria: Category | undefined): Afazer[] {
    if (i.situacao === "feita" || i.situacao === "passou") return [];
    const lista: Afazer[] = [];
    if (i.inicio) {
        const sair = new Date(i.inicio.getTime() - SAIR_ANTES_MIN * 60_000);
        lista.push({ id: `${i.b.id}:sair`, chave: i.b.pontoDeEncontro ? "encontro" : "sair", hora: hhmm(sair) });
    }
    if (i.b.status === "confirmada") lista.push({ id: `${i.b.id}:qr`, chave: categoria === "hospedagem" ? "checkin" : "qr" });
    if (i.b.status === "aguardando" || i.b.status === "sugerida") lista.push({ id: `${i.b.id}:confirmar`, chave: "confirmar" });
    return lista;
}

/** Os avisos antes de cada reserva (minutos). */
export const AVISOS_ANTES_MIN = [60, 30, 15];

export type AvisoPlanejado = { id: string; bookingId: string; min: number; quando: Date; inicio: Date };

/**
 * Quais avisos devem existir agora: só reserva CONFIRMADA, com hora certa, e só os que ainda não passaram.
 * O id leva a hora de início: se a reserva muda de horário, o id muda e o aviso antigo é cancelado.
 */
export function planejarAvisos(itens: ItemAgenda[], agora: Date): AvisoPlanejado[] {
    const lista: AvisoPlanejado[] = [];
    for (const i of itens) {
        if (i.b.status !== "confirmada" || !i.inicio || (i.situacao !== "proxima" && i.situacao !== "futura")) continue;
        for (const min of AVISOS_ANTES_MIN) {
            const quando = new Date(i.inicio.getTime() - min * 60_000);
            if (quando.getTime() <= agora.getTime() + 5_000) continue;
            lista.push({ id: `borai-aviso:${i.b.id}:${min}:${i.inicio.getTime()}`, bookingId: i.b.id, min, quando, inicio: i.inicio });
        }
    }
    return lista;
}

/** A rota só sai com o ponto confirmado no mapa e coordenadas de verdade. */
export function temPontoConfirmado(e: Endereco | null | undefined): e is Endereco & { lat: number; lng: number } {
    return !!e && e.confirmadoNoMapa === true && typeof e.lat === "number" && typeof e.lng === "number" && isFinite(e.lat) && isFinite(e.lng) && !(e.lat === 0 && e.lng === 0);
}

/** "Rua das Gaivotas, 120 · Centro, Ubatuba" */
export function enderecoCurto(e: Endereco | null | undefined): string {
    if (!e) return "";
    const rua = [e.rua, e.numero].filter(Boolean).join(", ");
    const onde = [e.bairro, e.cidade].filter(Boolean).join(", ");
    return [rua, onde].filter(Boolean).join(" · ");
}
