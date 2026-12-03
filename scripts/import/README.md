# Importação do site antigo

Plano: [docs/plano-contas-fase2.md](../../docs/plano-contas-fase2.md).

- `tabelas.txt`: tabela do antigo → etapa → `importar` (tabela espelho no MySQL) ou `arquivar` (`legacy_rows`).
  Tabela que não está na lista é descartada e nem entra no pacote.
- `gerar-pacote.sh`: roda **na VPS**. Restaura o dump num PostgreSQL 17 descartável (Docker), exporta um JSON Lines por
  tabela, o `esquema.jsonl`, o `inventario.tsv` e o `manifest.json`, e apaga o container.
  ```sh
  D=/srv/sites/animeprofile/importacao
  scp gerar-pacote.sh tabelas.txt root@VPS:$D/   # depois: sed -i 's/\r$//' nos dois
  sh $D/gerar-pacote.sh animeprofile_261115.backup $D
  chown -R root:1000 $D/pacote; find $D/pacote -type d -exec chmod 750 {} +; find $D/pacote -type f -exec chmod 640 {} +
  ```
  O app lê o pacote em `/data/importacao` (`IMPORT_DIR`), só leitura pelas permissões (uid 1000 no grupo, sem escrita).
- `esquema-para-mysql.mjs <esquema.jsonl> <schema.tabela>...`: propõe o `CREATE TABLE` das tabelas espelho. A saída é
  revisada à mão antes de virar migration.

Nunca copiar o pacote ou o dump para o repositório (dados pessoais).

## Limpeza (✅ feita em 2026-12-03, antecipada pelo dono)

Decisão do dono (2026-11-29): apagar o pacote e o dump da VPS 7 dias depois da importação. O `.backup` do PC continua.
O relatório (`/admin/importacao?aba=relatorio`), o log e os conflitos ficam no banco e continuam visíveis.

1. Na VPS: `rm -rf /srv/sites/animeprofile/importacao` (pacote, fotos, cosméticos e `origem/animeprofile_261115.backup`).
2. No Coolify (API, token em `projetos\_segredos\coolify-api-token.txt`), app `5yepytlhxqhfz9wsi4beomjb`:
   - tirar o file storage `/data/importacao` (uuid `adkd9ftapaj0c5gciiwbjwsp`): `DELETE /api/v1/applications/<app>/storages/<uuid>`
     (se a API não aceitar, pelo painel: Persistent Storage);
   - tirar a variável `IMPORT_DIR` (uuid `xevxp7e4zlcgogyhlwdt2xwh`): `DELETE /api/v1/applications/<app>/envs/<uuid>`;
   - deploy.
3. Conferir: `/admin/importacao` mostra "Pacote apagado" e o Relatório continua com todas as etapas "Conferida".

Feito em 2026-12-03: pacote, volume, `IMPORT_DIR` e os arquivos da migração em `/root/migracao` e `projetos/_migracao` apagados; deploy ok. A única imagem do pacote sem cópia em outro lugar (`ano_novo_otaku.png`) foi salva em `C:/Users/evsli/animeprofile-backup/do-pacote/`. Falta o dono abrir `/admin/importacao` e confirmar o item 3.
