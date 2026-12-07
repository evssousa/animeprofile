-- 033: troca de e-mail por link e exclusao da conta com carencia (docs/plano-editar-perfil.md).
-- auth_tokens.payload: no token kind 'email', o endereco novo. users.deletion_*: pedido de exclusao e quando vence a carencia.
ALTER TABLE auth_tokens ADD COLUMN payload VARCHAR(255) NULL AFTER kind;
ALTER TABLE users
  ADD COLUMN deletion_requested_at DATETIME(3) NULL AFTER suspended_until,
  ADD COLUMN deletion_due_at DATETIME(3) NULL AFTER deletion_requested_at,
  ADD KEY users_deletion_due (deletion_due_at);
