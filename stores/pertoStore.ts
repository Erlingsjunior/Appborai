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
import { arredondar, comPrazo, corpoLugaresPerto, ordenarPorDistancia, posicaoValida, PRAZO_POSICAO_MS, RAIO_FDS_KM, RAIO_HOJE_KM, type Posicao } from "@/services/perto";
import { getLanguage } from "@/services/i18nService";
import { catalogo } from "@/services/catalogo";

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
    // 1) a última posição conhecida é rápida e basta (aproximada);
    // 2) senão pede uma com precisão média e prazo; 3) por fim o GPS, também com prazo.
    // (A precisão "mais baixa" depende só da rede/Wi-Fi: sem ela, o pedido ficava esperando para sempre.)
    const tentativas: (() => Promise<Location.LocationObject | null>)[] = [
        () => Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 }),
        () => comPrazo(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), PRAZO_POSICAO_MS),
        () => comPrazo(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), PRAZO_POSICAO_MS),
    ];
    for (const tentar of tentativas) {
        try {
            const p = await tentar();
            const pos = p ? { lat: p.coords.latitude, lng: p.coords.longitude } : null;
            if (posicaoValida(pos)) return arredondar(pos);
        } catch {
            // segue para a próxima tentativa
        }
    }
    return null;
}

async function buscarPerto(pos: Posicao, raioKm: number): Promise<Place[]> {
    if (!motorLigado) return [];
    try {
        const r = await chamarMotor<{ lugares?: LugarMotor[] }>("/lugares/perto", { metodo: "POST", corpo: corpoLugaresPerto(pos, raioKm, getLanguage()), ms: 10_000 });
        const lista = Array.isArray(r?.lugares) ? r.lugares.filter((l) => l?.id && l?.nome) : [];
        // lugar de exemplo do motor ("demo-x") que a demonstração do aparelho já tem: usa a página completa (fotos), com a distância medida
        return ordenarPorDistancia(
            lista.map((l) => {
                const lugar = lugarDoMotor(l);
                const local = catalogo.demo && l.id.startsWith("demo-") ? catalogo.place(l.id.slice(5)) : undefined;
                return local && local.origem !== "motor" ? { ...local, pertoKm: lugar.pertoKm } : lugar;
            }),
        );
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
