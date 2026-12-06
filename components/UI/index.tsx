/**
 * Peças pequenas do Boraí. Desenho vindo da Tagged (PostCard, botão pílula do
 * UpdateModal, SegmentedTabs), com o tema Maré clara.
 * Regra da casa: nunca reticências. Texto encolhe ou quebra de linha.
 */
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
    type ImageSourcePropType,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { LANGUAGES, type Language } from "@/constants/languages";
import { useI18n } from "@/hooks/useI18n";
import { MODO_DEMO } from "@/config/demo";

const c = theme.colors;

/* ───────────── Botão pílula (52px, texto inteiro, nunca cortado) ───────────── */

type ButtonProps = {
    label: string;
    onPress?: () => void;
    variant?: "cheio" | "contorno" | "suave";
    icon?: keyof typeof Ionicons.glyphMap;
    loading?: boolean;
    style?: StyleProp<ViewStyle>;
    compact?: boolean;
};

export function Button({ label, onPress, variant = "cheio", icon, loading, style, compact }: ButtonProps) {
    const fg = variant === "cheio" ? c.text.light : c.primary;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            disabled={loading}
            style={({ pressed }) => [
                s.btn,
                compact && s.btnCompact,
                variant === "cheio" && { backgroundColor: pressed ? c.primaryDark : c.primary },
                variant === "contorno" && { borderWidth: 1.5, borderColor: c.primary, backgroundColor: pressed ? c.primarySoft : c.surface },
                variant === "suave" && { backgroundColor: pressed ? "#D6EAF0" : c.primarySoft },
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={fg} />
            ) : (
                <View style={s.btnRow}>
                    {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
                    <Text style={[s.btnText, compact && { fontSize: 14 }, { color: fg }]}>{label}</Text>
                </View>
            )}
        </Pressable>
    );
}

/* ───────────── Etiqueta / sugestão tocável ───────────── */

export function Chip({
    label,
    onPress,
    selected,
    tone = "neutro",
    icon,
}: {
    label: string;
    onPress?: () => void;
    selected?: boolean;
    tone?: "neutro" | "mare" | "sol";
    icon?: keyof typeof Ionicons.glyphMap;
}) {
    const bg = selected ? c.primary : tone === "mare" ? c.primarySoft : tone === "sol" ? c.sunSoft : c.surface;
    const fg = selected ? c.text.light : tone === "sol" ? "#8A5A12" : tone === "mare" ? c.primaryDark : c.text.primary;
    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? "button" : "text"}
            style={[s.chip, { backgroundColor: bg, borderColor: selected || tone !== "neutro" ? "transparent" : c.border }]}
        >
            {icon ? <Ionicons name={icon} size={14} color={fg} /> : null}
            <Text style={[s.chipText, { color: fg }]}>{label}</Text>
        </Pressable>
    );
}

/* ───────────── "Foto" do protótipo: desenho em cor (gradiente) ───────────── */

export function Photo({
    colors,
    source,
    icon,
    height = 150,
    radius = theme.borderRadius.lg,
    style,
    children,
}: {
    colors: readonly [string, string, string];
    /** foto de verdade; sem ela, aparece o desenho em cor */
    source?: ImageSourcePropType;
    /** ícone da atividade, mostrado enquanto não há foto */
    icon?: keyof typeof Ionicons.glyphMap;
    height?: number;
    radius?: number;
    style?: StyleProp<ViewStyle>;
    children?: React.ReactNode;
}) {
    // Mede o cartão e passa largura/altura em pixels: no web, a foto importada traz o tamanho
    // original (1080 px) e, sem pixels explícitos, aparece "com zoom".
    const [box, setBox] = useState<{ w: number; h: number } | null>(null);
    return (
        <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[{ height, borderRadius: radius, overflow: "hidden", justifyContent: "flex-end" }, style]}
            onLayout={(e) => {
                const { width: w, height: h } = e.nativeEvent.layout;
                if (!box || box.w !== w || box.h !== h) setBox({ w, h });
            }}
        >
            {source ? (
                box ? (
                    <Image
                        source={source}
                        resizeMode="cover"
                        style={{ position: "absolute", top: 0, left: 0, width: box.w, height: box.h }}
                        accessibilityIgnoresInvertColors
                    />
                ) : null
            ) : icon ? (
                <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name={icon} size={Math.min(64, height * 0.38)} color="rgba(255,255,255,0.85)" />
                </View>
            ) : (
                <>
                    {/* sol e horizonte, só para o desenho ter vida */}
                    <View style={[s.sunDot, { top: height * 0.18 }]} />
                    <View style={[s.horizon, { top: height * 0.58 }]} />
                </>
            )}
            {children}
        </LinearGradient>
    );
}

