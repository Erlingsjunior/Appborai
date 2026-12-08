/**
 * ⚙️ Preferências da pessoa guardadas no aparelho: como o concierge a trata e o som do sino.
 * Também a régua do chat: região e gasto máximo por item (R$ 200 a R$ 50 mil).
 * E se a pessoa já viu a apresentação (as telas de deslizar da primeira abertura).
 * O tratamento nunca é adivinhado: null = ainda não escolheu (o concierge pergunta no primeiro toque).
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Tratamento } from "@/services/concierge/tratamento";
import { GASTO_MAX, REGIOES_REGUA, type RegiaoRegua } from "@/services/concierge/foco";
import { chaveDoDestino, type Destino } from "@/services/cidades";
import { usePertoStore } from "@/stores/pertoStore";

const CHAVE = "borai.prefs.v1";

/** cidade: a cidade grande da régua (vale no concierge e no Explorar); cidadesUsadas: as últimas escolhidas. */
type Prefs = { tratamento: Tratamento | null; tratamentoComNome: boolean; somDoSino: boolean; regiao: RegiaoRegua; gastoMax: number; viuApresentacao: boolean; cidade: Destino | null; cidadesUsadas: string[] };
type PrefsState = Prefs & {
    carregado: boolean;
    setTratamento: (t: Tratamento) => void;
    /** título e nome juntos ("milorde Erling") */
    setTratamentoComNome: (v: boolean) => void;
    setSomDoSino: (v: boolean) => void;
    setRegiao: (r: RegiaoRegua) => void;
    setGastoMax: (v: number) => void;
    /** escolhe a base da busca (cidade ou país); a região escolhida não muda */
    setCidade: (d: Destino) => void;
    /** tira a cidade (ou o país): a busca volta a valer em todo lugar */
    limparCidade: () => void;
    /** true = já viu (não mostra mais); false = mostra de novo na próxima abertura (chave do Perfil). */
    setViuApresentacao: (v?: boolean) => void;
    hydrate: () => Promise<void>;
};

const salvar = (p: Prefs) => AsyncStorage.setItem(CHAVE, JSON.stringify(p)).catch(() => {});

export const usePrefsStore = create<PrefsState>((set, get) => {
    const prefs = (): Prefs => { const { tratamento, tratamentoComNome, somDoSino, regiao, gastoMax, viuApresentacao, cidade, cidadesUsadas } = get(); return { tratamento, tratamentoComNome, somDoSino, regiao, gastoMax, viuApresentacao, cidade, cidadesUsadas }; };
    return {
    tratamento: null,
    tratamentoComNome: false,
    somDoSino: true,
    regiao: "",
    gastoMax: GASTO_MAX,
    viuApresentacao: false,
    cidade: null,
    cidadesUsadas: [],
    carregado: false,
    setTratamento: (tratamento) => {
        set({ tratamento });
        salvar({ ...prefs(), tratamento });
    },
    setTratamentoComNome: (tratamentoComNome) => {
        set({ tratamentoComNome });
        salvar({ ...prefs(), tratamentoComNome });
    },
    setSomDoSino: (somDoSino) => {
        set({ somDoSino });
        salvar({ ...prefs(), somDoSino });
    },
    setRegiao: (regiao) => {
        set({ regiao });
        salvar({ ...prefs(), regiao });
    },
    setGastoMax: (gastoMax) => {
        set({ gastoMax });
        salvar({ ...prefs(), gastoMax });
    },
    setCidade: (cidade) => {
        // a cidade (ou o país) é a base da busca; a região escolhida continua valendo perto dela
        const nome = chaveDoDestino(cidade);
        const cidadesUsadas = [nome, ...get().cidadesUsadas.filter((x) => x !== nome)].slice(0, 5);
        set({ cidade, cidadesUsadas });
        // escolher uma cidade de viagem desliga o Perto de mim (a base passa a ser a cidade)
        if (usePertoStore.getState().ligado) usePertoStore.getState().setLigado(false);
        salvar({ ...prefs(), cidade, cidadesUsadas });
    },
    limparCidade: () => {
        set({ cidade: null });
        salvar({ ...prefs(), cidade: null });
    },
    setViuApresentacao: (viuApresentacao = true) => {
        set({ viuApresentacao });
        salvar({ ...prefs(), viuApresentacao });
    },
    hydrate: async () => {
        if (get().carregado) return;
        try {
            const raw = await AsyncStorage.getItem(CHAVE);
            const p = raw ? (JSON.parse(raw) as Partial<Prefs>) : {};
            set({ tratamento: p.tratamento ?? null, tratamentoComNome: p.tratamentoComNome === true, somDoSino: p.somDoSino ?? true, regiao: p.regiao && REGIOES_REGUA.includes(p.regiao) ? p.regiao : "", cidade: p.cidade && typeof p.cidade.cidade === "string" ? p.cidade : null, cidadesUsadas: Array.isArray(p.cidadesUsadas) ? p.cidadesUsadas.filter((x) => typeof x === "string").slice(0, 5) : [], gastoMax: typeof p.gastoMax === "number" && p.gastoMax > 0 ? p.gastoMax : GASTO_MAX, viuApresentacao: p.viuApresentacao === true });
        } catch {
            // sem memória do aparelho: segue com o padrão
        }
        set({ carregado: true });
    },
};
});
