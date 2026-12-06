import React from "react";
import { ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/constants/Theme";
import { TAB_BAR_SPACE, onScrollHideTabBar } from "@/stores/tabBarStore";

/**
 * Fundo da tela + área segura + rolagem. Miolo com 16px de margem.
 * O conteúdo passa por baixo do menu flutuante: sobra espaço no fim e o menu some ao rolar para baixo.
 */
export function Screen({
    children,
    scroll = true,
    padded = true,
    edges = ["top"],
    ...rest
}: { children: React.ReactNode; scroll?: boolean; padded?: boolean; edges?: ("top" | "bottom")[] } & ScrollViewProps) {
    return (
        <SafeAreaView style={styles.safe} edges={edges}>
            {scroll ? (
                <ScrollView
                    contentContainerStyle={[padded && styles.pad, { paddingBottom: TAB_BAR_SPACE }]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onScroll={onScrollHideTabBar}
                    scrollEventThrottle={16}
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
