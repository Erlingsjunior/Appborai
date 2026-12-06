/**
 * BoraiTabBar — menu flutuante e translúcido, no mesmo jeito da pílula de passos
 * do appborai.com ("Pedir · Plano · Lugar · QR Code · Celebrar"):
 *
 *     ( Início  Explorar  [✦ Concierge]  Reservas  Perfil )
 *
 * - Pílula solta da borda (respeita a área segura), fundo com desfoque, sombra leve.
 * - A aba ativa ganha uma pílula Maré clarinha por dentro que DESLIZA entre as abas.
 * - O Concierge fica no meio, sempre em destaque (pílula Maré).
 * - Some ao rolar para baixo e volta ao rolar para cima (stores/tabBarStore).
 * - O conteúdo das telas passa por baixo (Screen deixa espaço no fim).
 */
import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View, type LayoutRectangle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { Sino } from "@/components/Brand/Sino";
import { theme } from "@/constants/Theme";
import { Avatar } from "@/components/UI";
import { useAuthStore } from "@/stores/authStore";
import { useTabBarStore } from "@/stores/tabBarStore";
import { catalogo } from "@/services/catalogo";

const c = theme.colors;
const ORDER = ["inicio", "explorar", "concierge", "reservas", "perfil"];

export const TAB_BAR_HEIGHT = 64;

export function BoraiTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const hidden = useTabBarStore((s) => s.hidden);
    const setHidden = useTabBarStore((s) => s.setHidden);
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null);

    const [boxes, setBoxes] = useState<Record<string, LayoutRectangle>>({});
    const x = useRef(new Animated.Value(0)).current;
    const w = useRef(new Animated.Value(0)).current;
    const shift = useRef(new Animated.Value(0)).current;
    const bottom = Math.max(insets.bottom, 12);

    const activeName = state.routes[state.index]?.name;
    const box = boxes[activeName];

    // Trocou de aba: o menu sempre volta.
    useEffect(() => setHidden(false), [state.index, setHidden]);

    useEffect(() => {
        if (!box) return;
        Animated.parallel([
            Animated.spring(x, { toValue: box.x, useNativeDriver: false, friction: 9, tension: 80 }),
            Animated.spring(w, { toValue: box.width, useNativeDriver: false, friction: 9, tension: 80 }),
        ]).start();
    }, [box, x, w]);

    useEffect(() => {
        Animated.timing(shift, { toValue: hidden ? TAB_BAR_HEIGHT + bottom + 24 : 0, duration: 220, useNativeDriver: true }).start();
    }, [hidden, bottom, shift]);

    const renderTab = (name: string) => {
        const route = state.routes.find((r) => r.name === name);
        if (!route) return null;
        const { options } = descriptors[route.key];
        const focused = activeName === name;
        const label = (options.title ?? name) as string;
        const onPress = () => {
            const ev = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !ev.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        const onLayout = (e: { nativeEvent: { layout: LayoutRectangle } }) => {
            const l = e.nativeEvent.layout;
            setBoxes((b) => (b[name]?.x === l.x && b[name]?.width === l.width ? b : { ...b, [name]: l }));
        };

        if (name === "concierge") {
            return (
                <Pressable
                    key={route.key}
                    onPress={onPress}
                    onLayout={onLayout}
                    accessibilityRole="button"
                    accessibilityState={focused ? { selected: true } : {}}
                    accessibilityLabel={label}
                    style={({ pressed }) => [styles.pill, { backgroundColor: pressed || focused ? c.primaryDark : c.primary }]}
                >
                    <Sino size={17} color="#fff" strokeWidth={2} />
                    <Text style={styles.pillText}>{label}</Text>
                </Pressable>
            );
        }

        const color = focused ? c.primary : c.text.secondary;
        const icon =
            name === "perfil" ? (
                <View style={[styles.ring, { borderColor: focused ? c.primary : "transparent" }]}>
                    <Avatar name={me.name || user?.name || ""} colors={me.avatar} size={22} photo={user?.photoURL} ilustracao />
                </View>
            ) : (
                options.tabBarIcon?.({ focused, color, size: 22 })
            );

        return (
            <Pressable
                key={route.key}
                onPress={onPress}
                onLayout={onLayout}
                accessibilityRole="button"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={label}
                style={styles.tab}
            >
                {icon}
                <Text style={[styles.label, { color }]} numberOfLines={1} adjustsFontSizeToFit>
                    {label}
                </Text>
            </Pressable>
        );
    };

    return (
        <Animated.View pointerEvents="box-none" style={[styles.wrap, { bottom, transform: [{ translateY: shift }] }]}>
            <View style={styles.shadow}>
                <BlurView intensity={80} tint="light" experimentalBlurMethod="dimezisBlurView" style={styles.glass}>
                    {box ? <Animated.View style={[styles.active, { left: x, width: w }]} /> : null}
                    {ORDER.map(renderTab)}
                </BlurView>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: "absolute", left: 14, right: 14 },
    shadow: {
        borderRadius: theme.borderRadius.full,
        shadowColor: "#16191C",
        shadowOpacity: 0.14,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
    },
    glass: {
        flexDirection: "row",
        alignItems: "center",
        height: TAB_BAR_HEIGHT,
        paddingHorizontal: 6,
        borderRadius: theme.borderRadius.full,
        overflow: "hidden",
        // Vidro: fundo translúcido + desfoque forte + filete branco bem leve.
        // O branco a 62% ainda garante leitura (≥4.5:1) sobre qualquer foto.
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: "rgba(255,255,255,0.55)",
        backgroundColor: Platform.OS === "android" ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.62)",
        ...(Platform.OS === "web" ? ({ backdropFilter: "blur(22px) saturate(180%)", WebkitBackdropFilter: "blur(22px) saturate(180%)" } as object) : null),
    },
    active: {
        position: "absolute",
        top: 6,
        bottom: 6,
        borderRadius: theme.borderRadius.full,
        backgroundColor: c.primarySoft,
        borderWidth: 1,
        borderColor: "rgba(10,110,140,0.12)",
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 1 },
    },
    tab: { flex: 1, alignItems: "center", justifyContent: "center", height: "100%", paddingHorizontal: 2 },
    label: { fontSize: 11, marginTop: 2, fontWeight: "600" },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 13,
        height: 48,
        borderRadius: theme.borderRadius.full,
        marginHorizontal: 2,
    },
    pillText: { color: "#fff", fontFamily: theme.font.title, fontSize: 13 },
    ring: { borderWidth: 1.5, borderRadius: 15, padding: 1.5 },
});
