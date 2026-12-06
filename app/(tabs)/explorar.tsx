/** Explorar — todos os parceiros, por tipo. (Aba do estudo visual; o mapa entra depois.) */
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Chip } from "@/components/UI";
import { PlaceCard } from "@/components/PlaceCard";
import { PLACES, type Category } from "@/data/sample";
import { useI18n } from "@/hooks/useI18n";

const CATS: (Category | "todos")[] = ["todos", "comer", "beber", "aulas", "passeios", "bemestar", "hospedagem"];

export default function Explorar() {
    const { t } = useI18n();
    const params = useLocalSearchParams<{ categoria?: Category }>();
    const [cat, setCat] = useState<Category | "todos">(params.categoria ?? "todos");
    useEffect(() => {
        if (params.categoria) setCat(params.categoria);
    }, [params.categoria]);
    const list = cat === "todos" ? PLACES : PLACES.filter((p) => p.category === cat);
    const shown = list.length ? list : PLACES;

    return (
        <Screen>
            <Text style={styles.title}>{t("explorar.titulo")}</Text>
            <Text style={styles.sub}>{t("explorar.sub", { n: PLACES.length })}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14, paddingRight: 16 }}>
                {CATS.map((k) => (
                    <Chip key={k} label={k === "todos" ? t("explorar.todos") : t(`categorias.${k}`)} selected={k === cat} onPress={() => setCat(k)} />
                ))}
            </ScrollView>
            <View style={{ gap: 14 }}>
                {shown.map((p) => (
                    <PlaceCard key={p.id} place={p} wide />
                ))}
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    title: { fontFamily: theme.font.title, fontSize: theme.size.screenTitle, color: theme.colors.text.primary, letterSpacing: -0.3 },
    sub: { fontSize: 14, color: theme.colors.text.secondary, marginTop: 2 },
});
