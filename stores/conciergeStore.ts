/**
 * 🛎️ Conversas com o concierge.
 * Cada vez que a pessoa pede algo pelo campo do Início ou pelo balão do topo, começa uma
 * conversa nova. As antigas ficam na lista (dá para arquivar ou apagar) e ficam salvas no aparelho.
 * A memória da pessoa (gostos, favoritos) não mora aqui: ela continua guardada à parte.
 */
import { create } from "zustand";
import { chaveDoDestino } from "@/services/cidades";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { concierge, type ConciergeMessage, type ConciergeRequest } from "@/services/concierge";
import { getLanguage, t, tList } from "@/services/i18nService";
import { catalogo } from "@/services/catalogo";
import { useAuthStore } from "@/stores/authStore";
import { novaConversa, tituloDaConversa, type Conversa } from "@/services/concierge/conversas";
import { falaDeChegada, tratamentoDaResposta, vocativo, TRATAMENTOS, type Tratamento } from "@/services/concierge/tratamento";
import { usePrefsStore } from "@/stores/prefsStore";
import type { Foco } from "@/services/concierge/foco";
import { escolhidosEmOrdem } from "@/services/concierge/panorama";
import { planoDasEscolhas } from "@/services/concierge/mockConcierge";
import { useBookingsStore } from "@/stores/bookingsStore";
import { useDicasStore } from "@/stores/dicasStore";
import { usePertoStore } from "@/stores/pertoStore";
import { baseDoPedido } from "@/services/perto";
import type { Place } from "@/types/borai";

const CHAVE = "borai.conversas.v1";

type ConciergeState = {
    conversas: Conversa[];
    atual: string | null;
    /** mensagens da conversa aberta */
    messages: ConciergeMessage[];
    /** foco da conversa aberta ("negocios", "cultura"…), ou null */
    foco: Foco | null;
    /** texto que chega pronto no campo do chat (tocou um pedido pronto do Início), sem enviar */
    rascunho: string;
    typing: boolean;
    carregado: boolean;
    /** extra.negocios: o compromisso do cartão "Sua agenda" (foco Negócios) */
    send: (text: string, extra?: { negocios?: ConciergeRequest["negocios"] }) => Promise<void>;
    /** abre a conversa atual (ou começa uma) com a boas-vindas */
    greet: () => void;
    /** começa uma conversa nova (a de agora vai para a lista) */
    nova: () => void;
    /** tocou o sino: conversa nova com uma fala de chegada (ou a pergunta do tratamento, na 1ª vez) */
    chamar: () => void;
    /** tocou um atalho do Início: conversa nova com o foco, fala local, espera a pessoa escrever */
    focar: (foco: Foco) => void;
    /** tira o foco da conversa aberta (o ✕ do selo) */
    tirarFoco: () => void;
    /** abre conversa nova com o texto pronto no campo, sem enviar */
    rascunhar: (texto: string) => void;
    limparRascunho: () => void;
    abrir: (id: string) => void;
    arquivar: (id: string, arquivada?: boolean) => void;
    apagar: (id: string) => void;
    hydrate: () => Promise<void>;
    /** Dicas novas chegaram: troca os chips da conversa aberta enquanto a pessoa ainda não escreveu nada. */
    trocarDicas: () => void;
    /** Panorama: escolhe 1 lugar na etapa (sem mandar mensagem). Tocar de novo no escolhido desmarca. */
    escolher: (msgId: string, group: string, placeId: string) => void;
    /** Panorama: "Reservar os escolhidos". Cada escolhido vira um pedido ao lugar ("aguardando"). */
    reservarEscolhidos: (msgId: string, escolhidasIniciais?: Record<string, string>) => void;
};

let seq = 0;

const lang = () => {
    const l = getLanguage();
    return l === "en" ? "en" : l === "es" ? "es" : "pt";
};

/** Pedidos prontos do começo da conversa: as dicas novas do motor; sem elas, as conversas da pasta demo/. */
function starters(): string[] {
    const doMotor = useDicasStore.getState().dicas;
    if (doMotor.length) return doMotor.slice(0, 4).map((c) => c.ask[lang()]);
    const ready = catalogo.conversations();
    if (ready.length) return ready.slice(0, 4).map((c) => c.ask[lang()]);
    return [t("concierge.exemploPedido")];
}

const boasVindas = (): ConciergeMessage => ({
    id: `boas-vindas-${Date.now()}`,
    role: "concierge",
    text: t(catalogo.places().length ? "concierge.boasVindas" : "concierge.boasVindasSemParceiros"),
    at: Date.now(),
    quickReplies: starters(),
});

