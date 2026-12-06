# O concierge e o motor do BotAí

## Como está hoje

```
Tela de conversa ──▶ stores/conciergeStore ──▶ services/concierge (a "porta")
                                                    │
                                    ┌───────────────┴────────────────┐
                                    ▼                                ▼
                           mockConcierge (LIGADO)         botaiConcierge (pronto, desligado)
                           respostas locais,              manda para o motor do BotAí,
                           sem internet, sem custo        no PC do Erling
```

- As telas falam **só** com a porta (`services/concierge/index.ts`). Nenhuma tela sabe quem
  está respondendo.
- O contrato (o que vai e o que volta) está em `services/concierge/types.ts`.
- Para trocar: no `.env`, `EXPO_PUBLIC_CONCIERGE_MODO=botai` e o endereço do motor em
  `EXPO_PUBLIC_BOTAI_MOTOR_URL`.

## O que o motor precisa ter (lado de lá)

Uma rota nova no motor do BotAí:

```
POST {MOTOR}/concierge/mensagem
Authorization: Bearer <token da sessão da conta Tagged>

corpo (ConciergeRequest):
{
  "conversationId": "…",
  "travellerId": "uid da conta Tagged",
  "language": "pt-BR" | "en" | "es",
  "city": "Itacaré, Bahia",
  "text": "Quero jantar bem hoje e fazer surf amanhã cedo. Somos dois.",
  "history": [ …mensagens anteriores… ]
}

resposta (ConciergeReply):
{
  "messages": [
    { "id": "…", "role": "concierge", "text": "…", "at": 1765040000000,
      "quickReplies": ["Primeira vez dos dois"],
      "plan": { "title": "…", "people": 2,
                "items": [{ "placeId": "…", "label": "…", "time": "20:00", "dayLabel": "hoje" }] } }
  ]
}
```

O motor:
1. confere o token (quem é o viajante);
2. procura parceiros na cidade (todo assinante do BotAí aparece no Boraí, se não desligou);
3. conversa com o **atendente** de cada negócio, que confere a **Agenda** da Suíte;
4. responde no idioma pedido.

Nenhuma chave fica dentro do app. O motor continua no PC do Erling.

## Próximos passos

- Combinar com quem cuida do motor o formato acima (ou ajustar `types.ts` dos dois lados).
- Trocar `PLACES` (dados de exemplo) pelos parceiros reais que o motor devolver.
- "Reservar os dois" passa a pedir a reserva ao motor, e só vira **Confirmada** quando o
  atendente do lugar confirmar (hoje confirma na hora, porque é simulado).
