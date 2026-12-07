/**
 * 👋 Apresentação: "Como funciona o Boraí", a mesma cena animada do appborai.com, adaptada ao celular.
 * 6 atos de deslizar, com os mesmos textos e a mesma ordem do site:
 *   1 Você pede · 2 Ele pergunta a todos · 3 Monta o panorama · 4 Você escolhe, ele reserva
 *   5 Viaje sem dinheiro preso · 6 Ele segue com você
 * Cada ato toca a sua animação quando aparece na tela (e para no quadro final, para dar tempo de ler).
 * Quem pediu menos movimento no celular vê direto o quadro final.
 * Aparece uma vez só (prefs.viuApresentacao); o Perfil tem a chave "Ver a apresentação de novo" (?de=perfil para ver agora).
 * Lugares inventados (os mesmos do site); nenhuma foto de pessoa.
 */
import React, { useEffect, useRef, useState } from "react";
import {
    AccessibilityInfo,
    Animated,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { theme } from "@/constants/Theme";
import { Button } from "@/components/UI";
import { Wordmark } from "@/components/Brand/Wordmark";
import { Sino } from "@/components/Brand/Sino";
import { useI18n } from "@/hooks/useI18n";
import { useAuthStore } from "@/stores/authStore";
import { usePrefsStore } from "@/stores/prefsStore";
import {
    contagemDoAto2,
    desenhoDeQr,
    destinoDaApresentacao,
    DURACAO_ATOS,
    ESCOLHIDOS,
    PANORAMA,
    redeDoAto2,
    TOTAL_TELAS,
    type No,
} from "@/services/apresentacao";

const c = theme.colors;
type Icone = keyof typeof Ionicons.glyphMap;

const PALCO = 384;
const AZUL = "#0A6E8C";
const VERDE = "#2E8B57";
const VERDE_F = "#1F6E43";
const CINZA = "#A3ABB0";
const CLARO = "#8FB8C6";
const OURO = "#7A4F0E";

const cl = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, v: number) => a + (b - a) * v;
const reais = (v: number) => `R$ ${v}`;

/* ───────────── relógio de cada ato ───────────── */

/** Segundos desde que o ato apareceu (para no fim). Sem movimento: já começa no fim. */
function useTempo(ativo: boolean, fim: number, calmo: boolean) {
    const [t, setT] = useState(0);
    useEffect(() => {
        if (!ativo) {
            setT(0);
            return;
        }
        if (calmo) {
            setT(fim);
            return;
        }
        // ~30 quadros por segundo; para sozinho no fim do ato
        const t0 = Date.now();
        const id = setInterval(() => {
            const v = (Date.now() - t0) / 1000;
            setT(Math.min(v, fim));
            if (v >= fim) clearInterval(id);
        }, 33);
        return () => clearInterval(id);
    }, [ativo, fim, calmo]);
    return t;
}

/** Entra subindo de leve e aparecendo (quando é montado). */
function Surge({ children, style }: { children: React.ReactNode; style?: object }) {
    const v = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: true }).start();
    }, [v]);
    return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>{children}</Animated.View>;
}

/* ───────────── peças pequenas ───────────── */

const ICONE_GRUPO: Record<number, Icone> = { 1: "bed-outline", 2: "restaurant-outline", 3: "water-outline" };
const COR_GRUPO: Record<number, [string, string]> = {
    1: ["#7FB8C9", "#0A6E8C"],
    2: ["#F3C9A5", "#C0533A"],
    3: ["#A8DCC0", "#2E8B57"],
};