/* ───────────── Estrelas ───────────── */

export function Stars({
    value,
    size = 16,
    onChange,
}: {
    value: number;
    size?: number;
    onChange?: (v: number) => void;
}) {
    return (
        <View style={{ flexDirection: "row", gap: onChange ? 10 : 2 }}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                    key={n}
                    disabled={!onChange}
                    onPress={() => onChange?.(n)}
                    accessibilityRole={onChange ? "button" : "image"}
                    accessibilityLabel={`${n}`}
                    hitSlop={6}
                >
                    <Ionicons name={n <= Math.round(value) ? "star" : "star-outline"} size={size} color={c.sun} />
                </Pressable>
            ))}
        </View>
    );
}

export function RatingInline({ rating, visits, style }: { rating: number; visits?: number; style?: StyleProp<TextStyle> }) {
    const { t, language } = useI18n();
    const r = rating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <Ionicons name="star" size={14} color={c.sun} />
            <Text style={[s.support, { color: c.text.primary, fontWeight: "600" }, style]}>{r}</Text>
            {visits != null ? <Text style={[s.support, style]}>· {t("comum.visitas", { n: visits })}</Text> : null}
        </View>
    );
}

/* ───────────── Abas com profundidade (SegmentedTabs da Tagged, simplificado) ───────────── */

export function SegmentedTabs<T extends string>({
    tabs,
    value,
    onChange,
}: {
    tabs: { key: T; label: string }[];
    value: T;
    onChange: (k: T) => void;
}) {
    const [w, setW] = useState(0);
    const idx = Math.max(0, tabs.findIndex((t) => t.key === value));
    const x = useRef(new Animated.Value(0)).current;
    const segW = w > 0 ? (w - 8) / tabs.length : 0;
    useEffect(() => {
        Animated.spring(x, { toValue: idx * segW, useNativeDriver: false, friction: 8, tension: 90 }).start();
    }, [idx, segW, x]);
    return (
        <View style={s.track} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
            {segW > 0 ? <Animated.View style={[s.thumb, { width: segW, transform: [{ translateX: x }] }]} /> : null}
            {tabs.map((tab) => (
                <Pressable
                    key={tab.key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab.key === value }}
                    onPress={() => onChange(tab.key)}
                    style={s.segment}
                >
                    <Text style={[s.segmentText, { color: tab.key === value ? c.track.thumbText : c.track.text }]}>{tab.label}</Text>
                </Pressable>
            ))}
        </View>
    );
}

/* ───────────── Cartão ───────────── */

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
    return <View style={[s.card, style]}>{children}</View>;
}

/* ───────────── Avatar com inicial ───────────── */

export function Avatar({
    name,
    size = 40,
    ring,
    colors = ["#7FB8C9", c.primary],
}: {
    name: string;
    size?: number;
    ring?: boolean;
    /** duas cores do desenho (nunca foto de gente de verdade) */
    colors?: readonly [string, string];
}) {
    return (
        <LinearGradient
            colors={colors}
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: ring ? 2 : 0,
                borderColor: c.surface,
                flexShrink: 0,
                overflow: "hidden",
            }}
        >
            {name.trim() ? (
                <Text style={{ color: "#fff", fontFamily: theme.font.title, fontSize: size * 0.4 }}>{name.trim().charAt(0)}</Text>
            ) : (
                <Ionicons name="person" size={size * 0.5} color="#fff" />
            )}
        </LinearGradient>
    );
}

/* ───────────── Selo "Demonstração" (só com o modo demonstração ligado) ───────────── */

export function DemoBadge({ style }: { style?: StyleProp<ViewStyle> }) {
    const { t } = useI18n();
    if (!MODO_DEMO) return null;
    return (
        <View style={[s.demo, style]} accessibilityRole="text" accessibilityLabel={t("demo.selo")}>
            <Ionicons name="color-palette-outline" size={12} color="#8A5A12" />
            <Text style={s.demoText}>{t("demo.selo")}</Text>
        </View>
    );
}

