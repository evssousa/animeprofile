# Módulo `midia-kit`

Página `/midia-kit` (noindex, fora do sitemap, linkada do `/anuncie`): números com fonte e data, público, editorias,
preços (painel Publicidade), regras, Rede Kest e contato. "Baixar PDF" = impressão do navegador em A4
(`ui/midia-kit.css`); `?pdf=1` já abre o diálogo. Nasce desligado (`system_config.media_kit_ativo`); liga no painel.
Origem: `respawnou/app/midia-kit` (ver o README de lá).

| Arquivo | Comum / site |
|---|---|
| `regras.ts`, `manual.server.ts`, `midia-kit.teste.ts` | comum |
| `rede.ts` | comum (muda `ESTE_SITE` e `patrocinado`) |
| `config.ts`, `dados.server.ts`, `ui/` | **site** |

Teste: `npx tsx --tsconfig tsconfig.json app/midia-kit/midia-kit.teste.ts`.
Regras: todo número com fonte e data; visitas só com 7+ dias de coleta; número manual some depois de 90 dias.
