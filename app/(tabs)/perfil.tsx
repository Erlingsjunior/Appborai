/** 7 · Perfil do viajante — rede social leve: fotos, visitas, seguir. */
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { Screen } from "@/components/Screen";
import { Avatar, Button, Card, Chip, DemoBadge, FirstHere, LanguagePicker, Photo, SegmentedTabs } from "@/components/UI";
import { Wordmark } from "@/components/Brand/Wordmark";
import { catalogo } from "@/services/catalogo";
import { CATEGORY_ICON } from "@/constants/categoryIcons";
import { useTx } from "@/hooks/useTx";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { useBookingsStore } from "@/stores/bookingsStore";

const c = theme.colors;

export default function Perfil() {
    const { t } = useI18n();
    const router = useRouter();
    const { user, logout } = useAuthStore();
    const bookings = useBookingsStore((s) => s.bookings);
    const done = bookings.filter((b) => b.status === "feita");
    const [tab, setTab] = useState<"fotos" | "visitas">("fotos");
    const [following, setFollowing] = useState(false);
    const tx = useTx();
    const me = catalogo.me(user ? { uid: user.uid, name: user.name, handle: user.handle } : null);
    const name = me.name || user?.name || "";
    const visited = done.map((b) => catalogo.place(b.placeId)).filter((p) => p != null);

    const stats: [number, string][] = [
        [me.visits, t("perfil.visitas")],
        [me.photos, t("perfil.fotos")],
        [me.advice, t("perfil.conselhos")],
        [me.followers + (following ? 1 : 0), t("perfil.seguidores")],
    ];

    return (
        <Screen padded={false}>
            <Photo colors={["#E6F2F6", "#7FB8C9", c.primary]} height={120} radius={0} />
            <View style={styles.body}>
                <View style={styles.avatarRow}>
                    <Avatar name={name} colors={me.avatar} size={84} ring />
                    <LanguagePicker />
                </View>
                {name ? <Text style={styles.name}>{name}</Text> : null}
                <Text style={styles.handle}>{[me.handle || user?.handle, t("perfil.mesmaConta")].filter(Boolean).join(" · ")}</Text>
                <Text style={styles.bio}>{tx(me.bio) || t("vazio.bio")}</Text>
                <DemoBadge style={{ marginTop: 8 }} />

                <View style={styles.stats}>
                    {stats.map(([n, l]) => (
                        <View key={l} style={styles.stat}>
                            <Text style={styles.statNum}>{n}</Text>
                            <Text style={styles.statLabel}>{l}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.actions}>
                    <Button
                        label={following ? t("perfil.seguindo") : t("perfil.seguir")}
                        icon={following ? "checkmark" : "person-add"}
                        variant={following ? "suave" : "cheio"}
                        onPress={() => setFollowing((v) => !v)}
                        style={{ flex: 1 }}
                    />
                    <Button label={t("perfil.roteiro")} variant="contorno" icon="map-outline" onPress={() => router.push("/explorar")} style={{ flex: 1 }} />
                </View>

                <View style={styles.cities}>
                    {me.cities.map((city) => (
                        <Chip key={city} label={city} icon="location-outline" tone="mare" />
                    ))}
                </View>

                <SegmentedTabs
                    tabs={[
                        { key: "fotos", label: t("perfil.abaFotos") },
                        { key: "visitas", label: t("perfil.abaVisitas") },
                    ]}
                    value={tab}
                    onChange={setTab}
                />

                {!visited.length ? (
                    <View style={{ marginTop: 14 }}>
                        <FirstHere icon="camera-outline" title={t("vazio.perfilTitulo")} text={t("vazio.perfilTexto")} action={t("inicio.verTodos")} onAction={() => router.push("/explorar")} />
                    </View>
                ) : tab === "fotos" ? (
                    <View style={styles.grid}>
                        {visited.map((p) => (
                            <Photo key={p.id} colors={p.colors} source={catalogo.photo(p.photoKey)} icon={CATEGORY_ICON[p.category]} height={140} radius={14} style={styles.cell}>
                                <Text style={styles.cellCity}>{p.city}</Text>
                            </Photo>
                        ))}
                    </View>
                ) : (
                    <View style={{ gap: 10, marginTop: 14 }}>
                        {done.map((b) => {
                            const p = catalogo.place(b.placeId);
                            if (!p) return null;
                            return (
                                <Card key={b.id} style={styles.visit}>
                                    <Photo colors={p.colors} source={catalogo.photo(p.photoKey)} icon={CATEGORY_ICON[p.category]} height={44} radius={12} style={styles.visitThumb} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.visitName}>{p.name}</Text>
                                        <Text style={styles.visitWhen}>{b.dateLabel}</Text>
                                    </View>
                                    <Ionicons name="shield-checkmark" size={18} color={c.sun} />
                                </Card>
                            );
                        })}
                    </View>
                )}

                <View style={styles.footer}>
                    <Wordmark size={22} />
                    <Text style={styles.footerText}>{t("marca.frase")}</Text>
                    <Button
                        label={t("perfil.sair")}
                        variant="contorno"
                        compact
                        onPress={async () => {
                            await logout();
                            router.replace("/entrada");
                        }}
                        style={{ marginTop: 10, alignSelf: "stretch" }}
                    />
                </View>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    body: { paddingHorizontal: 16 },
    avatarRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: -42 },
    name: { fontFamily: theme.font.title, fontSize: 24, color: c.text.primary, marginTop: 10, letterSpacing: -0.3 },
    handle: { fontSize: 13, color: c.text.secondary },
    bio: { fontSize: 15, color: c.text.primary, marginTop: 8, lineHeight: 21 },
    stats: { flexDirection: "row", marginTop: 16, backgroundColor: c.surface, borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: c.border, paddingVertical: 12 },
    stat: { flex: 1, alignItems: "center" },
    statNum: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary },
    statLabel: { fontSize: 12, color: c.text.secondary },
    actions: { flexDirection: "row", gap: 10, marginTop: 14 },
    cities: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 16 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
    cell: { width: "48.5%" },
    cellCity: { color: "#fff", fontWeight: "700", fontSize: 13, padding: 10, textShadowColor: "rgba(0,0,0,0.25)", textShadowRadius: 4 },
    visit: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
    visitThumb: { width: 44, height: 44, borderRadius: 12 },
    visitName: { fontWeight: "700", fontSize: 15, color: c.text.primary },
    visitWhen: { fontSize: 13, color: c.text.secondary },
    footer: { alignItems: "center", marginTop: 28, gap: 2 },
    footerText: { fontSize: 13, color: c.text.secondary },
});
