/**
 * 🎬 Vídeo curto: sem som, em loop, sem controles. Enquanto não toca, mostra a foto parada (capa).
 * O tocador só existe quando `tocar` é verdadeiro: saiu da faixa, ele é desmontado e a memória volta.
 *
 *  · <VideoCurto video tocar />      o carrossel da página do lugar decide quando toca;
 *  · <VideoNaLista video />          na lista, toca só o que está na faixa do meio (um por vez).
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useVideoPlayer, VideoView, type VideoSource } from "expo-video";
import { registrarVideo, useVideoFaixa } from "@/stores/videoFaixaStore";
import type { VideoCurto as Video } from "@/types/borai";

const fonteDoVideo = (f: string | number): VideoSource => (typeof f === "number" ? f : { uri: f });
const fonteDaCapa = (f: string | number | undefined): ImageSourcePropType | undefined => (f === undefined ? undefined : typeof f === "number" ? f : { uri: f });

function Tocador({ video, onPrimeiroQuadro }: { video: Video; onPrimeiroQuadro: () => void }) {
    const player = useVideoPlayer(fonteDoVideo(video.fonte), (p) => {
        p.loop = true;
        p.muted = true;
        p.audioMixingMode = "mixWithOthers"; // não para a música de quem está ouvindo
        p.play();
    });
    return (
        <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
            allowsPictureInPicture={false}
            // no Android, a TextureView respeita o corte do cartão (cantos e rolagem); a SurfaceView ficava borrada e parada
            surfaceType="textureView"
            onFirstFrameRender={onPrimeiroQuadro}
        />
    );
}

export function VideoCurto({ video, tocar, style }: { video: Video; tocar: boolean; style?: StyleProp<ViewStyle> }) {
    const [pronto, setPronto] = useState(false);
    useEffect(() => {
        if (!tocar) setPronto(false);
    }, [tocar]);
    const capa = fonteDaCapa(video.capa);
    return (
        <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
            {tocar ? <Tocador key={video.id} video={video} onPrimeiroQuadro={() => setPronto(true)} /> : null}
            {/* a capa fica por cima até o primeiro quadro aparecer (sem tela preta) */}
            {capa && !pronto ? <Image source={capa} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        </View>
    );
}

/** Vídeo dentro de um cartão da lista: entra na disputa da faixa do meio enquanto a tela está em foco. */
export function VideoNaLista({ video }: { video: Video }) {
    const ref = useRef<View>(null);
    const chave = `${video.id}#${useId()}`; // o mesmo vídeo pode aparecer em duas listas
    const emFoco = useIsFocused();
    const ativo = useVideoFaixa((s) => s.ativo === chave);
    useEffect(() => {
        if (!emFoco) return;
        return registrarVideo(chave, (cb) => ref.current?.measureInWindow(cb));
    }, [chave, emFoco]);
    return (
        <View ref={ref} style={StyleSheet.absoluteFill} pointerEvents="none" collapsable={false}>
            <VideoCurto video={video} tocar={emFoco && ativo} />
        </View>
    );
}
