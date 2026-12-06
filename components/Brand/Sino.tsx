/**
 * 🛎️ Símbolo do concierge: o sino de balcão (campainha de recepção de hotel).
 * Mesmo desenho da página appborai.com (símbolo "i-conc"), para os dois combinarem.
 * Nunca estrelinhas ou brilhos para o concierge.
 */
import React from "react";
import Svg, { Path } from "react-native-svg";

export function Sino({ size = 22, color = "#fff", strokeWidth = 1.8 }: { size?: number; color?: string; strokeWidth?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M10 6h4" />
            <Path d="M3 20h18" />
        </Svg>
    );
}