function Miniatura({ grupo, tam = 26 }: { grupo: number; tam?: number }) {
    return (
        <LinearGradient colors={COR_GRUPO[grupo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: tam, height: tam, borderRadius: tam * 0.28, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={ICONE_GRUPO[grupo]} size={tam * 0.5} color="#fff" />
        </LinearGradient>
    );
}

function Qr({ texto, tam }: { texto: string; tam: number }) {
    const grade = desenhoDeQr(texto);
    const p = tam / grade.length;
    return (
        <View style={{ width: tam, height: tam }}>
            {grade.map((linha, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                    {linha.map((on, k) => (
                        <View key={k} style={{ width: p, height: p, backgroundColor: on ? c.text.primary : "transparent" }} />
                    ))}
                </View>
            ))}
        </View>
    );
}

function SinoRedondo({ tam = 28 }: { tam?: number }) {
    return (
        <View style={{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}>
            <View style={{ marginTop: -(tam * 0.55) / 12 }}>
                <Sino size={tam * 0.55} color="#fff" strokeWidth={2} />
            </View>
        </View>
    );
}

function Pontinhos({ t, cor = AZUL, tam = 6 }: { t: number; cor?: string; tam?: number }) {
    return (
        <View style={{ flexDirection: "row", gap: tam * 0.7, alignItems: "center", height: tam + 4 }}>
            {[0, 1, 2].map((k) => (
                <View key={k} style={{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: cor, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - k * 0.9)) }} />
            ))}
        </View>
    );
}

/** O celular do concierge: topo com o sino e "disponível agora". */
function Celular({ children, cena }: { children: React.ReactNode; cena: (k: string) => string }) {
    return (
        <View style={styles.cel}>
            <View style={styles.celTopo}>
                <SinoRedondo />
                <View style={{ flex: 1 }}>
                    <Text style={styles.celNome}>{cena("cel")}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: VERDE }} />
                        <Text style={styles.celOnline}>{cena("online")}</Text>
                    </View>
                </View>
            </View>
            <View style={styles.celTela}>{children}</View>
        </View>
    );
}

const BalaoEu = ({ texto }: { texto: string }) => (
    <Surge style={styles.eu}>
        <Text style={styles.euText}>{texto}</Text>
    </Surge>
);
const BalaoEle = ({ texto }: { texto: string }) => (
    <Surge style={styles.ele}>
        <Text style={styles.eleText}>{texto}</Text>
    </Surge>
);
const Digitando = ({ t }: { t: number }) => (
    <View style={[styles.ele, { paddingVertical: 10 }]}>
        <Pontinhos t={t} />
    </View>
);
const Status = ({ texto, ok }: { texto: string; ok?: boolean }) => (
    <Surge style={[styles.status, ok && styles.statusOk]}>
        <Text style={[styles.statusText, ok && { color: VERDE_F }]}>{texto}</Text>
    </Surge>
);

/** Uma conversa que vai aparecendo: [quem, texto, quando]. "ele" mostra antes 1,1 s de "digitando". */
function Conversa({ falas, t }: { falas: ["eu" | "ele", string, number][]; t: number }) {
    return (
        <View style={styles.conversa}>
            {falas.map(([quem, texto, em], k) => {
                if (quem === "ele" && t >= em - 1.1 && t < em) return <Digitando key={k} t={t} />;
                if (t < em) return null;
                return quem === "eu" ? <BalaoEu key={k} texto={texto} /> : <BalaoEle key={k} texto={texto} />;
            })}
        </View>
    );
}

/* ───────────── os 6 atos ───────────── */

function Ato1({ t, cena }: { t: number; cena: (k: string) => string }) {
    return (
        <Celular cena={cena}>
            <Conversa
                t={t}
                falas={[
                    ["eu", cena("c1"), 0.4],
                    ["ele", cena("c2"), 2.7],
                ]}
            />
        </Celular>
    );
}

const REDE = redeDoAto2();

function Linha({ x0, y0, x1, y1, cor, alfa }: { x0: number; y0: number; x1: number; y1: number; cor: string; alfa: number }) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d = Math.sqrt(dx * dx + dy * dy);
    return (
        <View
            pointerEvents="none"
            style={{ position: "absolute", left: (x0 + x1) / 2 - d / 2, top: (y0 + y1) / 2 - 0.5, width: d, height: 1, backgroundColor: cor, opacity: alfa, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }}
        />
    );
}

