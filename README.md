<div align="center">

# 🌊 Boraí

### Boraí, seu concierge pessoal

**A rede social de viagens que tem um concierge no bolso.** O viajante conta o que quer viver, e o concierge reserva direto com os negócios da cidade: pousadas, restaurantes, bares, aulas de surf, ioga, passeios de barco.

![status](https://img.shields.io/badge/status-base%20pronta%20·%20dados%20de%20exemplo-orange)
![telas](https://img.shields.io/badge/telas-7%20navegáveis-0A6E8C)
![idiomas](https://img.shields.io/badge/idiomas-pt%20·%20en%20·%20es-E9A23B)
![app](https://img.shields.io/badge/app-Expo%20Router%20(Android%20·%20iOS%20·%20web)-3ddc84)
![login](https://img.shields.io/badge/login-conta%20Tagged-FF5722)
![licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-red)

*Um produto [T.I.Sunami](https://tisunami.com) 🌊 · família Tagged · Blimey · Boraí*

</div>

---

## 💡 A ideia em 30 segundos

Quem viaja quer viver a cidade, não ficar horas comparando listas. Quem tem um negócio pequeno (o professor de surf, o bar de seis mesas, a pousada de quatro quartos) quer gente nova chegando, sem virar refém de aplicativo que fica com o dinheiro do cliente.

O Boraí junta os dois:

| O viajante faz… | …e o Boraí cuida |
|---|---|
| Pede "jantar com vista para o mar hoje e surf amanhã cedo, somos dois" | O concierge monta o plano e reserva os dois com um toque |
| Chega no lugar | Mostra o QR Code; o lugar lê e a visita fica **comprovada** |
| Volta para casa | Avalia, e só quem esteve lá pode avaliar |
| Gostou muito | A nota vira **celebração** no mural do lugar |
| Não gostou | A nota vira **conselho**, que vai direto e só para o dono |

> **O BotAí atende os clientes do negócio. O Boraí, o concierge pessoal do viajante, traz clientes novos até ele.**

O viajante **não paga nada** ao Boraí: a conta ele paga direto no lugar, como sempre. O Boraí nunca segura dinheiro de ninguém.

---

## 📱 As 7 telas

Capturas reais do app rodando no navegador, na largura de um celular (375 px). Os lugares e as pessoas são **de exemplo**.

<table>
<tr>
<td align="center" width="33%"><img src="docs/telas/1-entrada.jpg" width="230" alt="Entrada"><br><b>1 · Entrada</b><br><sub>"Entrar com sua conta da Tagged": o mesmo login, sem cadastro novo</sub></td>
<td align="center" width="33%"><img src="docs/telas/2-inicio.jpg" width="230" alt="Início"><br><b>2 · Início</b><br><sub>"Já decidiu o que vai conhecer hoje?", sugestões de um toque e parceiros perto</sub></td>
<td align="center" width="33%"><img src="docs/telas/3-concierge.jpg" width="230" alt="Concierge"><br><b>3 · Concierge</b><br><sub>Faz uma pergunta só e monta o plano: jantar 20h + aula de surf 7h</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/telas/4-lugar.jpg" width="230" alt="Cartão do lugar"><br><b>4 · Cartão do lugar</b><br><sub>Nota só de visitas comprovadas, etiquetas, elogios e conselhos já atendidos</sub></td>
<td align="center"><img src="docs/telas/5-reservas-qr.jpg" width="230" alt="Reservas"><br><b>5 · Reservas</b><br><sub>Próximas e feitas, com o QR Code de chegada e um código curto de reserva</sub></td>
<td align="center"><img src="docs/telas/7-perfil.jpg" width="230" alt="Perfil"><br><b>7 · Perfil do viajante</b><br><sub>Rede social leve: fotos, visitas, cidades, seguir</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/telas/6a-avaliacao-celebracao.jpg" width="230" alt="Avaliação alta"><br><b>6 · Avaliação: nota alta</b><br><sub>Vira celebração, com confete discreto e etiquetas do que brilhou</sub></td>
<td align="center"><img src="docs/telas/6b-avaliacao-conselho.jpg" width="230" alt="Avaliação baixa"><br><b>6 · Avaliação: nota baixa</b><br><sub>Vira conselho, nunca xingamento. Vai só para o dono</sub></td>
<td align="center"><img src="docs/telas/extra-inicio-ingles.jpg" width="230" alt="Início em inglês"><br><b>Em inglês</b><br><sub>Os mesmos textos em português, inglês e espanhol</sub></td>
</tr>
</table>

Além das 7, tem a aba **Explorar**: todos os parceiros da cidade, separados por tipo (comer, beber, aulas, passeios, bem-estar, pousadas).

**Caminho para mostrar a alguém:** Entrada → Início → **Concierge** → toque no pedido de exemplo → "Primeira vez dos dois" → **Reservar os dois** → **Ver minhas reservas** → aba **Feitas** → **Avaliar**.

---

## 🧭 A jornada da reserva

```
 Pedido ──▶ Confirmação pelo ──▶ Lembrete ──▶ QR Code lido ──▶ Visita
 ao concierge   atendente do         no dia       na chegada       comprovada
                negócio (Agenda)                                    │
                                                                    ▼
                                                    Avaliação aberta por 7 dias
                         ↘ Não veio: nada é cobrado do negócio
```

1. **O pedido.** O viajante conversa com o concierge como conversaria com um amigo que mora na cidade.
2. **A confirmação.** O concierge pede a vaga ao **atendente** do negócio (o assistente do [BotAí](https://github.com/Erlingsjunior/Bot.AI)), que confere a **Agenda** da Suíte. Tem vaga e o dono deixou "confirmar sozinho"? Confirma na hora. O dono prefere aprovar? O concierge espera e, se demorar, oferece outra opção com elegância.
3. **O lembrete.** Horas antes (ou na véspera, para passeio e aula): "Continua de pé?". Dá para remarcar ou desistir com um toque, e a vaga volta para o lugar.
4. **A chegada.** O viajante mostra o QR Code; o negócio lê. Se a câmera falhar, vale o código curto que aparece embaixo.
5. **Depois.** O negócio só paga pela visita que aconteceu. Falta sem aviso não custa nada para ele.

### ⭐ Avaliação de quem esteve lá

| Regra | Por quê |
|---|---|
| **Só avalia quem teve o QR Code lido** | Acaba com avaliação de concorrente, de quem "ouviu falar" e de robô |
| **Estrelas sempre contam na média** | O próximo viajante pode confiar na nota |
| **4 ou 5 estrelas → celebração** | Etiquetas do que brilhou e um mural de elogios no lugar |
| **3 estrelas → o bom e o que pode melhorar** | As duas perguntas, sem drama |
| **1 ou 2 estrelas → conselho** | O texto vai só para o dono, que pode responder. Na página aparece a contagem e se o dono respondeu |
| **Palavras ofensivas não passam** | O concierge ajuda a dizer com gentileza |
| **Nada em troca de nota** | Nem desconto, nem brinde, nem pedido para mudar a nota |

---

## 🛠️ Stack

O mesmo conjunto da **Tagged**, para que as peças passem de um app para o outro sem tradução.

| Parte | Escolha |
|---|---|
| App | [Expo](https://expo.dev) 54 + **Expo Router** (cada arquivo em `app/` é uma tela) |
| Linguagem | TypeScript |
| Estado | Zustand |
| Formulários | react-hook-form + Zod (o erro aparece embaixo do campo) |
| Idiomas | o mesmo serviço de tradução da Tagged, sem biblioteca (`services/i18nService.ts`) |
| Letras | Poppins nos títulos e na marca; a letra do sistema no resto |
| QR Code | `react-native-qrcode-svg` |
| Demonstração | `@faker-js/faker` em português, com semente fixa (só no modo demonstração) |
| Login (próximo passo) | Firebase Auth, a mesma conta T.I.Sunami da Tagged e do Blimey |

---

## 🎨 Tema claro "Maré"

A tela é clara e calma; a cor só aparece onde há uma decisão. Mesma estrutura de chaves do tema da Tagged (`constants/Theme.ts`), para trocar cor sem mexer em tela.

| Cor | Código | Onde |
|---|---|---|
| 🟦 Maré | `#0A6E8C` | botão principal, aba ativa, links |
| 🟨 Sol | `#E9A23B` | o "aí" da marca, estrelas, celebração e "visita comprovada" |
| ⬜ Fundo | `#F6F6F3` | fundo das telas |
| ⬛ Texto | `#16191C` | texto principal |

Botões em pílula de 52 px, com o texto sempre inteiro (nunca cortado com reticências). Nenhuma tela fica vazia: sempre há um próximo passo para tocar.

### 🔤 A marca

"**Bor**" em Azul Maré `#0A6E8C` e "**aí**" em degradê ouro (`#F6BF4F → #EDA93A → #DC8F22`), sem contorno. O acento do í é uma barra inclinada com pontas chanfradas, e o braço do r encontra o a num corte diagonal (o azul vira ouro). É a **marca v2**, aprovada pelo Erling. Os arquivos oficiais ficam em `assets/marca/` (vindos da landing):

| Arquivo | Para quê |
|---|---|
| `borai-logo.svg` | marca inteira, em fundo claro |
| `borai-logo-negativo.svg` | marca inteira, em fundo escuro ("Bor" branco) |
| `borai-icone.svg` | ícone final (proposta 01, escolhida pelo Erling): "aí" cortado, o "a" branco antes do corte diagonal e dourado depois, sobre o degradê Maré; cantos arredondados |
| `borai-icone-quadrado.svg` | o mesmo ícone, quadrado e sem cantos (o sistema arredonda): ícone do app e favicon |
| `android-frente.svg` / `android-fundo.svg` | ícone adaptável do Android: "aí" a 70% (dentro do círculo seguro) e o degradê Maré |
| `abertura-ai.svg` | só o "aí" cortado, sem fundo: tela de abertura sobre `#0A6E8C` |
| `borai-ai.svg` | só o "aí" com o acento |

No app, a marca aparece sempre pelo componente `components/Brand/Wordmark.tsx` (desenhada em SVG, nunca em texto solto): na Entrada, no topo do Início e no Perfil. Ícone do app, ícone adaptável do Android (frente + fundo em degradê Maré), tela de abertura ("aí" sobre `#0A6E8C`) e favicon estão em `assets/images/`, gerados a partir desses SVGs.

O ouro é decorativo sobre o fundo claro (contraste baixo). Onde o "aí" precisa ser lido, use a versão negativa sobre o Maré fundo `#08566E` (4,6:1).

---

## 🌍 Idiomas

**Português, inglês e espanhol** desde o primeiro dia, porque o viajante estrangeiro é o mais valioso. O app abre no idioma do celular e a pessoa pode trocar na Entrada ou no Perfil (botões PT · EN · ES). A escolha fica guardada.

Os textos ficam em `i18n/pt-BR.json`, `i18n/en.json` e `i18n/es.json`, com **as mesmas chaves nos três**. Se faltar um texto em inglês ou espanhol, aparece o português no lugar, nunca um buraco.

---

## 🤝 O concierge e o motor do BotAí

```
 Tela de conversa ─▶ conciergeStore ─▶ services/concierge  (a "porta")
                                            │
                          ┌─────────────────┴──────────────────┐
                          ▼                                    ▼
                 Concierge simulado (LIGADO)        Ponte com o motor do BotAí
                 respostas no próprio app,          (pronta, DESLIGADA)
                 sem internet e sem custo
```

- As telas falam **só** com a porta. Nenhuma tela sabe quem está respondendo.
- Hoje responde o **concierge simulado**: entende pedidos de comer, beber, experiências, passeios, bem-estar, cultura e hospedagem nos três idiomas e monta um plano com um ou dois lugares do catálogo (os mais bem avaliados, de preferência na mesma cidade). Sem parceiros no catálogo, ele guarda o pedido e avisa que os primeiros estão chegando.
- A **ponte com o motor do BotAí** já está escrita. Quando o motor tiver a rota combinada, basta ligar no `.env`.

📄 Como ligar e o que o motor precisa ter: **[docs/CONCIERGE-MOTOR.md](docs/CONCIERGE-MOTOR.md)**

---

## 🎭 Modo demonstração

Para mostrar o app cheio de vida antes de existirem parceiros de verdade, o Boraí tem um **modo demonstração** com dados **inventados** do estado de São Paulo (litoral, serra e interior):

- **100 viajantes** com nome, cidade, bio e avatar desenhado em cor (nunca foto de pessoa de verdade);
- **50 lugares** de todas as atividades: comer, beber, experiências (surf, ioga, escalada…), passeios (barco, cachoeira, rafting…), bem-estar, cultura e hospedagem, com preço, horário, cardápio, nota e comentários;
- **reservas** já feitas e por vir, com avaliações de visita comprovada (nota alta vira celebração, nota baixa vira conselho para o dono);
- **6 conversas prontas** com o concierge, de um toque.

Todos os nomes de negócio são fictícios. O gerador usa o faker em português com **semente fixa**: quem abre o app vê sempre os mesmos lugares e as mesmas pessoas. Com o modo ligado, aparece um selo discreto **"Demonstração"** na cor Sol.

**Um interruptor só** liga e desliga tudo:

| Onde | Como |
|---|---|
| `.env` | `EXPO_PUBLIC_MODO_DEMO=1` liga, `EXPO_PUBLIC_MODO_DEMO=0` desliga |
| `config/demo.ts` | `DEMO_PADRAO`: vale quando o `.env` não diz nada (hoje: ligado) |

Depois de trocar, reinicie o `npx expo start`. **Desligado**, nenhum dado inventado aparece: as telas mostram os dados reais e, enquanto ainda não há parceiros, um convite caprichado ("Seja o primeiro a descobrir", "Sua próxima reserva começa aqui"), nunca uma tela vazia.

```
demo/                      tudo que é inventado mora aqui
├── gerar.ts                   o gerador (semente fixa)
├── textos.ts                  cidades, tipos de lugar, cardápios, comentários (pt/en/es)
├── conversas.ts               as conversas prontas do concierge
├── fotos.ts                   162 fotos livres dos lugares (créditos em assets/demo/lugares/CREDITOS.md)
├── fotosMedidas.ts            tamanho original de cada foto
└── fotosFoco.ts               ponto de foco de cada foto, marcado à mão (o cartão enquadra o assunto)
services/catalogo.ts       a única porta: as telas pedem lugares, viajantes e reservas aqui
```

As telas nunca importam `demo/` direto, só `services/catalogo.ts`. Quando os parceiros de verdade chegarem (pelo servidor), só o catálogo muda.

| Demonstração ligada | | | Desligada |
|---|---|---|---|
| <img src="docs/telas/demo-1-inicio.jpg" width="180"> | <img src="docs/telas/demo-2-explorar.jpg" width="180"> | <img src="docs/telas/demo-3-lugar.jpg" width="180"> | <img src="docs/telas/demo-desligado-inicio.jpg" width="180"> |

---

## 🔐 Entrar com a conta da Tagged

O Boraí não tem cadastro próprio: usa a **mesma conta** da Tagged e do Blimey. Hoje o botão de entrar é um **rascunho**: aceita qualquer e-mail e uma senha com 6 letras ou mais, e entra com a viajante de exemplo. Nada sai do aparelho.

📄 O que falta para virar login de verdade, passo a passo: **[docs/LOGIN-TAGGED.md](docs/LOGIN-TAGGED.md)**

---

## ▶️ Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```powershell
git clone https://github.com/Erlingsjunior/Appborai.git
cd Appborai
npm install
```

### No navegador (o jeito mais rápido)

```powershell
npx expo start --web
```

Abre em `http://localhost:8081`. No computador, o app aparece do tamanho de um celular, no meio da tela. Na Entrada, qualquer senha com 6 letras entra.

### No celular Android

1. Instale o **Expo Go** pela Play Store.
2. No computador, com o celular na mesma rede Wi-Fi:
   ```powershell
   npx expo start
   ```
3. Abra o Expo Go e leia o QR Code que aparece no terminal.

> Hoje o app não usa nada que exija instalação própria, então roda no Expo Go. Quando o login com Firebase entrar, vai ser preciso um build de desenvolvimento. Esse passo só acontece com o OK do responsável pelo projeto.

### Conferir os tipos

```powershell
npm run typecheck
```

### Rodar os testes

```powershell
npm test
```

Usa só o Node (sem internet): corte das fotos pelo foco e o aviso de atualização.

### Gerar o APK no PC

Precisa do Java 17 e do Android SDK (os mesmos da Tagged). Tudo fica no PC: nada vai para loja.

```powershell
npx expo prebuild --platform android --clean --no-install
```

```powershell
cd android; .\gradlew.bat assembleRelease
```

O APK sai em `android/app/build/outputs/apk/release/app-release.apk`. Copie para `APKs/borai-<versão>.apk`. A pasta `APKs/` e a pasta `android/` não vão para o Git.

---

## 🚀 Atualização dentro do app

O Boraí avisa sozinho quando tem versão nova, do mesmo jeito que a Tagged. Não usa loja nem EAS Update.

- Ao abrir, o app lê um arquivo pequeno, o `latest.json`, no repositório público `Erlingsjunior/borai-releases` (GitHub Releases).
- Se a versão de lá for mais nova, aparece o aviso **"Tem Boraí novo"** com as novidades, **Atualizar agora** e **Depois**.
- **Depois** fecha o aviso até a próxima vez que o app abrir. O app nunca fica travado.
- Só se o `latest.json` disser `"mandatory": true` o aviso fica sem **Depois** (use apenas para um conserto grave).
- Sem internet, repositório fora do ar ou `latest.json` quebrado: o app segue normal, sem nenhum erro na tela.

Código: `services/appUpdate/core.ts` (a lógica, com testes em `__tests__/appUpdate.test.mjs`), `services/appUpdateService.ts`, `components/UpdateModal.tsx` e a ligação em `app/_layout.tsx`. Para ver o aviso no navegador, em desenvolvimento: `http://localhost:8081/inicio?aviso-update=1` (ou `?aviso-update=obrigatorio`).

### Ligar pela primeira vez (uma vez só)

1. No GitHub, crie o repositório **`borai-releases`**, **público** e vazio (o app precisa ler sem login).
2. Pronto. O script cria o primeiro release na primeira publicação.

### Como mandar um update

1. No `app.json`, suba a versão: `"version"` (ex.: `0.1.3`) e `"android"` → `"versionCode"` (sempre +1, ex.: `4`).
2. Gere o APK (veja **Gerar o APK no PC**) e salve como `APKs/borai-0.1.3.apk`.
3. No Git Bash, na pasta do projeto, publique com as novidades:
   ```bash
   bash scripts/publish-release.sh 0.1.3 4 "Explorar com grade de fotos" "Correções pequenas"
   ```
   Novidades nas 3 línguas: crie um arquivo `novidades.json` com `{ "pt": [...], "en": [...], "es": [...] }` e use `--notas novidades.json`. Para um conserto grave, acrescente `--obrigatoria`.
4. O script confere se o APK é mesmo dessa versão, sobe o APK e o `latest.json`, e só diz **"Publicado!"** depois de conferir que ficou no ar.
5. Em até um minuto depois de abrir, todo celular com o Boraí mostra o aviso.

O token do GitHub sai do Git Credential Manager (o mesmo do `git push`). Nada fica gravado em arquivo.

---

## 📂 Mapa do repositório

```
app/                    telas (Expo Router: cada arquivo é uma tela)
├── (auth)/entrada.tsx      1 · Entrada
├── (tabs)/                 as abas de baixo
│   ├── inicio.tsx          2 · Início
│   ├── explorar.tsx        Explorar
│   ├── concierge.tsx       3 · Conversa com o concierge
│   ├── reservas.tsx        5 · Reservas com QR Code
│   └── perfil.tsx          7 · Perfil
├── lugar/[id].tsx          4 · Cartão do lugar
└── avaliar/[id].tsx        6 · Avaliação
components/             peças reaproveitadas
├── UI/                     botão pílula, etiqueta, estrelas, abas, cartão, foto (FocusImage: corte pelo foco, vindo da Tagged)
├── Brand/Wordmark.tsx      a marca "Boraí" (SVG oficial)
├── BoraiTabBar.tsx         barra de abas (pares + Concierge no meio)
├── PlaceCard.tsx           cartão do lugar na lista
└── NextIdea.tsx            "Que tal o próximo?"
assets/marca/           logo oficial em SVG · assets/images/ ícone, splash, favicon
constants/              tema e idiomas
config/demo.ts          o interruptor do modo demonstração
demo/                   gerador dos dados inventados (só no modo demonstração)
i18n/                   textos em pt-BR, en, es
services/
├── concierge/              a porta, o simulado e a ponte com o motor
├── catalogo.ts             de onde vêm lugares, viajantes e reservas
├── auth/taggedAuth.ts      login (rascunho)
└── i18nService.ts          tradução
stores/                 estado do app (sessão, conversa, reservas, idioma)
types/borai.ts          tipos de lugar, viajante e reserva
docs/                   notas e capturas das telas
```

---

## ✅ O que está pronto · ⏳ o que falta

| | Item |
|---|---|
| ✅ | As 7 telas navegáveis, mais Explorar |
| ✅ | Plano montado pelo concierge vira reserva com QR Code |
| ✅ | Avaliação com celebração, meio-termo e conselho |
| ✅ | Português, inglês e espanhol |
| ✅ | Tema claro, mesma estrutura da Tagged |
| ✅ | Porta do concierge isolada e ponte com o motor escrita |
| ✅ | Modo demonstração: 50 lugares e 100 viajantes inventados, com interruptor |
| ✅ | Explorar com busca, tipo de atividade e região; reserva direto no cartão do lugar |
| ✅ | Nenhum segredo no repositório; modelo em `.env.example` |
| ⏳ | Login de verdade com a conta da Tagged ([passo a passo](docs/LOGIN-TAGGED.md)) |
| ⏳ | Ligar o concierge ao motor do BotAí ([formato combinado](docs/CONCIERGE-MOTOR.md)) |
| ⏳ | Parceiros reais no catálogo (servidor) |
| ✅ | Fotos de verdade nos lugares da demonstração, enquadradas pelo ponto de foco |
| ⏳ | Lembrete do dia (avisos no celular) |
| ⏳ | Envio de fotos para o mural do lugar e para o perfil |
| ⏳ | Mapa na aba Explorar |
| ⏳ | Barra de abas que some ao rolar a tela (como na Tagged) |
| ⏳ | Testes automáticos |
| ⏳ | Build para Android e iOS |

---

## 🔒 Segredos

Nenhuma chave, senha, `google-services.json` ou `.env` fica no repositório. O `.gitignore` bloqueia `.env`, arquivos do Firebase, chaves e certificados. O que precisa ser preenchido em cada máquina está em [`.env.example`](.env.example).

---

## 🌿 Ramos

| Ramo | Para quê |
|---|---|
| `main` | o que está estável |
| `develop` | onde o trabalho do dia a dia acontece; vai para `main` quando estiver pronto |

---

## 🔗 Família T.I.Sunami

| App | Papel |
|---|---|
| **Tagged** | rede social; a conta da Tagged é a mesma nos três apps |
| **Blimey** | o app irmão, mesma conta |
| **Boraí** (este) | rede social de viagens com concierge pessoal |
| [**BotAí**](https://github.com/Erlingsjunior/Bot.AI) | o atendente de cada negócio, que confirma as reservas do concierge |
| [tisunami.com](https://tisunami.com) | o site da T.I.Sunami |

<div align="center">

---

**Boraí** · seu concierge pessoal 🌊
Um produto **T.I.Sunami**

**© T.I.Sunami. Todos os direitos reservados.**
Software proprietário e confidencial. Proibida a cópia, distribuição, modificação ou engenharia reversa sem autorização por escrito. Veja [LICENSE](LICENSE).

</div>
