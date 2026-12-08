-- 035: loja de perfil (docs/plano-loja-coins.md). Catálogo de cores do nome e emblemas de nick (no antigo eram fixos no
-- código; mesmos ids que a posse importada usa). Molduras continuam em profile_frames. Valores da loja em economy_config.
CREATE TABLE IF NOT EXISTS cosmetic_items (
  kind VARCHAR(8) CHARACTER SET ascii NOT NULL,          -- cor | emblema
  id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  label VARCHAR(80) NOT NULL,
  category VARCHAR(10) NOT NULL,                         -- comum | especial | evento
  price INT UNSIGNED NOT NULL DEFAULT 0,
  currency VARCHAR(6) CHARACTER SET ascii NOT NULL DEFAULT 'coins', -- coins | rubis
  level_required INT NULL,                               -- item de nível: não é vendido
  value VARCHAR(200) NOT NULL,                           -- cor: CSS (#hex ou linear-gradient(...)); emblema: chave do ícone
  value_light VARCHAR(200) NULL,                         -- cor no tema claro (contraste); null = usa value
  tint VARCHAR(7) CHARACTER SET ascii NULL,              -- emblema: cor do ícone (#hex)
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  promo_price INT UNSIGNED NULL,
  promo_until DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (kind, id),
  KEY cosmetic_items_lista (kind, active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('cor','rose','Rosa Sakura','comum',500,'coins',NULL,'#ec4899','#be185d',NULL,10),
  ('cor','amber','Âmbar','comum',500,'coins',NULL,'#f59e0b','#b45309',NULL,20),
  ('cor','emerald','Esmeralda','comum',500,'coins',NULL,'#10b981','#047857',NULL,30),
  ('cor','sky','Céu Azul','comum',500,'coins',NULL,'#3b82f6','#1d4ed8',NULL,40),
  ('cor','violet','Violeta','comum',700,'coins',NULL,'#a855f7','#7e22ce',NULL,50),
  ('cor','crimson','Carmesim','comum',700,'coins',NULL,'#ef4444','#b91c1c',NULL,60),
  ('cor','gold','Ouro','comum',900,'coins',NULL,'#eab308','#a16207',NULL,70),
  ('cor','cyan','Ciano Elétrico','comum',900,'coins',NULL,'#06b6d4','#0e7490',NULL,80),
  ('cor','grad-sunset','Pôr do Sol','especial',30,'rubis',NULL,'linear-gradient(90deg,#f59e0b,#ef4444,#ec4899)','linear-gradient(90deg,#b45309,#b91c1c,#be185d)',NULL,110),
  ('cor','grad-ocean','Oceano','especial',30,'rubis',NULL,'linear-gradient(90deg,#06b6d4,#3b82f6,#a855f7)','linear-gradient(90deg,#0e7490,#1d4ed8,#7e22ce)',NULL,120),
  ('cor','grad-neon','Neon','especial',40,'rubis',NULL,'linear-gradient(90deg,#22d3ee,#a855f7,#ec4899)','linear-gradient(90deg,#0e7490,#7e22ce,#be185d)',NULL,130),
  ('cor','grad-fire','Fogo Vivo','especial',40,'rubis',NULL,'linear-gradient(90deg,#fde047,#f97316,#dc2626)','linear-gradient(90deg,#a16207,#c2410c,#b91c1c)',NULL,140),
  ('cor','grad-galaxy','Galáxia','especial',60,'rubis',NULL,'linear-gradient(90deg,#8b5cf6,#ec4899,#3b82f6)','linear-gradient(90deg,#6d28d9,#be185d,#1d4ed8)',NULL,150),
  ('cor','grad-gold','Ouro Real','especial',60,'rubis',NULL,'linear-gradient(90deg,#fef08a,#eab308,#ca8a04)','linear-gradient(90deg,#a16207,#ca8a04,#854d0e)',NULL,160),
  ('cor','lvl-prestige','Prestígio','evento',0,'coins',25,'linear-gradient(90deg,#38bdf8,#e2e8f0,#38bdf8)','linear-gradient(90deg,#0369a1,#475569,#0369a1)',NULL,200),
  ('emblema','sparkles','Brilho','comum',300,'coins',NULL,'sparkles',NULL,'#e879f9',10),
  ('emblema','star','Estrela','comum',300,'coins',NULL,'star',NULL,'#facc15',20),
  ('emblema','heart','Coração','comum',300,'coins',NULL,'heart',NULL,'#ec4899',30),
  ('emblema','leaf','Folha','comum',300,'coins',NULL,'leaf',NULL,'#34d399',40),
  ('emblema','snow','Floco','comum',300,'coins',NULL,'snowflake',NULL,'#7dd3fc',50),
  ('emblema','sun','Sol','comum',400,'coins',NULL,'sun',NULL,'#fbbf24',60),
  ('emblema','moon','Lua','comum',400,'coins',NULL,'moon',NULL,'#a5b4fc',70),
  ('emblema','cat','Gatinho','comum',400,'coins',NULL,'cat',NULL,'#fdba74',80),
  ('emblema','ghost','Fantasminha','comum',400,'coins',NULL,'ghost',NULL,'#cbd5e1',90),
  ('emblema','flame','Chama','especial',20,'rubis',NULL,'flame',NULL,'#f97316',110),
  ('emblema','zap','Raio','especial',20,'rubis',NULL,'zap',NULL,'#fde047',120),
  ('emblema','sword','Espada','especial',20,'rubis',NULL,'sword',NULL,'#e2e8f0',130),
  ('emblema','skull','Caveira','especial',30,'rubis',NULL,'skull',NULL,'#f1f5f9',140),
  ('emblema','shield','Escudo','especial',30,'rubis',NULL,'shield',NULL,'#67e8f9',150),
  ('emblema','rocket','Foguete','especial',30,'rubis',NULL,'rocket',NULL,'#38bdf8',160),
  ('emblema','wand','Varinha','especial',40,'rubis',NULL,'wand',NULL,'#a78bfa',170),
  ('emblema','gem','Gema','especial',50,'rubis',NULL,'gem',NULL,'#f0abfc',180),
  ('emblema','crown','Coroa','especial',60,'rubis',NULL,'crown',NULL,'#facc15',190),
  ('emblema','lvl-legend','Lenda','evento',0,'coins',30,'medal',NULL,'#fcd34d',200);

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('loja.desconto_bronze_pct', 10), ('loja.desconto_prata_pct', 25), ('loja.desconto_ouro_pct', 50),
  ('loja.limite_minuto', 20), ('loja.max_emblemas_especiais', 3);
