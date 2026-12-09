/**
 * 🎬 Qual vídeo da lista está tocando. Cada vídeo visível numa tela em foco se registra com um "medidor"
 * (onde ele está na janela); a cada rolagem, e de tempos em tempos enquanto houver vídeo na tela,
 * medimos todos e escolhemos UM: o que está na faixa do meio (services/videos.ts, videoDaFaixa).
 */
import { Dimensions } from "react-native";
import { create } from "zustand";
import { videoDaFaixa, type Caixa } from "@/services/videos";

/** Espaço do menu flutuante embaixo (o mesmo TAB_BAR_SPACE do tabBarStore). */
const MENU = 104;

type Medidor = (cb: (x: number, y: number, w: number, h: number) => void) => void;

const registro = new Map<string, Medidor>();
let timer: ReturnType<typeof setTimeout> | null = null;
let ronda: ReturnType<typeof setInterval> | null = null;

export const useVideoFaixa = create<{ ativo: string | null }>(() => ({ ativo: null }));

async function escolher() {
    timer = null;
    const caixas = await Promise.all(
        [...registro].map(
            ([id, medir]) =>
                new Promise<Caixa>((ok) => {
                    let feito = false;
                    const fim = (c: Caixa) => {
                        if (!feito) ok(c);
                        feito = true;
                    };
                    medir((x, y, w, h) => fim({ id, x, y, w, h }));
                    setTimeout(() => fim({ id, x: 0, y: 0, w: 0, h: 0 }), 300);
                }),
        ),
    );
    const { width, height } = Dimensions.get("window");
    const id = videoDaFaixa(caixas, { w: width, h: height, menu: MENU });
    if (useVideoFaixa.getState().ativo !== id) useVideoFaixa.setState({ ativo: id });
}

/** Rolou a tela (ou mudou algo): confere a faixa logo em seguida. */
export function conferirFaixa() {
    if (timer || !registro.size) return;
    timer = setTimeout(escolher, 120);
}

/** Um vídeo entrou numa tela em foco; devolve a função que o tira. */
export function registrarVideo(id: string, medir: Medidor): () => void {
    registro.set(id, medir);
    if (!ronda) ronda = setInterval(conferirFaixa, 700); // listas de lado e telas sem rolagem
    conferirFaixa();
    return () => {
        registro.delete(id);
        if (useVideoFaixa.getState().ativo === id) useVideoFaixa.setState({ ativo: null });
        if (!registro.size && ronda) {
            clearInterval(ronda);
            ronda = null;
        }
        conferirFaixa();
    };
}
