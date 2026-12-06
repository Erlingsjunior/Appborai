/**
 * ⌨️ Altura do teclado, para o campo de digitar subir junto com ele.
 * No Android com a tela de ponta a ponta (edgeToEdgeEnabled), o "resize" do sistema não
 * empurra mais o app: quem sobe o campo é a tela, com este número.
 * Enquanto o teclado está aberto, a barra de abas se esconde.
 */
import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabBarStore } from "@/stores/tabBarStore";

/** Espaço que a tela deve deixar embaixo para o teclado (0 com ele fechado). */
export function useTeclado(onAbrir?: () => void): number {
    const [altura, setAltura] = useState(0);
    const { bottom } = useSafeAreaInsets();

    useEffect(() => {
        const ios = Platform.OS === "ios";
        const abre = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) => {
            // iOS: a altura já conta a faixa de baixo. Android: não conta a barra de navegação,
            // que fica por baixo do app na tela de ponta a ponta.
            setAltura(e.endCoordinates.height + (ios ? 0 : bottom));
            useTabBarStore.getState().setHidden(true);
            onAbrir?.();
        });
        const fecha = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => {
            setAltura(0);
            useTabBarStore.getState().setHidden(false);
        });
        return () => {
            abre.remove();
            fecha.remove();
            useTabBarStore.getState().setHidden(false);
        };
    }, [bottom, onAbrir]);

    return altura;
}
