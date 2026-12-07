/**
 * 📣 "Boraí espalhar!": os links dos instaladores ficam SÓ aqui.
 * Os links levam para a página de download no site, nunca para o arquivo .apk.
 * Assim o link não envelhece a cada versão nova.
 *
 * Quando o APK do app parceiro sair, troque PARCEIRO pela página de download dele.
 * Arquivo puro (sem React Native), coberto por __tests__/espalhar.test.mjs.
 */
export const LINKS_ESPALHAR = {
    /** app do viajante: seção "Baixar o app" do appborai.com */
    viajante: "https://appborai.com/#baixar",
    /** app do parceiro: ainda não publicado. Até lá, vai para a página do parceiro. */
    parceiro: "https://appborai.com/parceiro",
} as const;

export type QualApp = keyof typeof LINKS_ESPALHAR;

/**
 * Código de quem espalhou: o @ da pessoa, sem o "@", só com letras, números, ponto, traço ou sublinhado.
 * Vai no link como ?c=codigo. O motor ainda não conta indicações: por enquanto o link só leva o código.
 */
export function codigoDeConvite(handle?: string | null): string {
    return (handle ?? "").replace(/^@/, "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 30);
}

/** Link do instalador com o código de quem espalhou, antes do # (para o site conseguir ler). */
export function linkDeConvite(app: QualApp, handle?: string | null): string {
    const base = LINKS_ESPALHAR[app];
    const codigo = codigoDeConvite(handle);
    if (!codigo) return base;
    const [semAncora, ancora] = base.split("#");
    const sep = semAncora.includes("?") ? "&" : "?";
    return `${semAncora}${sep}c=${encodeURIComponent(codigo)}${ancora ? `#${ancora}` : ""}`;
}
