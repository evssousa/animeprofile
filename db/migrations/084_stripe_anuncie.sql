-- 084: Stripe no lugar do PayPal nas publicidades (docs/plano-stripe-anuncie.md). O PayPal nunca foi ligado: a tabela dele está vazia.
-- Uma linha por página de pagamento aberta na Stripe. Paga, o id entra como "st:<pi_...>" em sponsored_orders.mp_payment_id e
-- sponsored_payments.mp_order_id (a trava de não pagar duas vezes).
SET NAMES utf8mb4;

DROP TABLE IF EXISTS sponsored_paypal;
DELETE FROM system_config WHERE name = 'sponsored_paypal';

CREATE TABLE IF NOT EXISTS sponsored_stripe (
  id           VARCHAR(191) CHARACTER SET ascii NOT NULL PRIMARY KEY, -- sessão do Checkout (cs_...)
  order_id     INT UNSIGNED NOT NULL,                 -- pedido
  payment_id   INT UNSIGNED NULL,                     -- prorrogação ou destaques (sponsored_payments); NULL = cobrança inicial
  amount_cents INT UNSIGNED NOT NULL,                 -- valor em centavos de real
  status       ENUM('aberta','paga','estornada','fechada') NOT NULL DEFAULT 'aberta',
  intent_id    VARCHAR(64)  CHARACTER SET ascii NULL, -- pagamento (pi_...)
  fee_cents    INT UNSIGNED NULL,                     -- tarifa da Stripe
  net_cents    INT UNSIGNED NULL,                     -- líquido
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY ix_sponsored_stripe_order (order_id),
  KEY ix_sponsored_stripe_intent (intent_id),
  KEY ix_sponsored_stripe_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
