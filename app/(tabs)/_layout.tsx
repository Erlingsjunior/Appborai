import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BoraiTabBar } from "@/components/BoraiTabBar";
import { useI18n } from "@/hooks/useI18n";

export default function TabsLayout() {
    const { t } = useI18n();
    return (
        <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <BoraiTabBar {...props} />}>
            <Tabs.Screen
                name="inicio"
                options={{
                    title: t("abas.inicio"),
                    tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} />,
                }}
            />
            <Tabs.Screen
                name="explorar"
                options={{
                    title: t("abas.explorar"),
                    tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "compass" : "compass-outline"} size={size} color={color} />,
                }}
            />
            <Tabs.Screen name="concierge" options={{ title: t("abas.concierge") }} />
            <Tabs.Screen
                name="reservas"
                options={{
                    title: t("abas.reservas"),
                    tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "ticket" : "ticket-outline"} size={size} color={color} />,
                }}
            />
            <Tabs.Screen name="perfil" options={{ title: t("abas.perfil") }} />
        </Tabs>
    );
}
