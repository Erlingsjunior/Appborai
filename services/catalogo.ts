/**
 * 📚 Catálogo — de onde vêm lugares, viajantes e reservas.
 *
 *  MODO_DEMO ligado    → dados inventados da pasta demo/ (sempre os mesmos).
 *  MODO_DEMO desligado → dados de verdade. Enquanto o servidor não existe, as
 *                        listas vêm vazias e as telas mostram "Seja o primeiro".
 *
 * As telas só falam com este arquivo; nenhuma tela importa demo/ direto.
 */
import type { FotoRef } from "@/components/UI/FocusImage";
import { MODO_DEMO } from "@/config/demo";
import type { Booking, Desconto, DemoConversation, Place, Traveller, Txt, VideoCurto } from "@/types/borai";
import { perfilDaPessoa } from "@/services/perfil";
import { VIDEOS_DEMO } from "@/demo";
import { limiteDeVideos } from "@/services/videos";
import { CONVERSAS_PRONTAS, descontosDemo, FOTOS, FOTOS_FOCO, FOTOS_MEDIDAS, gerarDemo, paginaDemo } from "@/demo";
import { respondeRapido } from "@/services/concierge/panorama";
import { fotoValida, paginaDoMotor, type PaginaMotor } from "@/services/motor/formato";

const demo = MODO_DEMO ? gerarDemo() : null;

/**
 * Página do parceiro (o mesmo formato da `Pagina` do app Boraí Parceiro e de `GET /lugares/:id` no motor).
 * Campos que o parceiro ainda não preencheu ficam vazios, e a tela simplesmente não mostra a seção.
 * O endereço é sempre aproximado: a rua só vai com a reserva aceita.
 */
export type PaginaParceiro = {
    anfitriao?: { nome: string; desde?: string; texto: Txt };
    inclui: Txt[];
    idiomas: ("pt" | "en" | "es")[];
    localAproximado: { bairro?: string; cidade: string; regiao: string };
    /** só a equipe do Boraí marca; enquanto for false, o selo não aparece */
    verificado: boolean;
    tempoRespostaMin: number | null;
    respondeRapido: boolean;
    acessibilidade: Txt | null;
    /** só notas 4 e 5 (celebrações); nota baixa vira conselho, só para o dono */
    comentarios: { id: string; nome: string; nota: number; texto: Txt; monthsAgo: number }[];
};

/** Dados de verdade: chegam do servidor (Firestore / motor do BotAí) quando existir. */
const real = {
    places: [] as Place[],
    travellers: [] as Traveller[],
    bookings: [] as Booking[],
};

/** Parceiros de verdade da vitrine do motor (quem preenche é o motorStore). */
const vivos = {
    places: [] as Place[],
    paginas: {} as Record<string, PaginaMotor>,
};

/** Foto que veio do motor (endereço): o tamanho certo ainda não é conhecido, o corte usa o centro. */
const fotoDoMotor = (url: string): FotoRef => ({ source: { uri: url }, width: 1200, height: 900 });

export type AuthLike = { uid: string; name: string; handle: string } | null;

