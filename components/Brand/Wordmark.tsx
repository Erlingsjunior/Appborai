/**
 * 🔤 Wordmark "Boraí" — a marca oficial, desenhada (não é texto solto).
 * "Bor" em Azul Maré; "aí" em dourado Sol; o acento do í é uma faísca.
 * Fonte dos traços: assets/marca/borai-logo.svg (vinda da landing).
 * Nunca escrever a marca em Text solto: use sempre este componente.
 */
import React, { useId } from "react";
import { View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { theme } from "@/constants/Theme";

const B =
    "M641 -192Q641 -102 579 -51Q517 0 405 0L56 0L56 -705L394 -705Q502 -705 563.5 -657Q625 -609 625 -522Q625 -460 592.5 -418.5Q560 -377 506 -362Q568 -348 604.5 -300.5Q641 -253 641 -192ZM252 -425L351 -425Q425 -425 425 -486Q425 -549 351 -549L252 -549L252 -425ZM440 -220Q440 -252 420.5 -269Q401 -286 365 -286L252 -286L252 -158L366 -158Q440 -158 440 -220Z";
const O =
    "M24 -281Q24 -368 62.5 -433Q101 -498 167.5 -533Q234 -568 318 -568Q402 -568 468.5 -533Q535 -498 573.5 -433Q612 -368 612 -281Q612 -194 573.5 -128.5Q535 -63 468 -28Q401 7 317 7Q233 7 166.5 -28Q100 -63 62 -128Q24 -193 24 -281ZM413 -281Q413 -338 385.5 -368Q358 -398 318 -398Q278 -398 251 -368Q224 -338 224 -281Q224 -223 250 -193Q276 -163 317 -163Q358 -163 385.5 -193.5Q413 -224 413 -281Z";
const R = "M433 -566L433 -357L378 -357Q314 -357 283 -332Q252 -307 252 -245L252 0L56 0L56 -561L252 -561L252 -462Q285 -510 332 -538Q379 -566 433 -566Z";
const A =
    "M263 -568Q321 -568 363 -545Q405 -522 428 -483L428 -561L624 -561L624 0L428 0L428 -78Q405 -39 362.5 -16Q320 7 263 7Q196 7 141.5 -28Q87 -63 55.5 -128.5Q24 -194 24 -281Q24 -368 55.5 -433Q87 -498 141.5 -533Q196 -568 263 -568ZM326 -397Q282 -397 253 -366.5Q224 -336 224 -281Q224 -227 253 -195.5Q282 -164 326 -164Q369 -164 398.5 -195Q428 -226 428 -281Q428 -335 398.5 -366Q369 -397 326 -397Z";
const I = "M272 -561L272 0L75 0L75 -561L272 -561Z";
const FAISCA = "M2442.6 -797.7Q2430.9 -698.2 2524.2 -661.9Q2424.7 -673.6 2388.4 -580.3Q2400.1 -679.8 2306.8 -716.1Q2406.3 -704.4 2442.6 -797.7Z";

const VB_W = 2585;
const VB_H = 851;

/**
 * @param size  altura de referência, como um tamanho de fonte (52 ≈ o antigo Wordmark 52).
 * @param negative  "Bor" em branco, para fundos escuros.
 */
export function Wordmark({ size = 44, negative = false, color }: { size?: number; negative?: boolean; color?: string }) {
    const id = "borai-sol-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const h = size * 0.85;
    const w = (h * VB_W) / VB_H;
    const bor = color ?? (negative ? "#FFFFFF" : theme.colors.primary);
    return (
        <View accessible accessibilityRole="header" accessibilityLabel="Boraí" style={{ width: w, height: h }}>
            <Svg width={w} height={h} viewBox={`-20 -821 ${VB_W} ${VB_H}`}>
                <Defs>
                    <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-821" x2="0" y2="0">
                        <Stop offset="0" stopColor="#F6BC52" />
                        <Stop offset="0.45" stopColor="#E9A23B" />
                        <Stop offset="1" stopColor="#D18A16" />
                    </LinearGradient>
                </Defs>
                <G fill={bor}>
                    <Path transform="translate(-56 0)" d={B} />
                    <Path transform="translate(570 0)" d={O} />
                    <Path transform="translate(1161 0)" d={R} />
                </G>
                <G fill={`url(#${id})`} stroke={negative ? undefined : "#AE6F0C"} strokeWidth={negative ? 0 : 12} strokeLinejoin="round">
                    <Path transform="translate(1563 0)" d={A} />
                    <Path transform="translate(2198 0)" d={I} />
                    <Path d={FAISCA} />
                </G>
            </Svg>
        </View>
    );
}
