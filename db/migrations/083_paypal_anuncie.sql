-- 083: PayPal nas publicidades (docs/plano-paypal-anuncie.md). Uma linha por cobrança aberta no PayPal; as colunas mp_* não mudam.
-- Paga, o id entra como "pp:<id>" em sponsored_orders.mp_payment_id / sponsored_payments.mp_order_id (a mesma trava de não pagar duas vezes).
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sponsored_paypal (
  id           VARCHAR(36)  CHARACTER SET ascii NOT NULL PRIMARY KEY, -- id da ordem no PayPal
  order_id     INT UNSIGNED NOT NULL,                 -- pedido
  payment_id   INT UNSIGNED NULL,                     -- prorrogação ou destaques (sponsored_payments); NULL = cobrança inicial
  currency     CHAR(3)      CHARACTER SET ascii NOT NULL, -- BRL | USD
  amount_cents INT UNSIGNED NOT NULL,                 -- valor cobrado, na moeda
  price_cents  INT UNSIGNED NOT NULL,                 -- preço em reais
  rate         DECIMAL(10,4) NULL,                    -- reais por dólar usados no cálculo
  status       ENUM('criada','analise','paga','recusada','estornada','expirada') NOT NULL DEFAULT 'criada',
  capture_id   VARCHAR(40)  CHARACTER SET ascii NULL,
  fee_cents    INT UNSIGNED NULL,                     -- tarifa do PayPal, na moeda
  net_cents    INT UNSIGNED NULL,                     -- líquido, na moeda
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY ix_sponsored_paypal_order (order_id),
  KEY ix_sponsored_paypal_capture (capture_id),
  KEY ix_sponsored_paypal_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
