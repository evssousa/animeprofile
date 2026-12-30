-- 090: cenas de visita, a animação que passa por cima do perfil (docs/plano-loja-personalizacao.md). `value` = chave de CENAS (app/lib/visual-registro.ts).
-- 9 à venda já; as outras 12 entram sozinhas em 3 levas de 4 (meia-noite de Brasília = 03:00 UTC), para a Loja ter novidade.
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order, available_from, available_until) VALUES
  ('visita','teia','Teia na Tela','comum',3500,'coins',NULL,'teia',NULL,NULL,100,NULL,NULL),
  ('visita','clones','Mil Cópias','comum',3500,'coins',NULL,'clones',NULL,NULL,110,NULL,NULL),
  ('visita','trovao','Trovão Azul','comum',3500,'coins',NULL,'trovao',NULL,NULL,120,NULL,NULL),
  ('visita','bosque','Espíritos do Bosque','comum',3500,'coins',NULL,'bosque',NULL,NULL,130,NULL,NULL),
  ('visita','onda','Maré Alta','comum',4000,'coins',NULL,'onda',NULL,NULL,140,NULL,NULL),
  ('visita','transforma','Transformação','comum',4000,'coins',NULL,'transforma',NULL,NULL,150,NULL,NULL),
  ('visita','arcano','Círculo Arcano','comum',4500,'coins',NULL,'arcano',NULL,NULL,160,NULL,NULL),
  ('visita','dragao','Dragão de Chamas','comum',5000,'coins',NULL,'dragao',NULL,NULL,170,NULL,NULL),
  ('visita','buraco','Buraco Negro','comum',5000,'coins',NULL,'buraco',NULL,NULL,180,NULL,NULL),
  ('visita','impacto','Impacto','comum',3000,'coins',NULL,'impacto',NULL,NULL,190,'2027-01-15 03:00:00.000',NULL),
  ('visita','geada','Geada','comum',3500,'coins',NULL,'geada',NULL,NULL,200,'2027-01-15 03:00:00.000',NULL),
  ('visita','corte','Corte da Lua','comum',4000,'coins',NULL,'corte',NULL,NULL,210,'2027-01-15 03:00:00.000',NULL),
  ('visita','tesouro','Chuva de Tesouro','comum',4500,'coins',NULL,'tesouro',NULL,NULL,220,'2027-01-15 03:00:00.000',NULL),
  ('visita','saque','Saque Final','comum',3500,'coins',NULL,'saque',NULL,NULL,230,'2027-01-29 03:00:00.000',NULL),
  ('visita','corvos','Revoada','comum',4000,'coins',NULL,'corvos',NULL,NULL,240,'2027-01-29 03:00:00.000',NULL),
  ('visita','energia','Força Total','comum',4500,'coins',NULL,'energia',NULL,NULL,250,'2027-01-29 03:00:00.000',NULL),
  ('visita','tempo','Tempo Parado','comum',4500,'coins',NULL,'tempo',NULL,NULL,260,'2027-01-29 03:00:00.000',NULL),
  ('visita','alvo','Alvo Travado','comum',3500,'coins',NULL,'alvo',NULL,NULL,270,'2027-02-12 03:00:00.000',NULL),
  ('visita','cometa','Cometa do Crepúsculo','comum',4000,'coins',NULL,'cometa',NULL,NULL,280,'2027-02-12 03:00:00.000',NULL),
  ('visita','gigante','Mão do Gigante','comum',4000,'coins',NULL,'gigante',NULL,NULL,290,'2027-02-12 03:00:00.000',NULL),
  ('visita','sombras','Exército das Sombras','comum',4500,'coins',NULL,'sombras',NULL,NULL,300,'2027-02-12 03:00:00.000',NULL);
