# Plano: cartão internacional (Stripe) no Anuncie

**Status: ligado para todos em 2026-12-29, com chave restrita (`rk_live_`).** Substitui o PayPal, construído no mesmo dia e retirado
sem nunca ter sido ligado. O Mercado Pago continua como estava (Pix e cartão).

**Por que não o PayPal:** a conta Empresa pede CNPJ, a conta do dono é Pessoal (não libera as chaves de verdade) e o PayPal Brasil não troca
o tipo da conta. O contrato dele também proíbe cobrar a mais de quem paga por ele. Na Stripe, para pessoa física,
[o CNPJ é opcional](https://support.stripe.com/questions/brazil-specific-information-to-open-a-stripe-account).

## Como funciona

- Com o pedido aprovado, a página do link pessoal mostra "Pagar com cartão internacional", além do Mercado Pago. Vale também para
  prorrogação e destaques.
- **Cobrança em real, com o mesmo preço.** A Stripe oferece o valor na moeda do comprador (R$ 19,90 ou US$ 3,65 no teste de 2026-12-29). Não há cotação para atualizar nem acréscimo; a tarifa sai do que
  o dono recebe (a tabela de 2026-12 diz 3,99% + R$ 0,39, mais 2% em cartão internacional: R$ 19,90 rendem perto de R$ 18,30).
- Página de pagamento hospedada pela Stripe (Checkout, `POST /v1/checkout/sessions`), sem SDK, com a versão da API fixa em `stripe.server.ts`.
- Tabela `sponsored_stripe` (migration 084): uma linha por página aberta. O pagamento entra como `st:<pi_...>` em `mp_payment_id` e `mp_order_id`,
  que são a trava contra pagar duas vezes.
- A Stripe cobra na hora. Por isso `fecharAbertas` fecha as páginas abertas quando o pedido é pago por outro meio, cancelado ou quando se abre
  outra. Se ainda assim entrar dinheiro a mais, sai o e-mail de estorno (`pedirEstorno`).
- Confirmação por três caminhos: volta da pessoa, aviso em `/api/patrocinado/stripe` e varredura. Todos consultam a Stripe; o corpo do aviso
  nunca vale sozinho.
- Estorno total tira a matéria do ar. Contestação aberta manda e-mail ao dono e a matéria fica; perdida, ela sai.
- **Chave de teste** (`sk_test_`): só o admin vê o botão, porque pagamento de mentira também publica a matéria.
- Testes: `tests/stripe-db.test.ts`, com a API simulada. Parâmetros conferidos na especificação oficial (`stripe/openapi`).

## Depende do dono

1. Conta da Stripe: o dono já tem uma; conferir se está como pessoa física (CNPJ vazio) e com pagamentos e repasses ativos.
2. Nome na fatura: `REDE KEST` (decisão do dono, 2026-12-28), nos dois campos de Dados públicos da Stripe.
3. Coolify: `STRIPE_SECRET_KEY`. Primeiro a de teste (`sk_test_`), depois a de verdade (`sk_live_`).
4. Aviso (webhook) `https://animeprofile.com.br/api/patrocinado/stripe`, eventos `checkout.session.completed`, `charge.refunded`,
   `charge.dispute.created` e `charge.dispute.closed`; o segredo (`whsec_...`) vai em `STRIPE_WEBHOOK_SECRET`. Teste e verdade têm segredos diferentes.

## Conferido na Stripe de verdade, modo de teste (2026-12-29)

Conta pessoa física, Brasil, cobrança e repasse ativos, fatura REDE KEST. A página abre com a marca do Anime Profile (`branding_settings`; a conta é dividida
com outros sites). Aviso de teste cadastrado; o antigo, de `/api/public/payments/webhook`, é do site velho e não serve mais.

Pagamento de teste do dono (pedido 12, R$ 1,00): aviso entregue, matéria publicada em segundos, cobrança do Mercado Pago cancelada, e-mail
enviado e estorno reconhecido. Chave restrita com gravação em Checkout Sessions e Webhook Endpoints e leitura em PaymentIntents, Charges, Disputes
e Balance. Aviso do modo real cadastrado e conferido com um evento real.

## Ligar e desligar

No painel, Publicidade, cartão Formas de pagamento: Mercado Pago e Stripe separados. Só com a Stripe, o botão vira "Pagar com cartão" e serve também para cartão do Brasil.

## Falta

- Um pagamento real de valor baixo, de preferência com cartão de fora.
- Confirmar com a Stripe que matéria patrocinada é aceita: não está na lista de atividades restritas, mas ela também não cita o caso.
