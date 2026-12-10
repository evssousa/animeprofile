-- 049: estilos do comentário de vários jeitos (a Loja os separa por grupo, ver GRUPO_DA_FORMA em app/lib/loja/regras.ts):
-- Elegantes (dupla, fita, cantos, vidro), Mangá e anime (balão, retícula, linhas de ação, kawaii), Neon (mais cores) e Animados
-- (brilho, estrelado, arco-íris). Mesma regra da 047: `value` = forma, `tint` = cor no escuro, `value_light` = cor no claro.
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('comentario','dupla-ouro','Dupla Ouro','especial',1200,'coins',NULL,'dupla','#946200','#ffb330',300),
  ('comentario','dupla-lavanda','Dupla Lavanda','especial',1200,'coins',NULL,'dupla','#6d28d9','#a78bfa',310),
  ('comentario','fita-sakura','Fita Sakura','especial',1000,'coins',NULL,'fita','#be185d','#f472b6',320),
  ('comentario','fita-ceu','Fita Céu','especial',1000,'coins',NULL,'fita','#0369a1','#38bdf8',330),
  ('comentario','cantos-ciano','Cantos Ciano','especial',1500,'coins',NULL,'cantos','#0e7490','#22d3ee',340),
  ('comentario','cantos-ouro','Cantos Ouro','especial',1500,'coins',NULL,'cantos','#946200','#ffb330',350),
  ('comentario','vidro-lavanda','Vidro Lavanda','especial',1800,'coins',NULL,'vidro','#6d28d9','#a78bfa',360),
  ('comentario','vidro-ceu','Vidro Céu','especial',1800,'coins',NULL,'vidro','#0369a1','#38bdf8',370),
  ('comentario','balao-sakura','Balão Sakura','especial',1500,'coins',NULL,'balao','#be185d','#f472b6',400),
  ('comentario','balao-ceu','Balão Céu','especial',1500,'coins',NULL,'balao','#0369a1','#38bdf8',410),
  ('comentario','reticula-grafite','Retícula de Mangá','especial',1800,'coins',NULL,'reticula','#404040','#d4d4d4',420),
  ('comentario','acao-rubi','Linhas de Ação Rubi','especial',2000,'coins',NULL,'acao','#b91c1c','#ff9a90',430),
  ('comentario','kawaii-sakura','Kawaii Sakura','especial',2000,'coins',NULL,'kawaii','#be185d','#f472b6',440),
  ('comentario','kawaii-menta','Kawaii Menta','especial',2000,'coins',NULL,'kawaii','#047857','#34d399',450),
  ('comentario','neon-lavanda','Neon Lavanda','especial',1800,'coins',NULL,'neon','#6d28d9','#a78bfa',500),
  ('comentario','neon-menta','Neon Menta','especial',1800,'coins',NULL,'neon','#047857','#34d399',510),
  ('comentario','neon-rubi','Neon Rubi','especial',1800,'coins',NULL,'neon','#b91c1c','#ff9a90',520),
  ('comentario','brilho-ouro','Brilho Ouro','animada',3000,'coins',NULL,'brilho','#946200','#ffb330',600),
  ('comentario','brilho-ciano','Brilho Ciano','animada',3000,'coins',NULL,'brilho','#0e7490','#22d3ee',610),
  ('comentario','brilho-sakura','Brilho Sakura','animada',3000,'coins',NULL,'brilho','#be185d','#f472b6',620),
  ('comentario','estrelado-lavanda','Estrelado Lavanda','animada',3500,'coins',NULL,'estrelas','#6d28d9','#a78bfa',630),
  ('comentario','estrelado-ceu','Estrelado Céu','animada',3500,'coins',NULL,'estrelas','#0369a1','#38bdf8',640),
  ('comentario','arco-iris','Arco-íris','animada',4500,'coins',NULL,'arco','#be185d','#f472b6',650);
-- O Neon Pulsante da 048 passa a ser do grupo Animados (a forma `pulso`); nada muda no banco.
