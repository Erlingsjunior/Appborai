/**
 * BoraiTabBar — a barra de abas da Tagged (AnimatedTabBar) adaptada:
 *
 *     [Início  Explorar]   [ ◉ Concierge ]   [Reservas  Perfil]
 *
 * Pares mais próximos entre si (ergonomia de uma mão, como na Tagged),
 * Concierge no meio em pílula Maré (o coração do app) e a aba Perfil com
 * a foto/inicial da pessoa e um fio fino na cor da marca.
 * Ainda falta (vem da Tagged quando fizer sentido): esconder ao rolar
 * para baixo (TabBarVisibilityContext + reanimated).
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Avatar } from "@/components/UI";
import { useAuthStore } from "@/stores/authStore";
import { catalogo } from "@/services/catalogo";

const c = theme.colors;
const GROUPS: string[][] = [["inicio", "explorar"], ["concierge"], ["reservas", "perfil"]];

export const TAB_BAR_HEIGHT = 64;

export function BoraiTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const user = useAuthStore((s) => s.user);
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null);

    const renderTab = (name: string) => {
        const route = state.routes.find((r) => r.name === name);
        if (!route) return null;
        const { options } = descriptors[route.key];
        const focused = state.routes[state.index]?.key === route.key;
        const label = (options.title ?? name) as string;
        const onPress = () => {
            const ev = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !ev.defaultPrevented) navigation.navigate(route.name, route.params);
        };

        if (name === "concierge") {
            return (
                <Pressable
                    key={route.key}
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityState={focused ? { selected: true } : {}}
                    accessibilityLabel={label}
                    style={({ pressed }) => [styles.pill, { backgroundColor: pressed || focused ? c.primaryDark : c.primary }]}
                >
                    <Ionicons name="sparkles" size={18} color="#fff" />
                    <Text style={styles.pillText}>{label}</Text>
                </Pressable>
            );
        }

        const color = focused ? c.primary : c.text.secondary;
        const icon =
            name === "perfil" ? (
                <View style={[styles.ring, { borderColor: focused ? c.primary : "transparent" }]}>
                    <Avatar name={me.name || user?.name || ""} colors={me.avatar} size={24} />
                </View>
            ) : (
                options.tabBarIcon?.({ focused, color, size: 24 })
            );

        return (
            <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={label}
                style={styles.tab}
            >
                {icon}
                <Text style={[styles.label, { color }]}>{label}</Text>
            </Pressable>
        );
    };

    return (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
            {GROUPS.map((g, i) => (
                <View key={i} style={styles.pair}>
                    {g.map(renderTab)}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.border,
        paddingTop: 8,
        paddingHorizontal: 4,
    },
    pair: { flexDirection: "row", alignItems: "center", gap: 2 },
    tab: { alignItems: "center", justifyContent: "center", paddingVertical: 4, paddingHorizontal: 4, minWidth: 58 },
    label: { fontSize: 11, marginTop: 3, fontWeight: "600" },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 16,
        height: 44,
        borderRadius: theme.borderRadius.full,
    },
    pillText: { color: "#fff", fontFamily: theme.font.title, fontSize: 14 },
    ring: { borderWidth: 1.5, borderRadius: 16, padding: 1.5 },
});