function Ato2({ t, cena }: { t: number; cena: (k: string) => string }) {
    const [caixa, setCaixa] = useState({ w: 0, h: 0 });
    const { lugares, perguntas, respostas } = contagemDoAto2(REDE.nos, t);
    const { w, h } = caixa;
    const hx = REDE.cx * w;
    const hy = REDE.cy * h;
    const pos = (n: No) => [n.x * w, n.y * h] as const;

    return (
        <View style={{ flex: 1 }}>
            <View style={styles.hud}>
                {(
                    [
                        [lugares, "h1"],
                        [perguntas, "h2"],
                        [respostas, "h3"],
                    ] as [number, string][]
                ).map(([n, k]) => (
                    <View key={k} style={{ flex: 1, alignItems: "center" }}>
                        <Text style={styles.hudNum}>{n}</Text>
                        <Text style={styles.hudText} numberOfLines={2}>
                            {cena(k)}
                        </Text>
                    </View>
                ))}
            </View>
            <View style={{ flex: 1 }} onLayout={(e) => setCaixa({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
                {w > 0 ? (
                    <>
                        {/* fios do concierge até cada lugar que já recebeu a pergunta */}
                        {REDE.nos.map((n, i) => {
                            const [x, y] = pos(n);
                            return t >= n.ida + 0.6 ? <Linha key={`f${i}`} x0={hx} y0={hy} x1={x} y1={y} cor={t >= n.volta + 0.6 ? (n.cheio ? CINZA : VERDE) : AZUL} alfa={0.18} /> : null;
                        })}
                        {/* ondas saindo do concierge enquanto pergunta */}
                        {[0, 1, 2].map((k) => {
                            const o = (t * 0.7 + k / 3) % 1;
                            const r = 26 + o * Math.min(w, h) * 0.42;
                            return <View key={`o${k}`} pointerEvents="none" style={{ position: "absolute", left: hx - r, top: hy - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 1.5, borderColor: AZUL, opacity: (1 - o) * 0.4 * cl(6.5 - t) }} />;
                        })}
                        {/* os lugares */}
                        {REDE.nos.map((n, i) => {
                            const [x, y] = pos(n);
                            const chegou = t >= n.ida + 0.6;
                            const voltou = t >= n.volta + 0.6;
                            const cor = voltou ? (n.cheio ? CINZA : VERDE) : chegou ? AZUL : CLARO;
                            const r = n.esc >= 0 ? 5 : chegou && !voltou ? 4 : 3.2;
                            return <View key={`n${i}`} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: cor, opacity: chegou ? 1 : 0.5 }} />;
                        })}
                        {/* a pergunta indo (azul) e a resposta voltando (verde) */}
                        {REDE.nos.map((n, i) => {
                            const [x, y] = pos(n);
                            const ida = (t - n.ida) / 0.6;
                            const volta = (t - n.volta) / 0.6;
                            const v = ida > 0 && ida < 1 ? ida : volta > 0 && volta < 1 ? 1 - volta : -1;
                            if (v < 0) return null;
                            const e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
                            const cor = ida > 0 && ida < 1 ? AZUL : n.cheio ? CINZA : VERDE;
                            return <View key={`r${i}`} style={{ position: "absolute", left: lerp(hx, x, e) - 3.5, top: lerp(hy, y, e) - 3.5, width: 7, height: 7, borderRadius: 3.5, backgroundColor: cor }} />;
                        })}
                        {/* o concierge no meio */}
                        <View style={[styles.hub, { left: hx - 26, top: hy - 26 }]}>
                            <Text style={styles.hubBor}>
                                Bor<Text style={{ color: "#C98418" }}>aí</Text>
                            </Text>
                        </View>
                        {/* balões dos 3 escolhidos: carregando… e depois a resposta, com "responde na hora" */}
                        {REDE.nos
                            .filter((n) => n.esc >= 0)
                            .map((n) => {
                                if (t < n.ida + 0.6) return null;
                                const [x, y] = pos(n);
                                const l = ESCOLHIDOS[n.esc];
                                const esperando = t < n.volta;
                                const direita = n.x > 0.5;
                                const larg = Math.min(170, w * 0.58);
                                return (
                                    <Surge key={`b${n.esc}`} style={{ position: "absolute", width: larg, left: direita ? Math.min(w - larg - 2, x - larg + 22) : Math.max(2, x - 22), top: y - (esperando ? 50 : 66) }}>
                                        {!esperando ? (
                                            <View style={[styles.naHora, direita ? { alignSelf: "flex-end" } : null]}>
                                                <Ionicons name="flash" size={10} color="#fff" />
                                                <Text style={styles.naHoraText}>{cena("rh")}</Text>
                                            </View>
                                        ) : null}
                                        <View style={[styles.balao, { borderColor: esperando ? AZUL : VERDE }]}>
                                            <Text style={styles.balaoNome} numberOfLines={1}>
                                                {l.nome}
                                            </Text>
                                            {esperando ? <Pontinhos t={t + n.ida * 3} tam={5} /> : <Text style={styles.balaoSub}>{`${cena("cl")} · ${reais(l.preco)}`}</Text>}
                                        </View>
                                    </Surge>
                                );
                            })}
                    </>
                ) : null}
            </View>
        </View>
    );
}

/** O panorama: os 3 grupos e os 7 lugares. No ato 4, os escolhidos ganham a marca. */
function Panorama({ t, cena, ato4 }: { t: number; cena: (k: string) => string; ato4?: boolean }) {
    let k = -1;
    return (
        <View style={{ gap: 3 }}>
            <Text style={styles.panoTitulo}>{cena("p0")}</Text>
            {[1, 2, 3].map((g) => (
                <View key={g} style={{ gap: 3 }}>
                    {ato4 || t >= 0.3 + g * 0.35 ? <Text style={styles.grupo}>{cena(`g${g}`)}</Text> : null}
                    {PANORAMA.filter((l) => l.grupo === g).map((l) => {
                        k++;
                        if (!ato4 && t < 0.5 + k * 0.32) return null;
                        const escolhido = ato4 && l.escolhido && t >= 0.8 + ESCOLHIDOS.indexOf(l as (typeof ESCOLHIDOS)[number]) * 0.8;
                        const apaga = ato4 && !l.escolhido && t >= 2.6;
                        return (
                            <Surge key={l.nome} style={[styles.op, escolhido && styles.opEsc, apaga && { opacity: 0.4 }]}>
                                <Miniatura grupo={g} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.opNome} numberOfLines={1}>
                                        {l.nome}
                                    </Text>
                                    <Text style={styles.opSub} numberOfLines={1}>{`${l.cidade} · ★ ${l.nota}`}</Text>
                                </View>
                                {escolhido ? (
                                    <Ionicons name="checkmark-circle" size={20} color={c.primary} />
                                ) : (
                                    <View style={{ alignItems: "flex-end" }}>
                                        <Text style={styles.opDesde}>{cena("desde")}</Text>
                                        <Text style={styles.opPreco}>{reais(l.preco)}</Text>
                                    </View>
                                )}
                            </Surge>
                        );
                    })}
                </View>
            ))}
        </View>
    );
}

