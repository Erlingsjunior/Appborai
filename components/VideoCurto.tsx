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

function Tocador({ video, w, h, onPrimeiroQuadro }: { video: Video; w: number; h: number; onPrimeiroQuadro: () => void }) {
    const player = useVideoPlayer(fonteDoVideo(video.fonte), (p) => {
        p.loop = true;
        p.muted = true;
        p.audioMixingMode = "mixWithOthers"; // não para a música de quem está ouvindo
        p.play();
    });
    return (
        <VideoView
            player={player}
            // tamanho exato, em números: com absoluteFill a view nativa nascia maior que o cartão e mostrava só um canto ampliado
            style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}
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
    const [tam, setTam] = useState<{ w: number; h: number } | null>(null);
    useEffect(() => {
        if (!tocar) setPronto(false);
    }, [tocar]);
    const capa = fonteDaCapa(video.capa);
    return (
        <View
            style={[StyleSheet.absoluteFill, style]}
            pointerEvents="none"
            onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                if (width > 0 && height > 0 && (width !== tam?.w || height !== tam?.h)) setTam({ w: width, h: height });
            }}
        >
            {tocar && tam ? <Tocador key={`${video.id}:${tam.w}x${tam.h}`} video={video} w={tam.w} h={tam.h} onPrimeiroQuadro={() => setPronto(true)} /> : null}
            {/* a capa fica por cima até o primeiro quadro aparecer (sem tela preta) */}
            {/* só depois de medir, no tamanho exato e com resizeMethod scale: medida 0 no começo fazia o Android
                reduzir a capa a quase nada e ampliar de volta (borrada) */}
            {capa && !pronto && tam ? <Image source={capa} style={{ position: "absolute", left: 0, top: 0, width: tam.w, height: tam.h }} resizeMode="cover" resizeMethod="scale" /> : null}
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
