/**
 * Galeria do lugar: fotos lado a lado, arrasta com o dedo, pontinhos embaixo.
 * Cada foto é enquadrada pelo ponto de foco (FocusImage), não pelo centro.
 * Com 0 ou 1 foto, vira a Photo simples (mesma aparência de antes).
 * `children` fica por cima (barra com voltar e favoritar).
 */
import React, { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import type { Ionicons } from "@expo/vector-icons";
import { FocusImage, type FotoRef, Photo } from "@/components/UI";

type Props = {
    sources: FotoRef[];
    colors: readonly [string, string, string];
    icon?: keyof typeof Ionicons.glyphMap;
    height: number;
    children?: React.ReactNode;
};

export function Gallery({ sources, colors, icon, height, children }: Props) {
    const { width } = useWindowDimensions();
    const [page, setPage] = useState(0);

    if (sources.length <= 1) {
        return (
            <Photo colors={colors} foto={sources[0]} icon={icon} height={height} radius={0}>
                {children}
            </Photo>
        );
    }

    return (
        <View style={{ height, width }}>
            <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
                scrollEventThrottle={32}
                accessibilityRole="adjustable"
            >
                {sources.map((s, i) => (
                    <FocusImage key={i} foto={s} box={{ width, height }} />
                ))}
            </ScrollView>
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                {children}
            </View>
            <View pointerEvents="none" style={styles.dots}>
                {sources.map((_, i) => (
                    <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    dots: {
        position: "absolute",
        bottom: 30, // acima da folha que sobe 18 px sobre a foto
        alignSelf: "center",
        flexDirection: "row",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "rgba(22,25,28,0.35)",
    },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.6)" },
    dotOn: { width: 16, backgroundColor: "#FFFFFF" },
});