function Ato3({ t, cena }: { t: number; cena: (k: string) => string }) {
    return (
        <View style={styles.cartaoCena}>
            <Panorama t={t} cena={cena} />
        </View>
    );
}

function Ato4({ t, cena }: { t: number; cena: (k: string) => string }) {
    if (t < 4.2)
        return (
            <View style={styles.cartaoCena}>
                <Panorama t={t} cena={cena} ato4 />
                {t >= 3.0 ? (
                    <View style={styles.rodape}>
                        <Status texto={cena("p1")} />
                    </View>
                ) : null}
            </View>
        );
    return (
        <View style={{ gap: 8 }}>
            <Surge style={styles.cartaoCena}>
                <Text style={[styles.panoTitulo, { color: VERDE_F }]}>{cena("q0")}</Text>
                <View style={{ gap: 5, marginTop: 2 }}>
                    {ESCOLHIDOS.map((l, i) =>
                        t >= 4.4 + i * 0.3 ? (
                            <Surge key={l.nome} style={styles.qrLinha}>
                                <Qr texto={l.nome} tam={34} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.opNome} numberOfLines={1}>
                                        {l.nome}
                                    </Text>
                                    <Text style={styles.opSub}>{cena("q1")}</Text>
                                </View>
                                <Ionicons name="checkmark-circle" size={18} color={VERDE} />
                            </Surge>
                        ) : null,
                    )}
                </View>
            </Surge>
            {/* do outro lado: o mesmo QR Code aparece no app de quem recebe */}
            {t >= 5.6 ? (
                <Surge style={styles.parceiro}>
                    <View style={styles.parceiroQr}>
                        <Qr texto={ESCOLHIDOS[0].nome} tam={42} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.parceiroRotulo}>{cena("pc0")}</Text>
                        <Text style={styles.opNome} numberOfLines={1}>
                            {ESCOLHIDOS[0].nome}
                        </Text>
                        <Text style={styles.parceiroText}>{cena("pc")}</Text>
                    </View>
                </Surge>
            ) : null}
        </View>
    );
}