/** Rótulos dos chips de tratamento e a forma de cada um dentro da frase, na língua do app. */
const rotulos = () => Object.fromEntries(TRATAMENTOS.map((k) => [k, t(`sino.rotulos.${k}`)])) as Record<Exclude<Tratamento, "">, string>;
const palavras = () => Object.fromEntries(TRATAMENTOS.filter((k) => k !== "nome").map((k) => [k, t(`sino.palavras.${k}`)]));
const nomeDaPessoa = () => useAuthStore.getState().user?.name ?? "";
const trat = () => vocativo(usePrefsStore.getState().tratamento, palavras(), nomeDaPessoa(), usePrefsStore.getState().tratamentoComNome);

/** Fala local do sino (não gasta a IA): pede o tratamento na 1ª vez, depois sorteia uma chegada. */
const chegada = (): ConciergeMessage => {
    const agora = Date.now();
    if (usePrefsStore.getState().tratamento === null)
        return { id: `sino-${agora}`, role: "concierge", text: t("sino.perguntaTratamento"), at: agora, quickReplies: Object.values(rotulos()), pedeTratamento: true };
    return { id: `sino-${agora}`, role: "concierge", text: falaDeChegada(tList("sino.chegada"), trat()), at: agora, quickReplies: starters() };
};

/** Só guarda conversas em que a pessoa disse alguma coisa. */
function salvar(conversas: Conversa[]) {
    const uteis = conversas.filter((c) => c.messages.some((m) => m.role === "viajante"));
    AsyncStorage.setItem(CHAVE, JSON.stringify(uteis)).catch(() => {});
}

