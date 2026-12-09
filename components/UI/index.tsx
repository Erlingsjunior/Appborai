/**
 * Peças pequenas do Boraí. Desenho vindo da Tagged (PostCard, botão pílula do
 * UpdateModal, SegmentedTabs), com o tema Maré clara.
 * Regra da casa: nunca reticências. Texto encolhe ou quebra de linha.
 */
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Animated,
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { LANGUAGES, type Language } from "@/constants/languages";
import { useI18n } from "@/hooks/useI18n";
import { MODO_DEMO } from "@/config/demo";
import { FocusImage, type FotoRef } from "./FocusImage";
import { Sino } from "../Brand/Sino";

export { FocusImage, type FotoRef } from "./FocusImage";

const c = theme.colors;

/* ───────────── Botão pílula (52px, texto inteiro, nunca cortado) ───────────── */

type ButtonProps = {
    label: string;
    onPress?: () => void;
    variant?: "cheio" | "contorno" | "suave";
    /** ícone do Ionicons, ou "sino" (o sino de balcão do concierge) */
    icon?: keyof typeof Ionicons.glyphMap | "sino";
    loading?: boolean;
    style?: StyleProp<ViewStyle>;
    compact?: boolean;
    /** apagado e sem toque (ex.: falta escolher o horário) */
    disabled?: boolean;
};

export function Button({ label, onPress, variant = "cheio", icon, loading, style, compact, disabled }: ButtonProps) {
    const fg = variant === "cheio" ? c.text.light : c.primary;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            disabled={loading || disabled}
            accessibilityState={{ disabled: !!disabled }}
            style={({ pressed }) => [
                s.btn,
                disabled && { opacity: 0.45 },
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
                    {icon === "sino" ? <Sino size={19} color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
                    <Text style={[s.btnText, compact && { fontSize: 14 }, { color: fg }]}>{label}</Text>
                </View>
            )}
        </Pressable>
    );
}

/* ───────────── Etiqueta / sugestão tocável ───────────── */

/** Respostas prontas: família dourada (#F6BF4F → #DC8F22), texto marrom escuro (contraste ~8:1). */
export const RESPOSTA = { bg: "#FEF3D9", pressed: "#FBE2A8", borda: "#DC8F22", fg: "#5C3A06" } as const;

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
    /** "resposta": resposta pronta para tocar (dourado claro, diferente dos dois balões da conversa) */
    tone?: "neutro" | "mare" | "sol" | "resposta";
    icon?: keyof typeof Ionicons.glyphMap;
}) {
    const resposta = tone === "resposta" && !selected;
    const bg = selected ? c.primary : resposta ? RESPOSTA.bg : tone === "mare" ? c.primarySoft : tone === "sol" ? c.sunSoft : c.surface;
    const fg = selected ? c.text.light : resposta ? RESPOSTA.fg : tone === "sol" ? "#8A5A12" : tone === "mare" ? c.primaryDark : c.text.primary;
    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? "button" : "text"}
            style={({ pressed }) => [
                s.chip,
                { backgroundColor: resposta && pressed ? RESPOSTA.pressed : bg, borderColor: resposta ? RESPOSTA.borda : selected || tone !== "neutro" ? "transparent" : c.border },
                resposta && s.chipResposta,
            ]}
        >
            {icon ? <Ionicons name={icon} size={14} color={fg} /> : null}
            <Text style={[s.chipText, { color: fg }]}>{label}</Text>
        </Pressable>
    );
}

/* ───────────── "Foto" do protótipo: desenho em cor (gradiente) ───────────── */

export function Photo({
    colors,
    foto,
    icon,
    height = 150,
    radius = theme.borderRadius.lg,
    style,
    children,
}: {
    colors: readonly [string, string, string];
    /** foto de verdade, com tamanho e foco; sem ela, aparece o desenho em cor */
    foto?: FotoRef;
    /** ícone da atividade, mostrado enquanto não há foto */
    icon?: keyof typeof Ionicons.glyphMap;
    height?: number;
    radius?: number;
    style?: StyleProp<ViewStyle>;
    children?: React.ReactNode;
}) {
    return (
        <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[{ height, borderRadius: radius, overflow: "hidden", justifyContent: "flex-end" }, style]}
        >
            {foto ? (
                // Corte pelo foco (o assunto da foto), não pelo centro.
                <FocusImage foto={foto} style={StyleSheet.absoluteFill} />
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

/* ───────────── Avatar: foto da conta, ilustração ou inicial ───────────── */

/** Ilustração padrão de quem ainda não tem foto: busto desenhado sobre o degradê, com um solzinho. */
function PessoaDesenhada({ size }: { size: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
            <Circle cx="76" cy="24" r="9" fill="#F6BF4F" opacity={0.9} />
            <Path d="M14 100 C16 76 32 66 50 66 C68 66 84 76 86 100 Z" fill="#FDF6EC" />
            <Circle cx="50" cy="42" r="17" fill="#FDF6EC" />
            <Path d="M33 40 C33 26 43 21 51 21 C61 21 68 28 67 40 C62 33 54 31 46 33 C40 34 36 37 33 40 Z" fill="#08566E" opacity={0.85} />
        </Svg>
    );
}

export function Avatar({
    name,
    size = 40,
    ring,
    colors = ["#7FB8C9", c.primary],
    photo,
    ilustracao,
}: {
    name: string;
    size?: number;
    ring?: boolean;
    /** duas cores do desenho */
    colors?: readonly [string, string];
    /** foto da conta (a mesma da Tagged), só para a própria pessoa logada */
    photo?: string | null;
    /** sem foto: ilustração no lugar da inicial */
    ilustracao?: boolean;
}) {
    const [erro, setErro] = useState(false);
    if (photo && !erro) {
        return (
            <Image
                source={{ uri: photo }}
                onError={() => setErro(true)}
                accessibilityIgnoresInvertColors
                style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: c.surface, flexShrink: 0, backgroundColor: c.primarySoft }}
            />
        );
    }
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
            {ilustracao ? (
                <PessoaDesenhada size={size} />
            ) : name.trim() ? (
                <Text style={{ color: "#fff", fontFamily: theme.font.title, fontSize: size * 0.4 }}>{name.trim().charAt(0)}</Text>
            ) : (
                <Ionicons name="person" size={size * 0.5} color="#fff" />
            )}
        </LinearGradient>
    );
}

/* ───────────── Selo "Demonstração" (só com o modo demonstração ligado) ───────────── */

export function DemoBadge({ style, texto }: { style?: StyleProp<ViewStyle>; texto?: string }) {
    const { t } = useI18n();
    // com texto próprio (ex.: "Exemplo" nos lugares de teste do motor), aparece mesmo fora da demonstração
    if (!MODO_DEMO && !texto) return null;
    const rotulo = texto ?? t("demo.selo");
    return (
        <View style={[s.demo, style]} accessibilityRole="text" accessibilityLabel={rotulo}>
            <Ionicons name="color-palette-outline" size={12} color="#8A5A12" />
            <Text style={s.demoText}>{rotulo}</Text>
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
    chipResposta: { borderWidth: 1.5, shadowColor: "#DC8F22", shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    sunDot: {
        position: "absolute",
        right: "18%",
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "rgba(255,255,255,0.55)",
    },
    horizon: { position: "absolute", left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" },
    support: { fontSize: theme.size.support, color: c.text.secondary, fontWeight: "400" },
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
