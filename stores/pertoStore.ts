/**
 * 📍 Perto de mim: a permissão, a posição aproximada (só na memória) e os lugares perto, vindos do motor.
 * Guardado no aparelho: só se já perguntamos, se o "Perto de mim" está ligado e a cidade "de casa".
 * A posição NUNCA é guardada (nem histórico de lugares): some quando o app fecha.
 * Negou? O app segue com a cidade escolhida e não pede de novo à força (só se a pessoa tocar em "Perto de mim").
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import type { Place } from "@/types/borai";
import { chamarMotor, motorLigado } from "@/services/motor/cliente";
import { lugarDoMotor, type LugarMotor } from "@/services/motor/formato";
import { arredondar, corpoLugaresPerto, ordenarPorDistancia, posicaoValida, RAIO_FDS_KM, RAIO_HOJE_KM, type Posicao } from "@/services/perto";
import { getLanguage } from "@/services/i18nService";

const CHAVE = "borai.perto.v1";

export type Permissao = "desconhecida" | "permitida" | "negada";

type Guardado = { pediu: boolean; ligado: boolean; casa: string | null; dispensou: boolean };

type PertoState = Guardado & {
    carregado: boolean;
    permissao: Permissao;
    /** posição aproximada (3 casas), só na memória */
    pos: Posicao | null;
    /** até 40 km (hoje) e até 120 km (fim de semana), do mais perto ao mais longe */
    hoje: Place[];
    fds: Place[];
    hydrate: () => Promise<void>;
    /** pede a permissão (só quando a pessoa toca); permitida = liga o Perto de mim */
    pedir: () => Promise<boolean>;
    /** liga/desliga o chip; ligar sem permissão pede (uma vez por toque) */
    setLigado: (v: boolean) => Promise<void>;
    setCasa: (cidade: string | null) => void;
    /** "Agora não" no cartão do Início: não mostra mais o cartão */
    dispensar: () => void;
    /** lê a posição de novo e busca os lugares perto */
    atualizar: () => Promise<void>;
};

const salvar = (g: Guardado) => AsyncStorage.setItem(CHAVE, JSON.stringify(g)).catch(() => {});

async function lerPosicao(): Promise<Posicao | null> {
    try {
        // a última posição conhecida é rápida e basta (aproximada); senão pede uma, com a menor precisão
        const ultima = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 });
        const p = ultima ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest }));
        const pos = p ? { lat: p.coords.latitude, lng: p.coords.longitude } : null;
        return posicaoValida(pos) ? arredondar(pos) : null;
    } catch {
        return null;
    }
}

async function buscarPerto(pos: Posicao, raioKm: number): Promise<Place[]> {
    if (!motorLigado) return [];
    try {
        const r = await chamarMotor<{ lugares?: LugarMotor[] }>("/lugares/perto", { metodo: "POST", corpo: corpoLugaresPerto(pos, raioKm, getLanguage()), ms: 10_000 });
        const lista = Array.isArray(r?.lugares) ? r.lugares.filter((l) => l?.id && l?.nome) : [];
        return ordenarPorDistancia(lista.map((l) => lugarDoMotor(l)));
    } catch {
        return [];
    }
}

export const usePertoStore = create<PertoState>((set, get) => {
    const guardado = (): Guardado => {
        const { pediu, ligado, casa, dispensou } = get();
        return { pediu, ligado, casa, dispensou };
    };
    const mudar = (g: Partial<Guardado>) => {
        set(g);
        salvar({ ...guardado(), ...g });
    };
    return {
        pediu: false,
        ligado: false,
        casa: null,
        dispensou: false,
        carregado: false,
        permissao: "desconhecida",
        pos: null,
        hoje: [],
        fds: [],
        hydrate: async () => {
            if (get().carregado) return;
            try {
                const raw = await AsyncStorage.getItem(CHAVE);
                const g = raw ? (JSON.parse(raw) as Partial<Guardado>) : {};
                set({ pediu: g.pediu === true, ligado: g.ligado === true, casa: typeof g.casa === "string" && g.casa.trim() ? g.casa.trim() : null, dispensou: g.dispensou === true });
            } catch {
                // sem memória do aparelho: segue com o padrão
            }
            set({ carregado: true });
            // só confere a permissão (não pede): se já foi dada, lê a posição
            try {
                const { status } = await Location.getForegroundPermissionsAsync();
                set({ permissao: status === "granted" ? "permitida" : status === "denied" ? "negada" : "desconhecida" });
                if (status === "granted" && get().ligado) await get().atualizar();
            } catch {
                // sem serviço de localização (web antiga, emulador sem GPS): segue sem
            }
        },
        pedir: async () => {
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                const ok = status === "granted";
                set({ permissao: ok ? "permitida" : "negada" });
                mudar({ pediu: true, ligado: ok });
                if (ok) await get().atualizar();
                return ok;
            } catch {
                set({ permissao: "negada" });
                mudar({ pediu: true });
                return false;
            }
        },
        setLigado: async (v) => {
            if (!v) {
                mudar({ ligado: false });
                return;
            }
            if (get().permissao === "permitida") {
                mudar({ ligado: true });
                await get().atualizar();
                return;
            }
            // sem permissão: pede (a pessoa tocou). Negado de novo → liga com a cidade de casa, se houver.
            const ok = await get().pedir();
            if (!ok && get().casa) mudar({ ligado: true });
        },
        setCasa: (casa) => mudar({ casa: casa?.trim() || null, ...(casa ? { ligado: true } : {}) }),
        dispensar: () => mudar({ dispensou: true }),
        atualizar: async () => {
            if (get().permissao !== "permitida") return;
            const pos = await lerPosicao();
            if (!pos) return;
            set({ pos });
            const [hoje, fds] = await Promise.all([buscarPerto(pos, RAIO_HOJE_KM), buscarPerto(pos, RAIO_FDS_KM)]);
            set({ hoje, fds });
        },
    };
});

/** O Perto de mim está valendo agora (ligado e com posição, ou ligado com a cidade de casa). */
export function pertoAtivo(s: Pick<PertoState, "ligado" | "pos" | "casa">): "gps" | "casa" | null {
    if (!s.ligado) return null;
    if (s.pos) return "gps";
    return s.casa ? "casa" : null;
}