export const useConciergeStore = create<ConciergeState>((set, get) => {
    /** troca as mensagens da conversa aberta e atualiza título e data */
    const mudar = (fn: (msgs: ConciergeMessage[]) => ConciergeMessage[], extra: Partial<ConciergeState> = {}) => {
        const { conversas, atual } = get();
        const lista = conversas.map((c) => {
            if (c.id !== atual) return c;
            const messages = fn(c.messages);
            return { ...c, messages, updatedAt: Date.now(), title: tituloDaConversa(messages, t("conversas.semTitulo")) };
        });
        const aberta = lista.find((c) => c.id === atual);
        set({ conversas: lista, messages: aberta?.messages ?? [], ...extra });
        salvar(lista);
    };

    const comecar = (primeira: ConciergeMessage = boasVindas(), foco: Foco | null = null) => {
        const c = novaConversa(primeira, t("conversas.semTitulo"), Date.now(), foco ?? undefined);
        // Conversa vazia (só a boas-vindas) não vira item da lista: é trocada pela nova.
        const resto = get().conversas.filter((x) => x.messages.some((m) => m.role === "viajante"));
        set({ conversas: [c, ...resto], atual: c.id, messages: c.messages, foco });
    };

    return {
        conversas: [],
        atual: null,
        messages: [],
        foco: null,
        rascunho: "",
        typing: false,
        carregado: false,

        hydrate: async () => {
            if (get().carregado) return;
            try {
                const raw = await AsyncStorage.getItem(CHAVE);
                const salvas = raw ? (JSON.parse(raw) as Conversa[]) : [];
                if (Array.isArray(salvas)) set({ conversas: [...get().conversas, ...salvas.filter((s) => !get().conversas.some((c) => c.id === s.id))] });
            } catch {
                // sem memória do aparelho: segue com a lista vazia
            }
            set({ carregado: true });
        },

        greet: () => {
            const { atual, conversas } = get();
            const aberta = conversas.find((c) => c.id === atual && !c.archived);
            if (aberta) set({ messages: aberta.messages, foco: (aberta.focus as Foco) ?? null });
            else comecar();
        },

        nova: () => comecar(),

        trocarDicas: () => {
            const { messages } = get();
            if (messages.some((m) => m.role === "viajante")) return;
            let i = -1;
            messages.forEach((m, k) => {
                if (m.role === "concierge" && !m.pedeTratamento && (m.quickReplies?.length ?? 0) > 0) i = k;
            });
            if (i < 0) return;
            const novas = starters();
            mudar((msgs) => msgs.map((m, k) => (k === i ? { ...m, quickReplies: novas } : m)));
        },

        chamar: () => comecar(chegada()),

        focar: (foco) => {
            const agora = Date.now();
            comecar({ id: `foco-${agora}`, role: "concierge", text: t(`foco.boasVindas.${foco}`, { trat: trat() }), at: agora }, foco);
        },

        tirarFoco: () => {
            const lista = get().conversas.map((c) => (c.id === get().atual ? { ...c, focus: undefined } : c));
            set({ conversas: lista, foco: null });
            salvar(lista);
        },

        rascunhar: (texto) => {
            comecar();
            set({ rascunho: texto });
        },

        limparRascunho: () => set({ rascunho: "" }),

        abrir: (id) => {
            const c = get().conversas.find((x) => x.id === id);
            if (c) set({ atual: id, messages: c.messages, foco: (c.focus as Foco) ?? null });
        },

        arquivar: (id, arquivada = true) => {
            const lista = get().conversas.map((c) => (c.id === id ? { ...c, archived: arquivada } : c));
            set({ conversas: lista, ...(get().atual === id && arquivada ? { atual: null, messages: [] } : {}) });
            salvar(lista);
        },

        apagar: (id) => {
            const lista = get().conversas.filter((c) => c.id !== id);
            set({ conversas: lista, ...(get().atual === id ? { atual: null, messages: [] } : {}) });
            salvar(lista);
        },

        escolher: (msgId, group, placeId) => {
            mudar((msgs) =>
                msgs.map((m) => {
                    if (m.id !== msgId || m.reservas) return m;
                    const atual = { ...(m.escolhidas ?? {}) };
                    if (atual[group] === placeId) delete atual[group];
                    else atual[group] = placeId;
                    return { ...m, escolhidas: atual };
                }),
            );
        },

        reservarEscolhidos: (msgId, escolhidasIniciais) => {
            const msgs = get().messages;
            const i = msgs.findIndex((m) => m.id === msgId);
            const m = msgs[i];
            if (!m?.options?.length || m.reservas) return;
            const escolhidas = m.escolhidas ?? escolhidasIniciais ?? {};
            const lugares = escolhidosEmOrdem(m.options, escolhidas)
                .map((id) => catalogo.place(id))
                .filter((p): p is Place => !!p);
            const plano = planoDasEscolhas(msgs, i, lugares, getLanguage());
            if (!plano) return;
            const ids = useBookingsStore.getState().bookPlan(plano);
            mudar((lista) => lista.map((x) => (x.id === msgId ? { ...x, escolhidas, reservas: ids } : x)));
        },

        send: async (text, extra) => {
            const clean = text.trim();
            if (!clean) return;
            if (!get().atual) comecar();
            const history = get().messages;
            const mine: ConciergeMessage = { id: `v-${Date.now()}-${seq++}`, role: "viajante", text: clean, at: Date.now() };
            const conversa = get().atual;
            // Resposta à pergunta do tratamento: guarda e responde aqui mesmo, sem a IA.
            const ultima = history[history.length - 1];
            const escolhido = ultima?.pedeTratamento ? tratamentoDaResposta(clean, rotulos()) : null;
            if (escolhido) {
                usePrefsStore.getState().setTratamento(escolhido);
                const ok: ConciergeMessage = { id: `sino-ok-${Date.now()}`, role: "concierge", text: t("sino.combinado", { trat: trat() }), at: Date.now(), quickReplies: starters() };
                mudar((msgs) => [...msgs, mine, ok]);
                return;
            }
            mudar((msgs) => [...msgs, mine], { typing: true });
            try {
                const prefs = usePrefsStore.getState();
                // a cidade (ou o país) escolhida é a base; a região vale perto dela
                const destino = prefs.cidade ?? undefined;
                const res = await concierge.send({
                    conversationId: conversa ?? "conversa",
                    travellerId: useAuthStore.getState().user?.uid ?? "visitante",
                    language: getLanguage(),
                    // Cidade sem cidade escolhida = qualquer cidade grande: sem nome, para o motor não filtrar por "Estado de São Paulo"
                    city: destino ? chaveDoDestino(destino) : prefs.regiao === "cidade" ? "" : "Estado de São Paulo",
                    text: clean,
                    history,
                    treatment: usePrefsStore.getState().tratamento ?? "",
                    travellerName: nomeDaPessoa(),
                    focus: get().conversas.find((c) => c.id === conversa)?.focus ?? "",
                    region: prefs.regiao,
                    budgetMax: prefs.gastoMax,
                    ...(destino ? { destino } : {}),
                    // Perto de mim: a posição aproximada (ou a cidade de casa) só neste pedido; não entra no histórico salvo
                    ...baseDoPedido({ ...usePertoStore.getState(), destino }),
                    ...(extra?.negocios ? { negocios: extra.negocios } : {}),
                });
                // Se a pessoa trocou de conversa enquanto esperava, a resposta vai para a conversa certa.
                if (get().atual !== conversa) {
                    const lista = get().conversas.map((c) => (c.id === conversa ? { ...c, messages: [...c.messages, ...res.messages], updatedAt: Date.now() } : c));
                    set({ conversas: lista, typing: false });
                    salvar(lista);
                    return;
                }
                mudar((msgs) => [...msgs, ...res.messages], { typing: false });
            } catch {
                mudar((msgs) => [...msgs, { id: `e-${Date.now()}`, role: "concierge", text: t("concierge.semConexao"), at: Date.now() }], { typing: false });
            }
        },
    };
});