function Ato5({ t, cena }: { t: number; cena: (k: string) => string }) {
    const balanco = Math.sin(t * 1.6) * 3;
    return (
        <LinearGradient colors={["#DCEFF4", "#F6E7C8"]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.viagem}>
            <View style={{ flexDirection: "row", justifyContent: "center", gap: 10, transform: [{ translateY: balanco }] }}>
                {[1, 2, 3].map((g) => (
                    <View key={g} style={{ transform: [{ rotate: `${(g - 2) * 6}deg` }] }}>
                        <Miniatura grupo={g} tam={62} />
                    </View>
                ))}
            </View>
            <View style={{ gap: 6, marginTop: 14 }}>
                {["v1", "v2", "v3", "v4"].map((k, i) =>
                    t >= 0.8 * (i + 1) ? (
                        <Surge key={k} style={styles.chipViagem}>
                            <Ionicons name={i === 3 ? "qr-code" : "checkmark-circle"} size={16} color={VERDE_F} />
                            <Text style={styles.chipViagemText}>{cena(k)}</Text>
                        </Surge>
                    ) : null,
                )}
            </View>
        </LinearGradient>
    );
}

function Ato6({ t, cena }: { t: number; cena: (k: string) => string }) {
    return (
        <Celular cena={cena}>
            <Conversa
                t={t}
                falas={[
                    ["eu", cena("d1"), 0.4],
                    ["ele", cena("d2"), 2.4],
                    ["eu", cena("d3"), 4.0],
                    ["ele", cena("d4"), 6.0],
                    ["eu", cena("d5"), 7.6],
                    ["ele", cena("d6"), 9.6],
                ]}
            />
        </Celular>
    );
}

const ATOS = [Ato1, Ato2, Ato3, Ato4, Ato5, Ato6];

