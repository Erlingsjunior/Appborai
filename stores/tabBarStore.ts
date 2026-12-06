import { create } from "zustand";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/** O menu flutuante some ao rolar para baixo e volta ao rolar para cima. */
type TabBarState = { hidden: boolean; setHidden: (v: boolean) => void };

export const useTabBarStore = create<TabBarState>((set, get) => ({
    hidden: false,
    setHidden: (v) => {
        if (get().hidden !== v) set({ hidden: v });
    },
}));

let lastY = 0;

/** Ligue no onScroll de qualquer lista que passa por baixo do menu. */
export function onScrollHideTabBar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = e.nativeEvent.contentOffset.y;
    const { setHidden } = useTabBarStore.getState();
    if (y < 40) setHidden(false);
    else if (y > lastY + 6) setHidden(true);
    else if (y < lastY - 6) setHidden(false);
    lastY = y;
}

/** Espaço livre no fim das telas para o último item não ficar escondido atrás do menu. */
export const TAB_BAR_SPACE = 104;