/* ───────────── Começo farto (lista ainda sem nada de verdade) ───────────── */

export function FirstHere({
    icon = "sparkles",
    title,
    text,
    action,
    onAction,
}: {
    icon?: keyof typeof Ionicons.glyphMap;
    title: string;
    text: string;
    action?: string;
    onAction?: () => void;
}) {
    return (
        <View style={s.first}>
            <View style={s.firstIcon}>
                <Ionicons name={icon} size={26} color={c.primary} />
            </View>
            <Text style={s.firstTitle}>{title}</Text>
            <Text style={s.firstText}>{text}</Text>
            {action ? <Button label={action} variant="suave" onPress={onAction} style={{ alignSelf: "stretch", marginTop: 6 }} /> : null}
        </View>
    );
}

/* ───────────── Escolha de idioma ───────────── */

const SHORT: Record<Language, string> = { "pt-BR": "PT", en: "EN", es: "ES" };

export function LanguagePicker() {
    const { language, setLanguage, t } = useI18n();
    return (
        <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={t("comum.idioma")}>
            {LANGUAGES.map((l) => (
                <Pressable
                    key={l}
                    onPress={() => setLanguage(l)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: l === language }}
                    style={[s.lang, l === language && { backgroundColor: c.primary, borderColor: c.primary }]}
                >
                    <Text style={[s.langText, l === language && { color: "#fff" }]}>{SHORT[l]}</Text>
                </Pressable>
            ))}
        </View>
    );
}

/* ───────────── Título de seção com link ───────────── */

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
    return (
        <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>{title}</Text>
            {action ? (
                <Pressable onPress={onAction} hitSlop={8} accessibilityRole="link">
                    <Text style={s.sectionAction}>{action}</Text>
                </Pressable>
            ) : null}
        </View>
    );
}

export const s = StyleSheet.create({
    btn: {
        minHeight: 52,
        borderRadius: theme.borderRadius.full,
        paddingHorizontal: 22,
        paddingVertical: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    btnCompact: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 10 },
    btnRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "center" },
    btnText: { fontFamily: theme.font.title, fontSize: 16, textAlign: "center" },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        maxWidth: "100%",
    },
    chipText: { fontSize: 14, fontWeight: "500", flexShrink: 1 },
    sunDot: {
        position: "absolute",
        right: "18%",
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "rgba(255,255,255,0.55)",
    },
    horizon: { position: "absolute", left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" },
    support: { fontSize: theme.size.support, color: c.text.secondary },
    track: {
        flexDirection: "row",
        backgroundColor: c.track.bg,
        borderRadius: theme.borderRadius.full,
        padding: 4,
        borderWidth: 1,
        borderColor: c.track.border,
    },
    thumb: {
        position: "absolute",
        top: 4,
        bottom: 4,
        left: 4,
        borderRadius: theme.borderRadius.full,
        backgroundColor: c.track.thumb,
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    segment: { flex: 1, paddingVertical: 10, alignItems: "center" },
    segmentText: { fontFamily: theme.font.medium, fontSize: 14 },
    card: {
        backgroundColor: c.card,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 1,
        borderColor: c.border,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
    },
    lang: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
    },
    langText: { fontSize: 12, fontWeight: "700", color: c.text.secondary },
    demo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        alignSelf: "flex-start",
        backgroundColor: c.sunSoft,
        borderRadius: theme.borderRadius.full,
        paddingHorizontal: 9,
        paddingVertical: 3,
    },
    demoText: { fontSize: 11, fontWeight: "700", color: "#8A5A12", letterSpacing: 0.3 },
    first: {
        backgroundColor: c.primaryMist,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 1,
        borderColor: c.primarySoft,
        padding: 18,
        alignItems: "center",
        gap: 6,
    },
    firstIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: 4 },
    firstTitle: { fontFamily: theme.font.title, fontSize: 17, color: c.text.primary, textAlign: "center" },
    firstText: { fontSize: 14, color: c.text.secondary, textAlign: "center", lineHeight: 20 },
    sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    sectionTitle: { fontFamily: theme.font.title, fontSize: 18, color: c.text.primary, letterSpacing: -0.3 },
    sectionAction: { color: c.primary, fontWeight: "600", fontSize: 14 },
});
