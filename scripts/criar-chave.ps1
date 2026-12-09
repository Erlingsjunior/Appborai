# 🔏 Cria a chave PRÓPRIA de assinatura do Boraí (app do viajante). Quem roda é o Erling, uma vez só.
#
# - A senha é você que escolhe e digita aqui (ela não aparece na tela e não vai para o Git).
# - A chave fica em  %USERPROFILE%\BoraiChaves\  e uma cópia em  %USERPROFILE%\Documents\BoraiChaves-copia\
# - Depois, copie a pasta BoraiChaves também para um pendrive ou para a nuvem: SEM ESTA CHAVE O APP NÃO RECEBE MAIS ATUALIZAÇÃO.
# - No fim, a digital SHA-256 (pública) vai para scripts\digital-viajante.txt, para conferir cada APK antes de publicar.

$ErrorActionPreference = "Stop"
$keytool = "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"
$pasta = Join-Path $env:USERPROFILE "BoraiChaves"
$copia = Join-Path $env:USERPROFILE "Documents\BoraiChaves-copia"
$chave = Join-Path $pasta "borai-viajante.jks"
$props = Join-Path $pasta "borai-viajante.properties"
$alias = "borai-viajante"

if (-not (Test-Path $keytool)) { throw "Não achei o keytool do Android Studio em $keytool" }
if (Test-Path $chave) { throw "Já existe uma chave em $chave. Não vou criar outra por cima (isso faria o app perder as atualizações)." }

$s1 = Read-Host "Escolha a senha da chave (no mínimo 12 letras e números)" -AsSecureString
$s2 = Read-Host "Digite a mesma senha de novo" -AsSecureString
$p1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s1))
$p2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s2))
if ($p1 -ne $p2) { throw "As duas senhas não são iguais. Rode de novo." }
if ($p1.Length -lt 12) { throw "A senha precisa ter pelo menos 12 caracteres." }

New-Item -ItemType Directory -Force $pasta | Out-Null
$env:BORAI_SENHA = $p1
try {
    & $keytool -genkeypair -keystore $chave -storetype PKCS12 -alias $alias -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Borai, O=Borai, C=BR" -storepass:env BORAI_SENHA -keypass:env BORAI_SENHA
    if ($LASTEXITCODE -ne 0) { throw "O keytool não conseguiu criar a chave." }
    $lista = & $keytool -list -v -keystore $chave -alias $alias -storepass:env BORAI_SENHA
} finally {
    Remove-Item Env:BORAI_SENHA -ErrorAction SilentlyContinue
}

# arquivo que o Gradle lê (fica fora do projeto, nunca vai para o Git)
$caminho = $chave -replace '\\', '/'
@"
storeFile=$caminho
storePassword=$p1
keyAlias=$alias
keyPassword=$p1
"@ | Out-File -Encoding ascii $props
$p1 = $null; $p2 = $null

# cópia de segurança
New-Item -ItemType Directory -Force $copia | Out-Null
Copy-Item $chave, $props $copia

# digital pública (para o assetlinks.json do site e para conferir os APKs)
$linha = ($lista | Select-String "SHA256:").ToString().Trim()
$digital = ($linha -replace '^SHA256:\s*', '')
$digital | Out-File -Encoding ascii (Join-Path $PSScriptRoot "digital-viajante.txt")

Write-Host ""
Write-Host "Pronto! Chave criada em: $pasta"
Write-Host "Cópia de segurança em:   $copia"
Write-Host "Copie a pasta BoraiChaves também para um pendrive ou para a nuvem."
Write-Host "Digital SHA-256 (pública): $digital"
