# Plano: PayPal no Anuncie

**Status: construído em 2026-12-28 e desligado até as chaves entrarem no Coolify** (sem elas o botão não aparece). Falta o teste no ambiente
de testes do PayPal e um pagamento real de valor baixo. O Mercado Pago continua como estava.

**Decisão do dono (2026-12-28):** o preço em dólar soma a tarifa do PayPal. Em real, o preço é o mesmo do Mercado Pago.

## Como ficou

- Tabela `sponsored_paypal` (migration 083): uma linha por cobrança aberta, com moeda, valor, cotação, tarifa e líquido. O id pago entra como
  `pp:<id>` nas colunas `mp_payment_id` e `mp_order_id`, que são a trava contra pagar duas vezes.
- Preço em dólar: `emDolar` em `app/patrocinado/paypal.ts`, de 10 em 10 centavos para cima. Cotação, tarifa (6,4% + US$ 0,30) e conversão (4,5%)
  ficam em `/admin/patrocinado`, cartão PayPal; conferir com a tabela da conta. Sem cotação, só aparece o PayPal em real.
- O servidor só captura depois de conferir o pedido: cancelado, com outro preço ou já pago não é cobrado.
- **Diferente do plano:** contestação aberta manda e-mail ao dono e a matéria continua no ar; só sai se o PayPal devolver o dinheiro.
- A tela Receita não mudou: ela não mostra os pagamentos do Anuncie, que ficam em `/admin/patrocinado`.
- Testes: `tests/paypal-db.test.ts`, com a API do PayPal simulada.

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
2. Cadastrar o aviso (webhook) `https://animeprofile.com.br/api/patrocinado/paypal` e guardar `PAYPAL_WEBHOOK_ID`. Eventos: Checkout order
   approved; Payment capture completed, pending, declined, denied, refunded e reversed; Customer dispute created.
3. Na conta, aceitar pagamentos em dólar (senão ficam pendentes até aprovação manual).
4. Informar a cotação do dólar em `/admin/patrocinado` e atualizar de vez em quando (o painel avisa depois de 30 dias).
5. Para testar antes: chaves de sandbox e `PAYPAL_AMBIENTE=sandbox`; tirar a variável quando for para valer.

## Fatias

1. Banco, `paypal.server.ts`, regra comum de pagamento e testes com a API simulada.
2. Botões na página do pedido, prorrogação e destaques; volta e captura.
3. Aviso, varredura, estorno; painel e Receita.
4. Textos, teste no ambiente de testes do PayPal (sandbox) e um pagamento real de valor baixo.
