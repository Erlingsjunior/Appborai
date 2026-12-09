#!/usr/bin/env bash
# 🚀 publish-release.sh: manda uma versão nova do Boraí para todos os celulares.
# Mesmo ritual da Tagged (scripts/publish-release.sh), adaptado ao Boraí.
#
# Uso (Git Bash, na pasta do projeto, DEPOIS de gerar o APK):
#   bash scripts/publish-release.sh 0.1.3 4 "Novidade 1" "Novidade 2"
#   bash scripts/publish-release.sh 0.1.3 4 --notas novidades.json
#   bash scripts/publish-release.sh 0.1.3 4 --obrigatoria "Corrige o login"
#
#   0.1.3 = versão (igual ao "version" do app.json)
#   4     = versionCode (igual ao "android.versionCode" do app.json)
#   --notas arquivo.json  = novidades nas 3 línguas: { "pt": [...], "en": [...], "es": [...] }
#   --obrigatoria         = o aviso fica sem "Depois" (use só para conserto grave)
#
# O que faz:
#   1. Confere se o APK existe e se a versão dentro dele é a que você digitou
#   2. Gera o latest.json { version, versionCode, apkUrl, mandatory, notes }
#   3. Cria (ou reaproveita) o release v{versão} em Erlingsjunior/borai-releases
#   4. Sobe o APK e o latest.json, com 3 tentativas; se não subir, para com erro
#   5. Confere o que ficou publicado antes de dizer "publicado"
#
# Token: sai do Git Credential Manager (o mesmo do git push). Nada fica gravado em arquivo.
# Nada aqui roda sozinho: só quando você chama.
set -euo pipefail

VERSION="${1:?uso: publish-release.sh <versão> <versionCode> [--obrigatoria] [--notas arquivo.json | notas...]}"
VERSION_CODE="${2:?falta o versionCode}"
shift 2

MANDATORY=false
NOTES_FILE=""
NOTES=()
while [ $# -gt 0 ]; do
    case "$1" in
        --obrigatoria) MANDATORY=true ;;
        --notas) NOTES_FILE="${2:?falta o arquivo depois de --notas}"; shift ;;
        *) NOTES+=("$1") ;;
    esac
    shift
done

REPO="Erlingsjunior/borai-releases"
APK="APKs/borai-$VERSION.apk"
ASSET="borai-latest.apk"
TMP="$(mktemp -d)"
[ -f "$APK" ] || { echo "❌ $APK não existe. Gere o APK antes (README: Como mandar um update)."; exit 1; }

