# Plano: PayPal no Anuncie

**Status: pedido do dono em 2026-12-28, plano escrito, nada construído.** O Mercado Pago continua como está; o PayPal entra ao lado.

## O que muda para o anunciante

- Com o pedido aprovado, a página do link pessoal mostra dois botões: **Pix ou cartão (Mercado Pago)** e **PayPal**.
- Vale para as três cobranças: matéria aprovada, prorrogação e destaques comprados depois.
- No PayPal, a pessoa escolhe a moeda: **real** (conta PayPal do Brasil) ou **dólar** (conta de outro país).

## Por que duas moedas

O PayPal só aceita real entre contas do Brasil ([moedas](https://developer.paypal.com/api/rest/reference/currency-codes/)). Quem paga de fora
precisa de cobrança em dólar. O valor em dólar sai de uma cotação guardada no painel, com arredondamento para cima, e fica gravado na cobrança.

## Como funciona por dentro

- `app/patrocinado/paypal.server.ts`, sem SDK, API Orders v2: token, criar, consultar, capturar e conferir a assinatura do aviso.
- **A cobrança nasce no clique**, não na aprovação: a ordem do PayPal vence em horas, e a do Mercado Pago dura 7 dias.
- Volta do PayPal: o servidor **captura** (só aí o dinheiro sai) e confere valor, moeda e referência (`anp-<id>`, a mesma do Mercado Pago).
- Aviso em `/api/patrocinado/paypal`: assinatura conferida na API do PayPal; o conteúdo do aviso nunca vale sozinho, sempre se consulta a ordem.
- `publicar.server.ts`: separar a regra "pagamento aprovado, faça X" da leitura da ordem do Mercado Pago, para os dois meios usarem a mesma.
- Pagar nos dois meios: o primeiro publica; o segundo não publica de novo e manda ao dono o e-mail de estorno que já existe.
- Pagamento em análise no PayPal: a matéria espera. Estorno ou contestação tira do ar, como hoje.
- Banco: colunas de meio (`mp`/`paypal`), moeda, valor na moeda e id da ordem do PayPal; sem mexer nas `mp_*`.
- Sem as variáveis do PayPal, o botão não aparece.

## Telas e textos

Página do pedido, prorrogação e destaques; `/admin/patrocinado` (meio, moeda e valor recebido) e Receita; Anuncie, mídia kit, e-mail de
aprovação, Termos e Privacidade (hoje citam só o Mercado Pago).

## Depende do dono

1. Conta PayPal **Empresa** e um aplicativo em developer.paypal.com: `PAYPAL_CLIENT_ID` e `PAYPAL_CLIENT_SECRET` no Coolify.
2. Cadastrar o aviso (webhook) `https://animeprofile.com.br/api/patrocinado/paypal` e guardar `PAYPAL_WEBHOOK_ID`.
3. Na conta, aceitar pagamentos em dólar (senão ficam pendentes até aprovação manual).
4. Decidir se o preço em dólar cobre a tarifa do PayPal ou se é só a conversão.

## Fatias

1. Banco, `paypal.server.ts`, regra comum de pagamento e testes com a API simulada.
2. Botões na página do pedido, prorrogação e destaques; volta e captura.
3. Aviso, varredura, estorno; painel e Receita.
4. Textos, teste no ambiente de testes do PayPal (sandbox) e um pagamento real de valor baixo.
