-- 018: importação do site antigo (tela /admin/importacao) e arquivo das linhas guardadas para depois
-- (docs/plano-contas-fase2.md).
CREATE TABLE IF NOT EXISTS import_runs (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  etapa VARCHAR(20) NOT NULL,                  -- contas|perfis|economia|colecao|social|arquivo
  modo VARCHAR(8) NOT NULL,                    -- ensaio|aplicar
  status VARCHAR(10) NOT NULL DEFAULT 'rodando', -- rodando|ok|erro
  pacote VARCHAR(80) NOT NULL,
  feitos INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  fase VARCHAR(120) NULL,                      -- "Lendo user_stickers"
  resumo TEXT NULL,                            -- JSON por tabela destino {origem, criar, atualizar, pular, orfaos, conflitos, somas}
  erro VARCHAR(500) NULL,
  admin_id CHAR(36) CHARACTER SET ascii NULL,
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  finished_at DATETIME(3) NULL,
  KEY import_runs_etapa (etapa, started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS import_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  run_id BIGINT NOT NULL,
  nivel VARCHAR(6) NOT NULL,                   -- info|aviso|erro
  msg VARCHAR(500) NOT NULL,                   -- nunca e-mail inteiro, hash ou senha
  ref VARCHAR(80) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY import_log_run (run_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS import_conflicts (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  etapa VARCHAR(20) NOT NULL,
  tipo VARCHAR(30) NOT NULL,
  origem_id VARCHAR(80) NOT NULL,
  detalhe TEXT NULL,                           -- JSON mascarado
  bloqueia TINYINT(1) NOT NULL DEFAULT 1,
  resolucao VARCHAR(20) NOT NULL DEFAULT 'pendente', -- pendente|pular|renomear|manter|aceito
  valor VARCHAR(255) NULL,
  resolvido_em DATETIME(3) NULL,
  UNIQUE KEY import_conflicts_chave (etapa, tipo, origem_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS legacy_rows (
  tabela VARCHAR(64) NOT NULL,                 -- nome no site antigo
  row_id VARCHAR(80) NOT NULL,                 -- PK do antigo; sem PK, sha1 da linha
  user_id CHAR(36) CHARACTER SET ascii NULL,   -- dono, quando a tabela tiver
  dados LONGTEXT NOT NULL,                     -- a linha inteira em JSON, como veio
  imported_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (tabela, row_id),
  KEY legacy_rows_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
