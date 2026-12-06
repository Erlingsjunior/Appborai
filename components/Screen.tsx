import React from "react";
import { ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/constants/Theme";

/** Fundo da tela + área segura + rolagem. Miolo com 16px de margem. */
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
                    contentContainerStyle={[padded && styles.pad, { paddingBottom: 32 }]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    {...rest}
                >
                    {children}
                </ScrollView>
            ) : (
                <View style={[{ flex: 1 }, padded && styles.pad]}>{children}</View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.colors.background },
    pad: { paddingHorizontal: 16, paddingTop: 12 },
});
