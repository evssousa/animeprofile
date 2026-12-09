-- 046: títulos (docs/plano-loja-personalizacao.md, fatia 8). `value` = tom, chave de TONS_TITULO (app/lib/visual-registro.ts).
-- Os raros são `category='especial'` (anel na cor do tom). Texto de até 24 caracteres (o teste confere).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('titulo','maratonista','Maratonista','comum',300,'coins',NULL,'ceu',NULL,NULL,10),
  ('titulo','leitor-de-manga','Leitor de Mangá','comum',300,'coins',NULL,'neutro',NULL,NULL,20),
  ('titulo','cacador-de-spoilers','Caçador de Spoilers','comum',400,'coins',NULL,'rubi',NULL,NULL,30),
  ('titulo','otaku-de-carteirinha','Otaku de Carteirinha','comum',400,'coins',NULL,'sakura',NULL,NULL,40),
  ('titulo','sobrevivente-de-filler','Sobrevivente de Filler','comum',500,'coins',NULL,'menta',NULL,NULL,50),
  ('titulo','critico-da-temporada','Crítico da Temporada','comum',500,'coins',NULL,'lilas',NULL,NULL,60),
  ('titulo','viajante-de-isekai','Viajante de Isekai','comum',500,'coins',NULL,'ceu',NULL,NULL,70),
  ('titulo','so-mais-um-episodio','Só Mais Um Episódio','comum',600,'coins',NULL,'sakura',NULL,NULL,80),
  ('titulo','nakama','Nakama','especial',1000,'coins',NULL,'ouro',NULL,NULL,90),
  ('titulo','senpai','Senpai','especial',1000,'coins',NULL,'sakura',NULL,NULL,100),
  ('titulo','protagonista','Protagonista','especial',1200,'coins',NULL,'ouro',NULL,NULL,110),
  ('titulo','vilao-carismatico','Vilão Carismático','especial',1200,'coins',NULL,'rubi',NULL,NULL,120),
  ('titulo','sensei','Sensei','especial',1500,'coins',NULL,'ouro',NULL,NULL,130),
  ('titulo','lenda-da-comunidade','Lenda da Comunidade','especial',1500,'coins',NULL,'lilas',NULL,NULL,140);
