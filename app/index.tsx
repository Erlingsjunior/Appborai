import { Redirect } from "expo-router";
import { useAuthStore } from "@/stores/authStore";
import { usePrefsStore } from "@/stores/prefsStore";

/** Primeira abertura: a apresentação (uma vez só). Depois: o início, com ou sem conta (entrar é opcional). */
export default function Index() {
    const carregado = usePrefsStore((s) => s.carregado);
    const restaurado = useAuthStore((s) => s.restaurado);
    const viu = usePrefsStore((s) => s.viuApresentacao);
    if (!carregado || !restaurado) return null;
    if (!viu) return <Redirect href="/apresentacao" />;
    return <Redirect href="/inicio" />;
}
