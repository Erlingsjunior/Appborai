/**
 * 🎬 Vídeos curtos da DEMONSTRAÇÃO: feitos no PC com o FFmpeg, um zoom lento sobre as próprias fotos
 * da demonstração (mesmos créditos de assets/demo/lugares/CREDITOS.md). 5 s, 720×540, sem som.
 * A chave é o tipo do lugar (subtipo); a ordem é a do carrossel.
 */
import type { VideoCurto } from "@/types/borai";

const v = (id: string, fonte: number, capa: number): VideoCurto => ({ id: `demo-video-${id}`, fonte, capa, duracaoMs: 5000 });

export const VIDEOS_DEMO: Record<string, VideoCurto[]> = {
    caicara: [
        v("caicara-1", require("../assets/demo/videos/caicara-1.mp4"), require("../assets/demo/videos/caicara-1.jpg")),
        v("caicara-2", require("../assets/demo/videos/caicara-2.mp4"), require("../assets/demo/videos/caicara-2.jpg")),
    ],
    surf: [v("surf-1", require("../assets/demo/videos/surf-1.mp4"), require("../assets/demo/videos/surf-1.jpg"))],
    pousada: [
        v("pousada-1", require("../assets/demo/videos/pousada-1.mp4"), require("../assets/demo/videos/pousada-1.jpg")),
        v("pousada-2", require("../assets/demo/videos/pousada-2.mp4"), require("../assets/demo/videos/pousada-2.jpg")),
        v("pousada-3", require("../assets/demo/videos/pousada-3.mp4"), require("../assets/demo/videos/pousada-3.jpg")),
    ],
    barPraia: [
        v("barPraia-1", require("../assets/demo/videos/barPraia-1.mp4"), require("../assets/demo/videos/barPraia-1.jpg")),
        v("barPraia-2", require("../assets/demo/videos/barPraia-2.mp4"), require("../assets/demo/videos/barPraia-2.jpg")),
    ],
    cachoeira: [v("cachoeira-1", require("../assets/demo/videos/cachoeira-1.mp4"), require("../assets/demo/videos/cachoeira-1.jpg"))],
    trilha: [v("trilha-1", require("../assets/demo/videos/trilha-1.mp4"), require("../assets/demo/videos/trilha-1.jpg"))],
};
