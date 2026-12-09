import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/constants/Theme";
import { TAB_BAR_SPACE, onScrollHideTabBar } from "@/stores/tabBarStore";
import { conferirFaixa } from "@/stores/videoFaixaStore";

/**
 * Fundo da tela + área segura + rolagem. Miolo com 16px de margem.
 * O conteúdo passa por baixo do menu flutuante: sobra espaço no fim e o menu some ao rolar para baixo.
 */
export function Screen({
    children,
    scroll = true,
    padded = true,
    edges = ["top"],
    onRefresh,
    ...rest
}: {
    children: React.ReactNode;
    scroll?: boolean;
    padded?: boolean;
    edges?: ("top" | "bottom")[];
    /** Puxar a tela para baixo para atualizar (o mesmo RefreshControl da Tagged, na cor maré). */
    onRefresh?: () => Promise<unknown>;
} & Omit<ScrollViewProps, "onRefresh">) {
    const [refreshing, setRefreshing] = useState(false);
    const puxou = useCallback(async () => {
        if (!onRefresh) return;
        setRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setRefreshing(false);
        }
    }, [onRefresh]);
    return (
        <SafeAreaView style={styles.safe} edges={edges}>
            {scroll ? (
                <ScrollView
                    contentContainerStyle={[padded && styles.pad, { paddingBottom: TAB_BAR_SPACE }]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onScroll={(e) => {
                        onScrollHideTabBar(e);
                        conferirFaixa(); // vídeo que entrou ou saiu da faixa do meio
                    }}
                    scrollEventThrottle={16}
                    refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={puxou} tintColor={theme.colors.primary} colors={[theme.colors.primary]} /> : undefined}
                    {...rest}
                >
                    {children}
                </ScrollView>
            ) : (
                <View style={[{ flex: 1, paddingBottom: TAB_BAR_SPACE }, padded && styles.pad]}>{children}</View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.colors.background },
    pad: { paddingHorizontal: 16, paddingTop: 12 },
});
