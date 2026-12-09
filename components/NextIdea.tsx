/** Cartão "Que tal o próximo?" — nenhuma tela fica vazia: sempre há um próximo passo. */
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/Theme";
import { Button, Photo } from "@/components/UI";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useI18n } from "@/hooks/useI18n";
import { useTx } from "@/hooks/useTx";
import { useConciergeStore } from "@/stores/conciergeStore";
import { linhaDoTipo } from "@/services/tipoDoLugar";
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
                <Button label={t("vazio.falarConcierge")} icon="sino" variant="suave" onPress={() => router.push("/concierge")} />
            </View>
        );
    }

    return (
        <View style={styles.card}>
            <Photo colors={place.colors} foto={catalogo.photo(place.photoKey)} icon={CATEGORY_ICON[place.category]} height={96} radius={12} />
            <Text style={styles.kicker}>{t("proximo.titulo")}</Text>
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.text}>{tx(place.now)}</Text>
            <Button
                label={t("lugar.pedirConcierge")}
                icon="sino"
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
    moreTitle: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary },
    moreCard: { width: 230, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    moreName: { fontFamily: theme.font.title, fontSize: 16, color: c.text.primary },
    moreKind: { fontSize: 13, color: c.text.secondary },
});

/* ───────────── "Que tal também?": carrossel de lugares que combinam ───────────── */

/** Depois de comer, um passeio; depois da pousada, um jantar e uma aula… */
const COMBINA: Record<Place["category"], Place["category"][]> = {
    comer: ["passeios", "experiencias", "beber", "cultura"],
    beber: ["comer", "passeios", "experiencias"],
    experiencias: ["comer", "bemestar", "beber", "hospedagem"],
    passeios: ["comer", "beber", "bemestar", "hospedagem"],
    bemestar: ["comer", "hospedagem", "cultura"],
    cultura: ["comer", "beber", "passeios"],
    hospedagem: ["comer", "experiencias", "passeios", "bemestar"],
    trabalho: ["comer", "hospedagem", "beber"],
    transporte: ["hospedagem", "comer", "trabalho"],
};

/** Até `n` lugares de outro tipo, que combinam com este, primeiro na mesma cidade, depois na mesma região. */
export function pickMore(after: Place, n = 5): Place[] {
    const order = COMBINA[after.category];
    const score = (p: Place) =>
        (p.city === after.city ? 0 : p.region === after.region ? 10 : 20) + (order.includes(p.category) ? order.indexOf(p.category) : 8) - p.rating / 10;
    const seen = new Set<string>([after.subtype]);
    return catalogo
        .places()
        .filter((p) => p.id !== after.id)
        .sort((a, b) => score(a) - score(b))
        .filter((p) => (seen.has(p.subtype) ? false : (seen.add(p.subtype), true)))
        .slice(0, n);
}

export function MoreIdeas({ after }: { after: Place }) {
    const { t } = useI18n();
    const tx = useTx();
    const router = useRouter();
    const greet = useConciergeStore((s) => s.greet);
    const send = useConciergeStore((s) => s.send);
    const list = pickMore(after);
    if (!list.length) return <NextIdea after={after} />;
    return (
        <View style={{ gap: 10 }}>
            <Text style={styles.moreTitle}>{t("lugar.maisIdeias")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
                {list.map((p) => (
                    <Pressable key={p.id} onPress={() => router.push(`/lugar/${p.id}`)} style={styles.moreCard} accessibilityRole="button" accessibilityLabel={p.name}>
                        <Photo colors={p.colors} foto={catalogo.photo(p.photoKey)} icon={CATEGORY_ICON[p.category]} height={110} radius={0} />
                        <View style={{ padding: 12, gap: 4, flex: 1 }}>
                            <Text style={styles.moreName}>{p.name}</Text>
                            <Text style={styles.moreKind}>
                                {linhaDoTipo(p, t)}
                            </Text>
                            <Text style={styles.text}>{tx(p.now)}</Text>
                            <View style={{ flex: 1 }} />
                            <Button
                                compact
                                variant="suave"
                                icon="sino"
                                label={t("lugar.pedirCurto")}
                                onPress={() => {
                                    greet();
                                    send(t("lugar.pedidoConcierge", { lugar: p.name }));
                                    router.push("/concierge");
                                }}
                            />
                        </View>
                    </Pressable>
                ))}
            </ScrollView>
        </View>
    );
}

