# "Entrar com sua conta da Tagged" — o que falta

Hoje o botão de entrar é um **rascunho**: aceita qualquer e-mail e senha com formato certo e
entra com a viajante de exemplo (Ana). Nada sai do aparelho. O código está em
`services/auth/taggedAuth.ts`, e as telas já chamam só essas funções, então trocar o
rascunho pelo login de verdade não mexe em tela.

## Decisão do Erling (antes de tudo)

**Qual projeto Firebase o Boraí vai usar?**

- **O mesmo da Tagged** (recomendado). É isso que faz a conta ser a mesma nos três
  (Tagged, Blimey, Boraí): quem já tem conta entra direto, sem cadastro novo.
- **Um projeto novo.** O Boraí fica separado, mas aí a conta **não** é a mesma, e o
  "Entrar com sua conta da Tagged" deixa de ser verdade.

## Passos depois da decisão

1. No Console do Firebase, no projeto escolhido, **adicionar o app Boraí**:
   - Android com o pacote `app.borai`
   - iOS com o identificador `app.borai`
   - Web (para testar no navegador)
2. Baixar `google-services.json` (Android) e `GoogleService-Info.plist` (iOS) e colocar na
   raiz do projeto. **Eles não vão para o git** (o `.gitignore` já bloqueia).
3. Copiar `.env.example` para `.env` e preencher os campos `EXPO_PUBLIC_FIREBASE_*`
   (aparecem no Console, em Configurações do projeto → Seus apps → Web).
4. Instalar o Firebase como na Tagged:
   `npx expo install @react-native-firebase/app @react-native-firebase/auth`
   (para o navegador, o pacote `firebase` comum).
5. Trazer da Tagged, trocando só marca e rotas:
   - `stores/authStore.ts` (sessão, "Salvar meu e-mail" guardando só o e-mail)
   - `services/firebaseAuthService.ts` (entrar, sair, esqueci a senha)
   - `utils/pendingRoute.ts` (volta para a tela certa depois do login)
6. Trocar o corpo de `signInWithTagged`, `signOut`, `sendPasswordReset` e
   `getSessionToken` em `services/auth/taggedAuth.ts`.
7. Ligar "Criar conta" e "Esqueci a senha", que hoje só mostram um aviso.
8. Proteger as abas: quem não entrou volta para a Entrada (hoje só a primeira tela confere).
9. Regras do Firestore: o Boraí só lê e escreve nas coleções dele (`borai_*`), sem tocar
   nas da Tagged.

## O que precisa de build nativo

O `@react-native-firebase` não roda no Expo Go. Para testar no celular vai ser preciso um
build de desenvolvimento (EAS ou local). **Isso só com o OK do Erling.** Enquanto isso, o
teste é no navegador.