# ─────────────────────────────────────────────────────────────
# 1) o APK é mesmo desta versão? (evita avisar todo mundo de um APK velho)
# ─────────────────────────────────────────────────────────────
AAPT=$(ls -d "${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"/build-tools/*/aapt* 2>/dev/null | sort -V | tail -1 || true)
if [ -n "$AAPT" ]; then
    BADGE=$("$AAPT" dump badging "$APK" 2>/dev/null | head -1)
    echo "$BADGE" | grep -q "versionCode='$VERSION_CODE'" || { echo "❌ O APK não tem versionCode $VERSION_CODE: $BADGE"; exit 1; }
    echo "$BADGE" | grep -q "versionName='$VERSION'" || { echo "❌ O APK não tem a versão $VERSION: $BADGE"; exit 1; }
    echo "✓ APK confere: versão $VERSION, versionCode $VERSION_CODE"
else
    echo "⚠️  aapt não encontrado: não deu para conferir a versão dentro do APK"
fi

# ─────────────────────────────────────────────────────────────
# 1b) assinado com a chave PRÓPRIA do Boraí? (scripts/digital-viajante.txt, criada por scripts/criar-chave.ps1)
#     Um APK com outra chave não instala por cima: nunca publicar assim.
# ─────────────────────────────────────────────────────────────
DIGITAL_ARQ="$(dirname "$0")/digital-viajante.txt"
# a chave de teste do Expo, com que saíram todas as versões até a troca (0.1.0 em diante)
FAC6="fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c"
SIGNER=$(ls -d "${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"/build-tools/*/apksigner* 2>/dev/null | sort -V | tail -1 || true)
[ -n "$SIGNER" ] || { echo "❌ apksigner não encontrado: não dá para conferir a assinatura"; exit 1; }
CERTS=$("$SIGNER" verify -v --print-certs "$APK" 2>/dev/null || true)
echo "$CERTS" | grep -q "Verified using v2 scheme (APK Signature Scheme v2): true" || { echo "❌ assinatura v2 inválida"; exit 1; }
# a primeira assinatura (v1/v2) tem de ser sempre a fac6: é ela que os celulares com versões antigas conhecem
# (o apksigner só mostra a assinatura que vale no Android novo; a v2 aparece pedindo como se fosse um Android 8)
V2=$("$SIGNER" verify --print-certs --min-sdk-version 24 --max-sdk-version 27 "$APK" 2>/dev/null | grep -m1 -i "certificate SHA-256 digest" | sed -E "s/.*digest: //" | tr -d "[:space:]")
[ "$V2" = "$FAC6" ] || { echo "❌ O APK não carrega a chave fac6 das versões publicadas (veio $V2). Quem tem o app não instala por cima. Não publico."; exit 1; }
if [ -f "$DIGITAL_ARQ" ]; then
    # chave própria: tem de vir na assinatura v3, com a linhagem fac6 → própria (scripts/assinar-com-rotacao.cjs)
    ESPERADA=$(tr -d ":[:space:]" < "$DIGITAL_ARQ" | tr "A-F" "a-f")
    V3=$(echo "$CERTS" | grep -m1 -iE "^V3(\.[0-9])? Signer.*SHA-256 digest" | sed -E "s/.*digest: //" | tr -d "[:space:]")
    [ -n "$V3" ] || { echo "❌ O APK não tem a assinatura v3 com rotação. Assine antes:"; echo "   node scripts/assinar-com-rotacao.cjs assinar android/app/build/outputs/apk/release/app-release.apk $APK"; exit 1; }
    [ "$V3" = "$ESPERADA" ] || { echo "❌ A assinatura v3 NÃO é a chave própria do Boraí (veio $V3). Não publico."; exit 1; }
    echo "✓ assinatura confere: fac6 (versões antigas) + chave própria do Boraí com linhagem"
else
    echo "✓ assinatura confere: fac6, a mesma das versões publicadas"
fi

TOKEN=$(printf "protocol=https\nhost=github.com\n" | git credential fill | grep "^password=" | cut -d= -f2)
[ -n "$TOKEN" ] || { echo "❌ token do GitHub não encontrado no Git Credential Manager (faça um git push uma vez)"; exit 1; }

API="https://api.github.com/repos/$REPO"
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json")

json_field() {
    node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const v=JSON.parse(s)[process.argv[1]];process.stdout.write(v==null?'':String(v))}catch{process.stdout.write('')}})" "$1"
}

curl -s -o /dev/null -w "%{http_code}" "${AUTH[@]}" "$API" | grep -q "^200$" \
    || { echo "❌ O repositório $REPO não existe ou o token não tem acesso. Crie-o público no GitHub antes."; exit 1; }

