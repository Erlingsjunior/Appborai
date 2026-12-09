// Os testes da demonstração (desligada no app desde 09/12/2026) continuam valendo: aqui ela fica ligada.
process.env.EXPO_PUBLIC_MODO_DEMO ??= "1";
/**
 * Deixa o Node puro carregar os arquivos .ts do app fora do Expo (só para scripts):
 * imports sem extensão viram .ts, "@/..." aponta para a raiz e as fotos (require) viram só o nome.
 */
import { register } from "node:module";
globalThis.require = (p) => p;
register(
    "data:text/javascript," +
        encodeURIComponent(`
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
const RAIZ = ${JSON.stringify(new URL("../", import.meta.url).href)};
export async function resolve(spec, ctx, next) {
    if (spec.startsWith("@/")) spec = new URL(spec.slice(2), RAIZ).href;
    if ((spec.startsWith(".") || spec.startsWith("file:")) && !/\.[cm]?[jt]sx?$|\.json$/.test(spec)) {
        const base = new URL(spec, ctx.parentURL);
        for (const ext of [".ts", ".tsx", "/index.ts"]) {
            const u = new URL(base.href + ext);
            if (existsSync(fileURLToPath(u))) return next(u.href, ctx);
        }
    }
    return next(spec, ctx);
}
export async function load(url, ctx, next) {
    if (url.endsWith(".json")) return next(url, { ...ctx, importAttributes: { type: "json" } });
    return next(url, ctx);
}`),
);
