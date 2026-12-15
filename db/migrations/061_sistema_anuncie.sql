-- 061: interruptor "Anuncie" em /admin/sistemas (página, pedido pelo site e mídia kit). Nasce ligado: já está no ar.
INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.anuncie', '{"admin":true,"todos":true}');