# ─────────────────────────────────────────────────────────────
# 2) manifesto
# ─────────────────────────────────────────────────────────────
APK_URL="https://github.com/$REPO/releases/download/v$VERSION/$ASSET"
printf '%s\n' "${NOTES[@]+"${NOTES[@]}"}" > "$TMP/notas.txt"
node -e '
const fs = require("fs");
const [out, version, code, url, mandatory, notesFile, txt] = process.argv.slice(1);
let notes = fs.readFileSync(txt, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
if (notesFile) {
    const j = JSON.parse(fs.readFileSync(notesFile, "utf8"));
    if (!Array.isArray(j.pt)) throw new Error("o arquivo de notas precisa ter pelo menos \"pt\": [...]");
    notes = j;
}
const m = { version, versionCode: Number(code), apkUrl: url, mandatory: mandatory === "true", notes };
fs.writeFileSync(out, JSON.stringify(m, null, 2) + "\n");
' "$TMP/latest.json" "$VERSION" "$VERSION_CODE" "$APK_URL" "$MANDATORY" "$NOTES_FILE" "$TMP/notas.txt"
echo "📄 latest.json:"
cat "$TMP/latest.json"

# ─────────────────────────────────────────────────────────────
# 3) release: reaproveita se a tag já existe (dá para republicar)
# ─────────────────────────────────────────────────────────────
RELEASE_ID=$(curl -s "${AUTH[@]}" "$API/releases/tags/v$VERSION" | json_field id || true)
if [ -n "$RELEASE_ID" ]; then
    echo "♻️  release v$VERSION já existe (id $RELEASE_ID): reaproveitando"
else
    # corpo por arquivo: acento inline quebra o UTF-8 no Git Bash do Windows
    printf '{"tag_name":"v%s","name":"Borai v%s","body":"Atualizacao do Borai - instale por cima, reservas e favoritos ficam."}\n' "$VERSION" "$VERSION" > "$TMP/release.json"
    RELEASE=$(curl -s "${AUTH[@]}" -X POST "$API/releases" --data-binary @"$TMP/release.json")
    RELEASE_ID=$(echo "$RELEASE" | json_field id || true)
    [ -n "$RELEASE_ID" ] || { echo "❌ falha ao criar o release:"; echo "$RELEASE" | head -8; exit 1; }
    echo "✅ release v$VERSION criado (id $RELEASE_ID)"
fi
UPLOAD_URL="https://uploads.github.com/repos/$REPO/releases/$RELEASE_ID/assets"

# ─────────────────────────────────────────────────────────────
# 4) arquivos: 3 tentativas e erro se não subir. Sem manifesto, ninguém é avisado.
# ─────────────────────────────────────────────────────────────
upload_asset() {
    local NAME="$1" FILE="$2" CTYPE="$3" CODE="" OLD_ID="" i
    OLD_ID=$(curl -s "${AUTH[@]}" "$API/releases/$RELEASE_ID/assets" \
      | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const a=JSON.parse(s).find(x=>x.name===process.argv[1]);process.stdout.write(a?String(a.id):'')}catch{process.stdout.write('')}})" "$NAME" || true)
    if [ -n "$OLD_ID" ]; then
        curl -s "${AUTH[@]}" -X DELETE "$API/releases/assets/$OLD_ID" -o /dev/null
        echo "   ↺ $NAME antigo removido"
    fi
    for i in 1 2 3; do
        CODE=$(curl -s -X POST "$UPLOAD_URL?name=$NAME" \
          -H "Authorization: Bearer $TOKEN" -H "Content-Type: $CTYPE" \
          --data-binary @"$FILE" -o "$TMP/upload.json" -w "%{http_code}" || echo "000")
        if [ "$CODE" = "201" ]; then echo "   ✅ $NAME subiu"; return 0; fi
        echo "   ⚠️  $NAME: HTTP $CODE (tentativa $i de 3)"
        sleep 3
    done
    echo "❌ $NAME não subiu depois de 3 tentativas. Parei: melhor um erro visível do que um APK que ninguém é avisado que existe."
    exit 1
}

echo "⬆️  subindo o APK (~100 MB, pode demorar)..."
upload_asset "$ASSET" "$APK" "application/vnd.android.package-archive"
upload_asset "latest.json" "$TMP/latest.json" "application/json"

# ─────────────────────────────────────────────────────────────
# 5) conferência: só diz "publicado" se o app for enxergar
# ─────────────────────────────────────────────────────────────
echo "🔎 conferindo o que ficou publicado..."
LIVE=$(curl -sL "https://github.com/$REPO/releases/download/v$VERSION/latest.json" || true)
LIVE_CODE=$(echo "$LIVE" | json_field versionCode || true)
[ "$LIVE_CODE" = "$VERSION_CODE" ] || { echo "❌ o latest.json publicado não confere (veio '${LIVE_CODE:-vazio}')"; exit 1; }
curl -s "${AUTH[@]}" "$API/releases/$RELEASE_ID/assets" | grep -q "\"$ASSET\"" || { echo "❌ o APK não está no release"; exit 1; }

echo ""
echo "🎉 Publicado! Todo Boraí aberto a partir de agora mostra o aviso da versão $VERSION."
echo "   https://github.com/$REPO/releases/tag/v$VERSION"
