/**
 * 🔏 Assinatura do APK do viajante com a chave PRÓPRIA do Boraí (no lugar da chave de teste pública do Expo).
 *
 * A chave e a senha NUNCA ficam no Git. Ficam fora do projeto, num arquivo .properties:
 *   %USERPROFILE%\BoraiChaves\borai-viajante.properties   (ou o caminho em BORAI_ASSINATURA)
 * com: storeFile, storePassword, keyAlias, keyPassword. Quem cria é o Erling (scripts/criar-chave.ps1).
 *
 * Sem o arquivo, o APK de release sai com a chave de teste (como antes) e o publish-release.sh recusa publicar
 * quando a digital não bate com scripts/digital-viajante.txt.
 * Roda a cada `expo prebuild --clean` (a pasta android/ é refeita do zero).
 */
const { withAppBuildGradle } = require("@expo/config-plugins");

const LER = `
// 🔏 chave própria do Boraí (fora do Git): ~/BoraiChaves/borai-viajante.properties ou BORAI_ASSINATURA
def assinaturaArq = new File(System.getenv('BORAI_ASSINATURA') ?: (System.getProperty('user.home') + '/BoraiChaves/borai-viajante.properties'))
def assinatura = new Properties()
if (assinaturaArq.exists()) { assinaturaArq.withInputStream { assinatura.load(it) } }
`;

const CONFIG = `
        release {
            if (assinaturaArq.exists()) {
                storeFile file(assinatura['storeFile'])
                storePassword assinatura['storePassword']
                keyAlias assinatura['keyAlias']
                keyPassword assinatura['keyPassword']
            }
        }`;

function aplicar(gradle) {
    if (gradle.includes("assinaturaArq")) return gradle;
    let g = gradle.replace(/\nandroid \{/, `${LER}\nandroid {`);
    // a configuração "release" ao lado da "debug"
    g = g.replace(/(signingConfigs \{\s*\n\s*debug \{[\s\S]*?\n\s{8}\})/, `$1${CONFIG}`);
    // o tipo release usa a chave própria quando ela existe
    g = g.replace(/(buildTypes \{[\s\S]*?release \{[\s\S]*?)signingConfig signingConfigs\.debug/, "$1signingConfig assinaturaArq.exists() ? signingConfigs.release : signingConfigs.debug");
    if (!g.includes("signingConfigs.release") || !g.includes("assinatura['storeFile']")) throw new Error("assinatura-release: não achei onde pôr a assinatura no build.gradle");
    return g;
}

module.exports = function assinaturaRelease(config) {
    return withAppBuildGradle(config, (c) => {
        c.modResults.contents = aplicar(c.modResults.contents);
        return c;
    });
};
module.exports.aplicar = aplicar;
