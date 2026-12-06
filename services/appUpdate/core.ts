/**
 * 🚀 Atualização do app sem loja (o mesmo sistema da Tagged, v1.4.31 → v1.6.1).
 *
 * Um manifesto público no GitHub Releases diz qual é a versão mais nova:
 *
 *   repositório: github.com/Erlingsjunior/borai-releases
 *   ├─ latest.json         ← { version, versionCode, apkUrl, mandatory?, notes }
 *   └─ borai-latest.apk    ← o APK da versão
 *
 * O app lê o latest.json (uns 300 bytes) ao abrir. Se o versionCode de lá for
 * maior que o instalado, mostra o aviso com "Atualizar agora" e "Depois".
 * Só fica obrigatório (sem "Depois") se o latest.json disser `"mandatory": true`.
 *
 * Lógica pura, sem React Native: dá para testar com o Node (npm test).
 * Contrato: best-effort. Sem internet, HTTP de erro, JSON quebrado, versionCode
 * ilegível → devolve null e nunca lança. A checagem nunca atrapalha o uso.
 */

export const RELEASES_REPO = "Erlingsjunior/borai-releases";
export const MANIFEST_URL = `https://github.com/${RELEASES_REPO}/releases/latest/download/latest.json`;
export const APK_PADRAO = `https://github.com/${RELEASES_REPO}/releases/latest/download/borai-latest.apk`;

export type Idioma = "pt" | "en" | "es";

export interface AppUpdateInfo {
    /** Versão nova, para mostrar ("0.1.3"). */
    version: string;
    /** versionCode do Android da versão nova. */
    versionCode: number;
    /** Endereço do APK. */
    apkUrl: string;
    /** true: o aviso não tem "Depois" (só para versão que conserta algo grave). */
    mandatory: boolean;
    /** Novidades, já no idioma do app (até 6 linhas curtas). */
    notes: string[];
}

type Resposta = { ok: boolean; status: number; json: () => Promise<unknown> };
type Buscar = (url: string, init?: { headers?: Record<string, string> }) => Promise<Resposta>;

/** Novidades: lista simples, ou uma lista por idioma ({ pt: [...], en: [...], es: [...] }). */
function notasNoIdioma(notes: unknown, idioma: Idioma): string[] {
    let lista: unknown = notes;
    if (notes && typeof notes === "object" && !Array.isArray(notes)) {
        const porIdioma = notes as Record<string, unknown>;
        lista = porIdioma[idioma] ?? porIdioma.pt;
    }
    return Array.isArray(lista) ? lista.map(String).filter((l) => l.trim()).slice(0, 6) : [];
}

/** Lê o manifesto já baixado e diz se há versão nova. null = nada a fazer. */
export function lerManifesto(data: unknown, instalado: number, idioma: Idioma = "pt"): AppUpdateInfo | null {
    if (!data || typeof data !== "object") return null;
    const d = data as Record<string, unknown>;
    const versionCode = Number(d.versionCode);
    if (!Number.isFinite(versionCode) || versionCode <= instalado) return null;
    const apkUrl = typeof d.apkUrl === "string" && /^https:\/\//.test(d.apkUrl) ? d.apkUrl : APK_PADRAO;
    return {
        version: typeof d.version === "string" ? d.version : String(d.version ?? ""),
        versionCode,
        apkUrl,
        mandatory: d.mandatory === true,
        notes: notasNoIdioma(d.notes, idioma),
    };
}

/**
 * Busca o manifesto e compara com o versionCode instalado.
 * `buscar` é o fetch (injetado para testar sem internet de verdade).
 */
export async function checkForUpdate(opts: { instalado: number; idioma?: Idioma; buscar?: Buscar }): Promise<AppUpdateInfo | null> {
    try {
        if (!(opts.instalado > 0)) return null; // versão instalada ilegível: melhor não avisar nada
        const buscar = opts.buscar ?? (globalThis.fetch as unknown as Buscar | undefined);
        if (!buscar) return null;
        const res = await buscar(MANIFEST_URL, { headers: { "Cache-Control": "no-cache" } }).catch(() => null);
        if (!res || !res.ok) return null;
        const data = await res.json().catch(() => null);
        return lerManifesto(data, opts.instalado, opts.idioma ?? "pt");
    } catch {
        return null;
    }
}

/** Menor APK plausível (o do Boraí tem ~100 MB). Abaixo disso é página de erro, não APK. */
export const MIN_APK_BYTES = 5 * 1024 * 1024;

/**
 * O download trouxe mesmo um APK? (Lição da Tagged v1.6.1: o GitHub já respondeu 504
 * com uma página HTML de 92 bytes, e o instalador do Android dizia "problema ao analisar o pacote".)
 */
export function respostaEhApk(status: number, contentType: string, bytes: number): boolean {
    return status === 200 && !String(contentType).toLowerCase().includes("text/html") && bytes >= MIN_APK_BYTES;
}