function Cena({ i, ativo, calmo }: { i: number; ativo: boolean; calmo: boolean }) {
    const { t: tr } = useI18n();
    const t = useTempo(ativo, DURACAO_ATOS[i], calmo);
    const cena = (k: string) => tr(`apresentacao.cena.${k}`);
    const Ato = ATOS[i];
    return (
        <View style={styles.palco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Ato t={t} cena={cena} />
        </View>
    );
}

/* ───────────── a tela ───────────── */

export default function Apresentacao() {
    const { t } = useI18n();
    const router = useRouter();
    const { de } = useLocalSearchParams<{ de?: string }>();
    const dePerfil = de === "perfil";
    const logado = useAuthStore((s) => !!s.user);
    const marcarVista = usePrefsStore((s) => s.setViuApresentacao);
    const [largura, setLargura] = useState(0);
    const [atual, setAtual] = useState(0);
    const [calmo, setCalmo] = useState(false);
    const rolo = useRef<ScrollView>(null);
    const ultima = atual === TOTAL_TELAS - 1;

    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled()
            .then(setCalmo)
            .catch(() => {});
    }, []);

    const terminar = () => {
        marcarVista(true);
        const destino = destinoDaApresentacao(dePerfil, logado);
        if (destino === "voltar") router.back();
        else router.replace(destino);
    };

    const irPara = (i: number) => {
        rolo.current?.scrollTo({ x: i * largura, animated: true });
        setAtual(i);
    };

    const aoRolar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!largura) return;
        const i = Math.round(e.nativeEvent.contentOffset.x / largura);
        if (i !== atual) setAtual(Math.max(0, Math.min(TOTAL_TELAS - 1, i)));
    };

    return (
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
            <View style={styles.topo}>
                <Wordmark size={26} />
                <Pressable onPress={terminar} style={styles.pular} accessibilityRole="button" accessibilityLabel={dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.pular")} hitSlop={8}>
                    <Text style={styles.pularText}>{dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.pular")}</Text>
                </Pressable>
            </View>

            {largura > 0 ? (
                <ScrollView ref={rolo} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={aoRolar} scrollEventThrottle={32} style={{ flex: 1 }}>
                    {Array.from({ length: TOTAL_TELAS }, (_, i) => (
                        <ScrollView key={i} style={{ width: largura }} contentContainerStyle={styles.pagina} showsVerticalScrollIndicator={false}>
                            <View style={styles.selo}>
                                <Text style={styles.seloNum}>{i + 1}</Text>
                                <Text style={styles.seloText}>{t(`apresentacao.atos.${i}.selo`)}</Text>
                            </View>
                            <Text style={styles.titulo} accessibilityRole="header">
                                {t(`apresentacao.atos.${i}.titulo`)}
                            </Text>
                            <Text style={styles.texto}>{t(`apresentacao.atos.${i}.texto`)}</Text>
                            <Cena i={i} ativo={i === atual} calmo={calmo} />
                            {i === 1 || i === 2 || i === 3 ? <Text style={styles.nota}>{t("apresentacao.nota")}</Text> : null}
                        </ScrollView>
                    ))}
                </ScrollView>
            ) : (
                <View style={{ flex: 1 }} />
            )}

            <View style={styles.pe}>
                <View style={styles.pontos} accessibilityLabel={t("apresentacao.passo", { n: atual + 1, total: TOTAL_TELAS })}>
                    {Array.from({ length: TOTAL_TELAS }, (_, i) => (
                        <Pressable key={i} onPress={() => irPara(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${t("apresentacao.passo", { n: i + 1, total: TOTAL_TELAS })}: ${t(`apresentacao.atos.${i}.selo`)}`}>
                            <View style={[styles.ponto, i === atual && styles.pontoOn]} />
                        </Pressable>
                    ))}
                </View>
                <Button
                    label={ultima ? (dePerfil ? t("apresentacao.voltarPerfil") : t("apresentacao.comecar")) : t("apresentacao.proximo")}
                    icon={ultima ? "sino" : "arrow-forward"}
                    onPress={() => (ultima ? terminar() : irPara(atual + 1))}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    topo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
    pular: { paddingHorizontal: 16, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    pularText: { color: c.primaryDark, fontWeight: "700", fontSize: 14 },
    pagina: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, gap: 8 },
    selo: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: c.sunSoft, paddingLeft: 4, paddingRight: 10, paddingVertical: 3, borderRadius: 999 },
    seloNum: { width: 20, height: 20, borderRadius: 10, backgroundColor: c.primary, color: "#fff", fontSize: 11, fontWeight: "800", textAlign: "center", lineHeight: 20 },
    seloText: { color: OURO, fontWeight: "700", fontSize: 12.5 },
    titulo: { fontFamily: theme.font.title, fontSize: 22, lineHeight: 28, color: c.text.primary, letterSpacing: -0.3 },
    texto: { fontSize: 14.5, lineHeight: 21, color: c.text.secondary },
    nota: { fontSize: 11.5, color: c.text.secondary, textAlign: "center" },
    pe: { paddingHorizontal: 20, paddingBottom: 12, paddingTop: 6, gap: 12 },
    pontos: { flexDirection: "row", justifyContent: "center", gap: 8 },
    ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#C5D9E0" },
    pontoOn: { width: 24, backgroundColor: c.primary },

    palco: { height: PALCO, marginTop: 4, backgroundColor: "#EEF4F6", borderRadius: 24, padding: 10, borderWidth: 1, borderColor: c.primarySoft, overflow: "hidden" },

    cel: { flex: 1, backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    celTopo: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border },
    celNome: { fontWeight: "700", fontSize: 13.5, color: c.text.primary },
    celOnline: { fontSize: 11.5, color: VERDE_F },
    celTela: { flex: 1, padding: 10, justifyContent: "flex-end", overflow: "hidden" },
    conversa: { gap: 6, justifyContent: "flex-end" },
    eu: { alignSelf: "flex-end", maxWidth: "88%", backgroundColor: c.primary, borderRadius: 14, borderBottomRightRadius: 4, paddingHorizontal: 10, paddingVertical: 7 },
    euText: { color: "#fff", fontSize: 12.5, lineHeight: 17 },
    ele: { alignSelf: "flex-start", maxWidth: "88%", backgroundColor: c.primaryMist, borderRadius: 14, borderBottomLeftRadius: 4, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: c.primarySoft },
    eleText: { color: c.text.primary, fontSize: 12.5, lineHeight: 17 },
    status: { alignSelf: "center", backgroundColor: c.surface, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: c.primarySoft },
    statusOk: { backgroundColor: "#E6F3EC", borderColor: "#BFE0CC" },
    statusText: { fontSize: 12, fontWeight: "700", color: c.primaryDark },
    rodape: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },

    hud: { flexDirection: "row", gap: 6, paddingBottom: 4 },
    hudNum: { fontFamily: theme.font.title, fontSize: 22, lineHeight: 26, color: c.primaryDark, fontVariant: ["tabular-nums"] },
    hudText: { fontSize: 10.5, color: c.text.secondary, textAlign: "center" },
    hub: { position: "absolute", width: 52, height: 52, borderRadius: 26, backgroundColor: "#fff", borderWidth: 3, borderColor: "#E3EEF1", alignItems: "center", justifyContent: "center", shadowColor: AZUL, shadowOpacity: 0.25, shadowRadius: 10, elevation: 3 },
    hubBor: { fontFamily: theme.font.title, fontSize: 14, color: AZUL },
    balao: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1.2, paddingHorizontal: 8, paddingVertical: 4 },
    balaoNome: { fontSize: 11, fontWeight: "700", color: c.text.primary },
    balaoSub: { fontSize: 11, fontWeight: "700", color: VERDE_F },
    naHora: { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-start", backgroundColor: VERDE_F, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginBottom: 2 },
    naHoraText: { color: "#fff", fontSize: 10, fontWeight: "700" },

    cartaoCena: { backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.border, padding: 10, flexGrow: 1 },
    panoTitulo: { fontFamily: theme.font.title, fontSize: 15, color: c.text.primary },
    grupo: { fontSize: 11, fontWeight: "700", color: c.text.secondary, marginTop: 3 },
    op: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1.5, borderColor: "transparent" },
    opEsc: { borderColor: c.primary, backgroundColor: c.primaryMist },
    opNome: { fontSize: 12.5, fontWeight: "700", color: c.text.primary },
    opSub: { fontSize: 11, color: c.text.secondary },
    opDesde: { fontSize: 9.5, color: c.text.secondary },
    opPreco: { fontSize: 12.5, fontWeight: "800", color: c.primaryDark },
    qrLinha: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.primaryMist, borderRadius: 12, padding: 6 },
    parceiro: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.sunSoft, borderRadius: 16, padding: 10, borderLeftWidth: 4, borderLeftColor: c.sun },
    parceiroQr: { backgroundColor: "#fff", borderRadius: 8, padding: 4 },
    parceiroRotulo: { fontSize: 11, fontWeight: "700", color: OURO },
    parceiroText: { fontSize: 11.5, color: "#5C3A06" },

    viagem: { flex: 1, borderRadius: 18, padding: 14, justifyContent: "center" },
    chipViagem: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "center", backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
    chipViagemText: { fontSize: 13, fontWeight: "700", color: VERDE_F },
});
