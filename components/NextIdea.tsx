/** Cartão "Que tal o próximo?" — nenhuma tela fica vazia: sempre há um próximo passo. */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/Theme";
import { Button, Photo } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import type { Place } from "@/types/borai";

const c = theme.colors;

/** Sugere um lugar bem avaliado de outro tipo, de preferência na mesma região. */
export function pickNext(after?: Place): Place | undefined {
    const all = catalogo.places().filter((p) => p.id !== after?.id && p.subtype !== after?.subtype);
    const near = all.filter((p) => !after || p.region === after.region);
    return [...(near.length ? near : all)].sort((a, b) => b.rating - a.rating || b.visits - a.visits)[0];
}

export function NextIdea({ after }: { after?: Place }) {
    const { t } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const place = pickNext(after);

    if (!place) {
        return (
            <View style={styles.card}>
                <Text style={styles.kicker}>{t("proximo.titulo")}</Text>
                <Text style={styles.name}>{t("vazio.proximoTitulo")}</Text>
                <Button label={t("vazio.falarConcierge")} icon="sparkles" variant="suave" onPress={() => router.push("/concierge")} />
            </View>
        );
    }

    return (
        <View style={styles.card}>
            <Photo colors={place.colors} source={catalogo.photo(place.photoKey)} height={96} radius={12} />
            <Text style={styles.kicker}>{t("proximo.titulo")}</Text>
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.text}>{tx(place.now)}</Text>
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
