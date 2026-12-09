// 🔑 assinar-com-rotacao.cjs: assina o APK do viajante com ROTAÇÃO de chave (APK Signature Scheme v3).
// Igual ao Boraí Parceiro (borai-parceiro/scripts/assinar-com-rotacao.cjs), adaptado ao app do viajante.
//
// Por quê: da 0.1.0 até hoje o Boraí saiu com a chave de teste pública do Expo (android/app/debug.keystore,
// SHA-256 fac6…). A chave PRÓPRIA (criada pelo Erling com scripts/criar-chave.ps1) é outra. O Android só instala
// por cima com a mesma chave, ou com uma LINHAGEM que prove que a nova sucede a antiga. Com a linhagem
// (~/BoraiChaves/fac6-para-viajante.lineage, fora do git), a MESMA atualização instala por cima de todas as
// versões já publicadas (Android 9+), sem desinstalar e sem perder o login.
//
// A senha da chave própria vem de ~/BoraiChaves/borai-viajante.properties (ou BORAI_ASSINATURA) e vai ao
// apksigner por variável de ambiente: nunca é impressa nem escrita no projeto.
//
// Passos (depois que o Erling criar a chave):
//   1) uma vez só:  node scripts/assinar-com-rotacao.cjs linhagem
//   2) a cada versão, depois do gradle:
//        node scripts/assinar-com-rotacao.cjs assinar android/app/build/outputs/apk/release/app-release.apk APKs/borai-<versão>.apk
//   O publish-release.sh recusa APK sem a assinatura v3 quando scripts/digital-viajante.txt existe.
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const PROJ = path.join(__dirname, "..");
const PASTA = path.join(os.homedir(), "BoraiChaves");
const PROPS = process.env.BORAI_ASSINATURA || path.join(PASTA, "borai-viajante.properties");
// BORAI_LINHAGEM só para testar com uma chave descartável (sem tocar na pasta de verdade)
const LINHAGEM = process.env.BORAI_LINHAGEM || path.join(PASTA, "fac6-para-viajante.lineage");
const DEBUG_KS = path.join(PROJ, "android/app/debug.keystore");
const FAC6 = "fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c";

function falhar(msg) {
    console.error("❌ " + msg);
    process.exit(1);
}

if (!fs.existsSync(PROPS)) falhar(`Não achei ${PROPS}. Primeiro o Erling cria a chave: powershell -File scripts/criar-chave.ps1`);
if (!fs.existsSync(DEBUG_KS)) falhar(`Não achei ${DEBUG_KS} (a chave antiga, fac6). Rode o expo prebuild antes.`);

const props = Object.fromEntries(
    fs
        .readFileSync(PROPS, "utf8")
        .split(/\r?\n/)
        .filter((l) => l.includes("=") && !l.startsWith("#"))
        .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
for (const k of ["storeFile", "storePassword", "keyAlias"]) if (!props[k]) falhar(`${PROPS} está sem ${k}.`);

const BT = path.join(process.env.LOCALAPPDATA || "", "Android/Sdk/build-tools");
const ver = fs.readdirSync(BT).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
const apksigner = path.join(BT, ver, process.platform === "win32" ? "apksigner.bat" : "apksigner");
const keytool = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, "bin/keytool") : "C:/Program Files/Android/Android Studio/jbr/bin/keytool.exe";
const env = { ...process.env, KSP: props.storePassword, KPP: props.keyPassword || props.storePassword };

// a chave antiga tem de ser mesmo a fac6 das versões publicadas
const lista = execFileSync(keytool, ["-list", "-v", "-keystore", DEBUG_KS, "-alias", "androiddebugkey", "-storepass", "android"], { encoding: "utf8" });
const sha = (lista.match(/SHA256:\s*([0-9A-F:]+)/i) || [])[1]?.replace(/:/g, "").toLowerCase();
if (sha !== FAC6) falhar(`A chave antiga em ${DEBUG_KS} não é a fac6 das versões publicadas (veio ${sha}).`);

const antiga = ["--ks", DEBUG_KS, "--ks-pass", "pass:android", "--ks-key-alias", "androiddebugkey", "--key-pass", "pass:android"];
const nova = ["--ks", props.storeFile, "--ks-pass", "env:KSP", "--ks-key-alias", props.keyAlias, "--key-pass", "env:KPP"];
const rodar = (args) => execFileSync(apksigner, args, { env, stdio: "inherit", shell: process.platform === "win32" });

const [modo, a, b] = process.argv.slice(2);
if (modo === "linhagem") {
    if (fs.existsSync(LINHAGEM)) falhar(`A linhagem já existe em ${LINHAGEM}. Não refaço.`);
    rodar(["rotate", "--out", LINHAGEM, "--old-signer", ...antiga, "--new-signer", ...nova]);
    console.log(`ok: linhagem fac6 → chave própria em ${LINHAGEM} (guarde junto com a chave, no pendrive/nuvem)`);
} else if (modo === "assinar") {
    if (!a || !b) falhar("uso: node scripts/assinar-com-rotacao.cjs assinar <entrada.apk> <saida.apk>");
    if (!fs.existsSync(LINHAGEM)) falhar(`Falta a linhagem. Rode uma vez: node scripts/assinar-com-rotacao.cjs linhagem`);
    rodar(["sign", ...antiga, "--next-signer", ...nova, "--lineage", LINHAGEM, "--rotation-min-sdk-version", "28", "--out", b, a]);
    console.log(`ok: ${b} assinado com a chave própria e a linhagem (instala por cima das versões com a fac6)`);
} else {
    falhar("uso: node scripts/assinar-com-rotacao.cjs linhagem | assinar <entrada.apk> <saida.apk>");
}
