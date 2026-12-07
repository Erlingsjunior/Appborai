/**
 * BoraiTabBar — menu flutuante e translúcido, no mesmo jeito da pílula de passos
 * do appborai.com ("Pedir · Plano · Lugar · QR Code · Celebrar"):
 *
 *     ( Início  Explorar  [🛎 Concierge]  Reservas  Perfil )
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
import { useConciergeStore } from "@/stores/conciergeStore";
import { catalogo } from "@/services/catalogo";
import { tocarSino } from "@/services/sinoSom";
import { usePrefsStore } from "@/stores/prefsStore";
import { usePerfilStore } from "@/stores/perfilStore";
import { perfilVisivel } from "@/services/perfilBorai";

const c = theme.colors;
const ORDER = ["inicio", "explorar", "concierge", "reservas", "perfil"];

export const TAB_BAR_HEIGHT = 64;

export function BoraiTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const hidden = useTabBarStore((s) => s.hidden);
    const setHidden = useTabBarStore((s) => s.setHidden);
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null);
    const ajustes = usePerfilStore((s) => (user ? s.porConta[user.uid] : undefined));
    const visivel = perfilVisivel(user ? { uid: user.uid, name: user.name, handle: user.handle, photoURL: user.photoURL } : null, ajustes);

    const [boxes, setBoxes] = useState<Record<string, LayoutRectangle>>({});
    const x = useRef(new Animated.Value(0)).current;
    const w = useRef(new Animated.Value(0)).current;
    /** distância da bolha até o alto e o pé da barra: 6 nas abas comuns, 2 no sino (bolha maior) */
    const borda = useRef(new Animated.Value(6)).current;
    const shift = useRef(new Animated.Value(0)).current;
    const balanco = useRef(new Animated.Value(0)).current;
    const chamar = useConciergeStore((s) => s.chamar);
    const bottom = Math.max(insets.bottom, 12);

    const activeName = state.routes[state.index]?.name;
    const box = boxes[activeName];

    // Trocou de aba: o menu sempre volta.
    useEffect(() => setHidden(false), [state.index, setHidden]);

    // No sino, a bolha cresce para abraçar o círculo e o nome inteiros, centrada nele.
    const noSino = activeName === "concierge";
    useEffect(() => {
        if (!box) return;
        const folga = noSino ? 6 : 0;
        Animated.parallel([
            Animated.spring(x, { toValue: box.x - folga, useNativeDriver: false, friction: 9, tension: 80 }),
            Animated.spring(w, { toValue: box.width + folga * 2, useNativeDriver: false, friction: 9, tension: 80 }),
            Animated.spring(borda, { toValue: noSino ? 2 : 6, useNativeDriver: false, friction: 9, tension: 80 }),
        ]).start();
    }, [box, x, w, borda, noSino]);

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
            // O sino de balcão: balança, faz plim, vibra de leve e abre uma conversa nova com a fala de chegada.
            const tocar = () => {
                Animated.sequence([
                    Animated.timing(balanco, { toValue: 1, duration: 60, useNativeDriver: true }),
                    Animated.timing(balanco, { toValue: -1, duration: 90, useNativeDriver: true }),
                    Animated.timing(balanco, { toValue: 0.5, duration: 70, useNativeDriver: true }),
                    Animated.timing(balanco, { toValue: 0, duration: 80, useNativeDriver: true }),
                ]).start();
                tocarSino(usePrefsStore.getState().somDoSino);
                chamar();
                navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                navigation.navigate(route.name, route.params);
            };
            const rotate = balanco.interpolate({ inputRange: [-1, 1], outputRange: ["-16deg", "16deg"] });
            return (
                <Pressable
                    key={route.key}
                    onPress={tocar}
                    onLayout={onLayout}
                    accessibilityRole="button"
                    accessibilityState={focused ? { selected: true } : {}}
                    accessibilityLabel={label}
                    style={styles.sinoTab}
                >
                    {({ pressed }) => (
                        <>
                            <Animated.View style={[styles.sinoBola, { backgroundColor: pressed || focused ? c.primaryDark : c.primary, transform: [{ rotate }, { scale: pressed ? 0.94 : 1 }] }]}>
                                <Sino size={26} color="#fff" strokeWidth={1.9} />
                            </Animated.View>
                            <Text style={[styles.label, { color: c.primary }]} numberOfLines={1}>
                                {label}
                            </Text>
                        </>
                    )}
                </Pressable>
            );
        }

        const color = focused ? c.primary : c.text.secondary;
        const icon =
            name === "perfil" ? (
                <View style={[styles.ring, { borderColor: focused ? c.primary : "transparent" }]}>
                    <Avatar name={visivel.nome || me.name || ""} colors={visivel.cores ?? me.avatar} size={22} photo={visivel.photoURL} ilustracao />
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
                    {box ? <Animated.View style={[styles.active, { left: x, width: w, top: borda, bottom: borda, borderRadius: 30 }]} /> : null}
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
    sinoTab: { alignItems: "center", justifyContent: "center", height: "100%", paddingHorizontal: 6 },
    sinoBola: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
    ring: { borderWidth: 1.5, borderRadius: 15, padding: 1.5 },
});
