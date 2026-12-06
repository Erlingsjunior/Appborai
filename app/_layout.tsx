import React, { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts, Poppins_500Medium, Poppins_600SemiBold, Poppins_800ExtraBold } from "@expo-google-fonts/poppins";
import { theme } from "@/constants/Theme";
import { useI18nStore } from "@/stores/i18nStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
    const [loaded] = useFonts({ Poppins_500Medium, Poppins_600SemiBold, Poppins_800ExtraBold });
    const hydrate = useI18nStore((s) => s.hydrate);

    useEffect(() => {
        hydrate();
    }, [hydrate]);

    useEffect(() => {
        if (loaded) SplashScreen.hideAsync().catch(() => {});
    }, [loaded]);

    if (!loaded) return null;

    return (
        <SafeAreaProvider>
            <StatusBar style="dark" />
            {/* No computador, o app fica do tamanho de um celular, no meio da tela. */}
            <View style={styles.outer}>
                <View style={styles.phone}>
                    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />
                </View>
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    outer: { flex: 1, backgroundColor: Platform.OS === "web" ? "#E9E8E3" : theme.colors.background, alignItems: "center" },
    phone: {
        flex: 1,
        width: "100%",
        maxWidth: Platform.OS === "web" ? 480 : undefined,
        backgroundColor: theme.colors.background,
        overflow: "hidden",
    },
});
