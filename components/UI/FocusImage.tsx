/**
 * 🎯 FocusImage: a foto preenche o espaço (como o cover), enquadrada pelo ponto de foco.
 * Mesmo componente da Tagged (v1.8.1), adaptado para fotos locais: o tamanho original vem
 * do catálogo (demo/fotosMedidas.ts), então não precisa medir pela rede.
 * Também resolve o "zoom" do web: a imagem sempre recebe largura e altura em pixels.
 */
import React, { useState } from "react";
import { Image, type ImageSourcePropType, type LayoutChangeEvent, type StyleProp, View, type ViewStyle } from "react-native";
import { DEFAULT_FOCUS, type FocusPoint, focusCropLayout } from "./focusCrop";

export type FotoRef = {
    source: ImageSourcePropType;
    /** tamanho original da foto, em pixels */
    width: number;
    height: number;
    focus?: FocusPoint;
};

type Props = {
    foto: FotoRef;
    style?: StyleProp<ViewStyle>;
    /** tamanho do espaço, se já souber (evita esperar o onLayout) */
    box?: { width: number; height: number };
    testID?: string;
};

export function FocusImage({ foto, style, box: fixed, testID }: Props) {
    const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);
    const box = fixed ?? measured;

    const onLayout = (e: LayoutChangeEvent) => {
        if (fixed) return;
        const { width, height } = e.nativeEvent.layout;
        if (!measured || measured.width !== width || measured.height !== height) setMeasured({ width, height });
    };

    const pos = box && box.width > 0 && box.height > 0 ? focusCropLayout(box.width, box.height, foto.width, foto.height, foto.focus ?? DEFAULT_FOCUS) : null;

    return (
        <View style={[{ overflow: "hidden" }, fixed ? { width: fixed.width, height: fixed.height } : null, style]} onLayout={onLayout} testID={testID}>
            {pos ? (
                <Image
                    source={foto.source}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                    style={{ position: "absolute", left: pos.left, top: pos.top, width: pos.width, height: pos.height }}
                />
            ) : null}
        </View>
    );
}
