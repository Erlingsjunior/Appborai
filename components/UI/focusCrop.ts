/**
 * 🎯 Corte pelo ponto de foco (lógica pura, vinda da Tagged v1.8.1, commit 2b7f0c6).
 * O `resizeMode="cover"` corta sempre pelo centro: numa foto de paisagem dentro de um
 * cartão deitado, sobra céu e o assunto some. Aqui a foto cobre o espaço todo, mas
 * o enquadramento segue o ponto de foco (o assunto). Sem foco marcado, puxa para o
 * terço de cima. Sem dependência de React Native, para poder testar com o Node.
 */
export interface FocusPoint {
    /** 0 = borda esquerda, 1 = borda direita */
    x: number;
    /** 0 = topo, 1 = base */
    y: number;
}

/** Sem foco marcado: centro na horizontal, terço de cima na vertical. */
export const DEFAULT_FOCUS: FocusPoint = { x: 0.5, y: 0.3 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Tamanho e posição da imagem para COBRIR o espaço (cw×ch) deixando o ponto de foco
 * o mais perto possível do centro, sem nunca mostrar borda vazia.
 */
export function focusCropLayout(cw: number, ch: number, iw: number, ih: number, focus: FocusPoint = DEFAULT_FOCUS) {
    const scale = Math.max(cw / iw, ch / ih);
    const width = iw * scale;
    const height = ih * scale;
    const fx = clamp(Number.isFinite(focus.x) ? focus.x : DEFAULT_FOCUS.x, 0, 1);
    const fy = clamp(Number.isFinite(focus.y) ? focus.y : DEFAULT_FOCUS.y, 0, 1);
    const left = clamp(cw / 2 - fx * width, cw - width, 0);
    const top = clamp(ch / 2 - fy * height, ch - height, 0);
    return { width, height, left, top };
}