export const catalogo = {
    demo: MODO_DEMO,

    /** O motorStore chama ao receber a vitrine ou a página de um parceiro. */
    usarDoMotor(places: Place[], paginas: Record<string, PaginaMotor>) {
        vivos.places = places;
        vivos.paginas = paginas;
    },

    /** A página completa do parceiro de verdade já chegou? */
    paginaDoMotor(id: string): PaginaMotor | undefined {
        return vivos.paginas[id];
    },

    places(): Place[] {
        // parceiros de verdade primeiro; a demonstração continua logo depois
        const base = demo ? demo.places : real.places;
        if (!vivos.places.length) return base;
        const ids = new Set(vivos.places.map((p) => p.id));
        return [...vivos.places, ...base.filter((p) => !ids.has(p.id))];
    },

    place(id: string): Place | undefined {
        return this.places().find((p) => p.id === id);
    },

    travellers(): Traveller[] {
        return demo ? demo.travellers : real.travellers;
    },

    traveller(id: string): Traveller | undefined {
        return this.travellers().find((t) => t.id === id);
    },

    /**
     * Quem está usando o app: SEMPRE a pessoa logada (nome e @ da conta Tagged).
     * A demonstração nunca troca quem está logado; ela só preenche os outros viajantes e os lugares.
     * Os números contam só as visitas comprovadas da própria pessoa.
     */
    me(user: AuthLike, feitas: { cidade: string }[] = []): Traveller {
        return perfilDaPessoa(user, feitas);
    },

    initialBookings(): Booking[] {
        return demo ? demo.bookings : real.bookings;
    },

    conversations(): DemoConversation[] {
        return demo ? CONVERSAS_PRONTAS : [];
    },

    /** Foto com tamanho original e ponto de foco (para o corte pelo assunto). */
    photo(key?: string): FotoRef | undefined {
        if (!key) return undefined;
        const url = fotoValida(key);
        if (url) return fotoDoMotor(url);
        if (!demo) return undefined;
        const source = FOTOS[key];
        const medida = FOTOS_MEDIDAS[key];
        if (!source || !medida) return undefined;
        return { source, width: medida[0], height: medida[1], focus: FOTOS_FOCO[key] };
    },

    /** Vídeos curtos do lugar: os do motor; na demonstração, os do tipo do lugar (até o limite do tipo). */
    videos(place: Place): VideoCurto[] {
        if (place.origem === "motor") return place.videos ?? [];
        if (!demo) return [];
        return (VIDEOS_DEMO[place.subtype] ?? []).slice(0, limiteDeVideos(undefined, place.category));
    },

    /** Fotos da galeria do lugar (capa primeiro), só as que existem no banco. */
    gallery(place: Place): FotoRef[] {
        if (place.origem === "motor") return [...new Set([place.photoKey, ...(place.gallery ?? [])].filter(Boolean) as string[])].map((k) => catalogo.photo(k)).filter((f): f is FotoRef => !!f);
        if (!demo) return [];
        const keys = [...new Set([place.photoKey, ...(place.gallery ?? [])].filter(Boolean) as string[])];
        return keys.map((k) => catalogo.photo(k)).filter((f): f is FotoRef => !!f);
    },

    pagina(place: Place): PaginaParceiro {
        if (place.origem === "motor") {
            const p = vivos.paginas[place.id];
            const doMotor = p ? paginaDoMotor(p, new Date()) : null;
            return {
                anfitriao: doMotor?.anfitriao,
                inclui: doMotor?.inclui ?? [],
                idiomas: doMotor?.idiomas ?? ["pt"],
                localAproximado: doMotor?.localAproximado ?? { cidade: place.city, regiao: place.region },
                verificado: doMotor?.verificado ?? false,
                tempoRespostaMin: doMotor?.tempoRespostaMin ?? null,
                respondeRapido: respondeRapido(doMotor?.tempoRespostaMin),
                acessibilidade: doMotor?.acessibilidade ?? null,
                comentarios: doMotor?.comentarios ?? [],
            };
        }
        const extra = demo ? paginaDemo(place) : null;
        // Na demonstração, longe do mar não aparece comentário falando de praia.
        const doMar = (r: { text: Txt }) => place.region !== "litoral" && /\b(mar|praias?|areia|ondas?)\b/i.test(r.text.pt);
        const celebracoes = place.reviews.filter((r) => r.kind === "celebracao" && r.stars >= 4);
        const semMar = celebracoes.filter((r) => !doMar(r));
        const comentarios = (semMar.length ? semMar : celebracoes)
            .map((r) => ({ id: r.id, nome: this.traveller(r.authorId)?.name ?? "", nota: r.stars, texto: r.text, monthsAgo: r.monthsAgo }))
            .filter((r) => r.nome);
        return {
            anfitriao: extra?.anfitriao,
            inclui: extra?.inclui ?? [],
            idiomas: extra?.idiomas ?? ["pt"],
            localAproximado: extra?.localAproximado ?? { cidade: place.city, regiao: place.region },
            verificado: extra?.verificado ?? false,
            tempoRespostaMin: extra?.tempoRespostaMin ?? null,
            respondeRapido: respondeRapido(extra?.tempoRespostaMin),
            acessibilidade: extra?.acessibilidade ?? null,
            comentarios,
        };
    },

    /**
     * Descontos ativos do lugar (`GET /lugares/:id` → descontos). Fora da demonstração,
     * enquanto o app não fala com o motor, a lista vem vazia e a página não mostra a seção.
     */
    descontos(place: Place): Desconto[] {
        if (place.origem === "motor") return (vivos.paginas[place.id]?.descontos ?? []).filter((d) => d.ativo);
        return demo ? descontosDemo(place).filter((d) => d.ativo) : [];
    },

    /** Resposta que o dono escolheu publicar junto com um conselho ("Ouvimos e mudamos"). */
    ownerReply(place: Place): Txt | undefined {
        if (!demo) return undefined;
        if (!place.reviews.some((r) => r.kind === "conselho" && r.ownerReplied)) return undefined;
        const i = place.id.length % demo.ownerReplies.length;
        return demo.ownerReplies[i];
    },
};
