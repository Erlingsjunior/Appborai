/** Cartão "Que tal o próximo?" — nenhuma tela fica vazia: sempre há um próximo passo. */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/Theme";
import { Button, Photo } from "@/components/UI";
import { placeById } from "@/data/sample";
import { useI18n } from "@/hooks/useI18n";
import { useConciergeStore } from "@/stores/conciergeStore";

const c = theme.colors;

export function NextIdea({ placeId = "saveiro-boa-vista" }: { placeId?: string }) {
    const { t } = useI18n();
    const router = useRouter();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const place = placeById(placeId)!;
    return (
        <View style={styles.card}>
            <Photo colors={place.photo} height={96} radius={12} />
            <Text style={styles.kicker}>{t("proximo.titulo")}</Text>
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.text}>{t(`lugares.${place.id}.agora`)}</Text>
            <Button
                label={t("lugar.pedirConcierge")}
                icon="sparkles"
                variant="suave"
                onPress={() => {
                    greet();
                    send(t("lugar.pedidoConcierge", { lugar: place.name }));
                    router.push("/concierge");
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, padding: 12, gap: 6 },
    kicker: { fontSize: 12, fontWeight: "700", color: c.primary, textTransform: "uppercase", letterSpacing: 0.6, marginTop: 6 },
    name: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    text: { fontSize: 13, color: c.success, fontWeight: "600", marginBottom: 6 },
});
