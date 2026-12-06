# Boraí — seu concierge pessoal

Aplicativo de celular do Boraí: rede social de viagens com um concierge que reserva com os
negócios da cidade (pousadas, restaurantes, aulas, passeios). É da família da Tagged e do
Blimey e usa a **mesma conta** deles.

> **Situação (06/12/2026):** base pronta para olhar e mexer. As 7 telas funcionam com dados
> de exemplo. Ainda **não** tem servidor: login e concierge são simulados.

## Como abrir no computador

Precisa do Node instalado (o mesmo que já roda a Tagged).

```powershell
cd C:\Users\Ling\Projetos\borai
npm install
npx expo start --web
```

Abre no navegador. Para ver do tamanho de um celular, aperte F12 e escolha um celular
(ou deixe a janela estreita). Na tela de entrada, qualquer senha com 6 letras entra.

## As 7 telas

| # | Tela | Onde está | Captura |
|---|------|-----------|---------|
| 1 | Entrada ("Entrar com sua conta da Tagged") | `app/(auth)/entrada.tsx` | `docs/telas/1-entrada.jpg` |
| 2 | Início ("Já decidiu o que vai conhecer hoje?") | `app/(tabs)/inicio.tsx` | `docs/telas/2-inicio.jpg` |
| 3 | Conversa com o concierge (monta o plano) | `app/(tabs)/concierge.tsx` | `docs/telas/3-concierge.jpg` |
| 4 | Cartão do lugar | `app/lugar/[id].tsx` | `docs/telas/4-lugar.jpg` |
| 5 | Reservas com QR Code de chegada | `app/(tabs)/reservas.tsx` | `docs/telas/5-reservas-qr.jpg` |
| 6 | Avaliação (nota alta vira celebração, nota baixa vira conselho) | `app/avaliar/[id].tsx` | `docs/telas/6a-…`, `6b-…` |
| 7 | Perfil do viajante | `app/(tabs)/perfil.tsx` | `docs/telas/7-perfil.jpg` |

Tem também a aba **Explorar** (todos os parceiros por tipo), que estava no estudo visual.

**Caminho para mostrar a alguém:** Entrada → Início → toque em "Concierge" → toque no
pedido de exemplo → "Primeira vez dos dois" → "Reservar os dois" → "Ver minhas reservas" →
aba "Feitas" → "Avaliar".

## Idiomas

Português, inglês e espanhol desde o primeiro dia. Troca na Entrada ou no Perfil
(botões PT · EN · ES). Os textos ficam em `i18n/pt-BR.json`, `i18n/en.json` e `i18n/es.json`,
com as mesmas chaves nos três. Mesmo jeito da Tagged (`hooks/useI18n.ts`).

## O que veio da Tagged (só copiado, nada lá foi mudado)

- **Tema:** mesma estrutura de chaves (`constants/Theme.ts`), com as cores do estudo visual
  (Maré `#0A6E8C`, Sol `#E9A23B`, fundo `#F6F6F3`).
- **Letras:** Poppins nos títulos e na marca, letra do sistema no resto.
- **Barra de abas:** em pares, como a `AnimatedTabBar`, com o Concierge no meio e a foto
  da pessoa no Perfil (`components/BoraiTabBar.tsx`).
- **Abas com profundidade** (Próximas/Feitas, Fotos/Visitas), cartão com borda fina, botão
  pílula de 52 px, formulário com react-hook-form + Zod, estado no Zustand.

## O concierge

As telas falam só com uma "porta" (`services/concierge`). Hoje quem responde é o
**concierge simulado** (respostas locais, sem internet e sem custo). A ponte com o **motor
do BotAí** (no seu PC) já está escrita e desligada. Como ligar e o que o motor precisa ter:
`docs/CONCIERGE-MOTOR.md`.

## O login

"Entrar com sua conta da Tagged" ainda é um rascunho. O que falta, passo a passo:
`docs/LOGIN-TAGGED.md`.

## O que você (Erling) precisa decidir ou criar

1. **Projeto Firebase:** usar o mesmo da Tagged (recomendado, é o que faz a conta ser a mesma)
   ou criar um novo.
2. Depois disso: registrar o app Boraí no Firebase, baixar os arquivos de configuração e
   preencher o `.env` (modelo em `.env.example`).
3. **Repositório no GitHub:** criar e me avisar; nada foi enviado ainda.
4. **Build para celular (APK/EAS):** só quando você der o OK.

## Segredos

Nenhuma chave, senha ou `google-services.json` está no projeto. O `.gitignore` bloqueia
`.env`, arquivos do Firebase, chaves e certificados. O modelo do que preencher está em
`.env.example`.

## Pastas

```
app/            telas (cada arquivo é uma tela)
components/     peças reaproveitadas (botão, cartão, barra de abas, marca)
constants/      tema e idiomas
data/           dados de exemplo (lugares, reservas, viajante)
i18n/           textos em pt, en, es
services/       concierge (simulado e ponte com o motor) e login (rascunho)
stores/         estado do app (Zustand)
docs/           notas e capturas das telas
```
