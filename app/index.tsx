import { Redirect } from "expo-router";
import { useAuthStore } from "@/stores/authStore";
import { usePrefsStore } from "@/stores/prefsStore";

/** Primeira abertura: a apresentação (uma vez só). Depois: entrada ou início. */
export default function Index() {
    const user = useAuthStore((s) => s.user);
    const carregado = usePrefsStore((s) => s.carregado);
    const restaurado = useAuthStore((s) => s.restaurado);
    const viu = usePrefsStore((s) => s.viuApresentacao);
    if (!carregado || !restaurado) return null;
    if (!viu) return <Redirect href="/apresentacao" />;
    return <Redirect href={user ? "/inicio" : "/entrada"} />;
}
