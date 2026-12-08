/**
 * 📍 Chip "Perto de mim" (concierge e Explorar). Ligado: a base é onde a pessoa está (ou a cidade de casa).
 * Ligar tira a cidade de viagem da régua; escolher uma cidade desliga o chip.
 * Sem permissão: o toque pede a localização (a pessoa tocou: não é à força).
 * Negou e não tem cidade de casa: pergunta "Onde você mora?" e segue com ela.
 */
import React, { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/Theme";
import { useI18n } from "@/hooks/useI18n";
import { pertoAtivo, usePertoStore } from "@/stores/pertoStore";
import { usePrefsStore } from "@/stores/prefsStore";
import { EscolherCidade } from "@/components/EscolherCidade";
import { chaveDoDestino } from "@/services/cidades";

const c = theme.colors;

export function useRotuloPerto() {
    const { t } = useI18n();
    const ativo = usePertoStore(pertoAtivo);
    const casa = usePertoStore((s) => s.casa);
    return ativo === "casa" && casa ? t("perto.deCasa", { cidade: casa }) : t("perto.chip");
}

export function ChipPerto({ compacto }: { compacto?: boolean }) {
    const { t } = useI18n();
    const ativo = usePertoStore(pertoAtivo);
    const rotulo = useRotuloPerto();
    const [casaAberta, setCasaAberta] = useState(false);
    const on = !!ativo;

    const tocar = async () => {
        const perto = usePertoStore.getState();
        if (on) {
            await perto.setLigado(false);
            return;
        }
        usePrefsStore.getState().limparCidade();
        await perto.setLigado(true);
        // negou e não tem cidade de casa: pergunta onde mora
        if (!pertoAtivo(usePertoStore.getState())) setCasaAberta(true);
    };

    return (
        <>
            <Pressable
                onPress={tocar}
                style={({ pressed }) => [styles.chip, compacto && styles.compacto, on && styles.on, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={rotulo}
                accessibilityHint={t("perto.motivo")}
            >
                <Ionicons name={on ? "locate" : "locate-outline"} size={14} color={on ? "#fff" : c.primaryDark} />
                <Text style={[styles.texto, on && { color: "#fff" }]} numberOfLines={1}>
                    {rotulo}
                </Text>
            </Pressable>
            <EscolherCidade
                aberta={casaAberta}
                paraCasa
                onFechar={() => setCasaAberta(false)}
                onEscolher={(d) => {
                    usePrefsStore.getState().limparCidade();
                    usePertoStore.getState().setCasa(chaveDoDestino(d));
                }}
            />
        </>
    );
}

const styles = StyleSheet.create({
    chip: { height: 34, borderRadius: 17, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignSelf: "flex-start", flexShrink: 1, maxWidth: 220 },
    compacto: { height: 30, borderRadius: 15, backgroundColor: c.background },
    on: { backgroundColor: c.primary, borderColor: c.primary },
    texto: { fontSize: 12.5, fontWeight: "600", color: c.text.primary, flexShrink: 1 },
});
