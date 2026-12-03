# Módulo de visitas (contador próprio, sem cookie)

Conta páginas vistas, entradas, visitantes aproximados, origens, aparelhos e robôs, **sem cookie e sem guardar IP**,
tudo agregado por dia de Brasília. Feito no animeprofile (plano: `docs/plano-painel-visitas.md`) para ser copiado para
os outros sites (criasite, vibecoin, respawnou).

## Como funciona

1. `client/VisitBeacon.tsx` manda um `POST /api/v` quando uma página termina de abrir (`{ p: caminho, f: 1 }` na
   primeira página da visita, com o referrer e as UTM). Não importa nada além do `react-router`.
2. `server/coleta.server.ts` (`registrar`) descarta o que não é visita (GET, prefetch, outro site, cookie do admin,
   robô, recarregamento em 30 s, excesso por minuto), calcula o código do dia (`sha256(sal do dia + IP + navegador +
   host)`, o sal fica em `system_config` e troca todo dia) e soma num buffer que grava a cada 10 s.
3. Tabelas (`sql/visitas.sql`): `visit_daily` (totais por dia), `visit_pages` (por endereço), `visit_dims` (origem,
   domínio, campanha, aparelho, navegador, sistema, idioma), `visit_seen` (códigos do dia, apagados no dia seguinte).
4. `server/consultas.server.ts` alimenta a tela (`ui/Painel.tsx`); `server/limpeza.server.ts` (`limparVisitas`) apaga
   o que passou da retenção.

## O que muda em cada site

| Arquivo | O que ajustar |
|---|---|
| `config.ts` | `site`, `hosts`, `cookieAdmin` (cookie da sessão do admin do site), `retencaoDias`, `tipos` de página (a ordem importa), `filtros` das abas, `contadores` (`views_count` das matérias) e `fixos` (títulos das páginas sem conteúdo) |
| `db.ts` | De onde vêm `exec`, `hasDatabase` e `query` do site |
| `site.server.ts` | `titulos()`: as consultas que transformam o endereço no nome do conteúdo |
| `ui/visitas.css` | Cores e fontes do painel do site |

O resto (`core/`, `server/`, `client/`, `ui/*.tsx`) é igual em todos os sites: corrija aqui e copie.

## Instalar em outro site

1. Copiar a pasta `app/visitas/` inteira e ajustar os 4 arquivos acima.
2. Migration: copiar `sql/visitas.sql` para `db/migrations/NNN_visitas.sql` com o próximo número livre do site e
   aplicar (deploy + log do Coolify).
3. `<VisitBeacon />` dentro do `App` de `app/root.tsx`.
4. Rota `api/v` (`app/routes/api.v.ts` deste site: `action` chama `registrar(request)` e devolve `204` com
   `Cache-Control: no-store`; `loader` devolve `405`). Registrar em `app/routes.ts`.
5. Rota do painel protegida pelo login do admin do site (aqui: `app/routes/admin/visitas.tsx`, que importa
   `ui/visitas.css`), com `noindex` e `no-store`.
6. Chamar `limparVisitas()` na tarefa diária de limpeza e somar o retorno ao resumo.
7. Textos legais: o item "Contagem de visitas (sem cookies)" da Privacidade, a linha da tabela de retenção e a frase
   nos Cookies (copiar de `app/content/paginas/legal-privacidade.md` e `legal-cookies.md` deste site).
8. Testes: copiar `tests/visitas-core.test.ts`, `visitas-db.test.ts` e `visitas-ui.test.tsx` e ajustar os casos de
   `classificar` aos tipos do site. `npm run build` antes do push.

## Conferir depois do deploy

- `curl -s -o /dev/null -w "%{http_code}" -X POST https://<site>/api/v -d '{"p":"/","f":1}'` → `204` (o `curl` conta
  como robô, não como página).
- `GET /api/v` → `405`.
- Abrir 3 páginas numa janela anônima: em até 10 s aparecem no painel. Logado como admin, não conta.
- A rota `/api/cron/run?...&nome=limpeza&wait=1` devolve `visitasSeenApagadas`, `visitasPaginasApagadas` e
  `visitasDimsApagadas`.

## Cuidados

- Nunca registrar em log o corpo do `/api/v`, o IP ou o user-agent.
- Os loaders usam `routePath(request)` quando precisam do endereço (navegação por clique pede `.data`).
- **País:** só existe se houver uma CDN que mande o cabeçalho de país. Na VPS com Coolify (Traefik direto, sem CDN)
  não há, então a 4ª dimensão é o **idioma do navegador**.
- Mais de um processo Node: cada um tem o seu buffer; os totais somam certo no banco.

## Mudança 2026-12-03 (celular)

`ui/Grafico.tsx`: o gráfico de visitas por dia responde a toque (eventos de ponteiro em vez de mouse; `touch-pan-y` mantém a rolagem vertical). Ao copiar o módulo, leve este arquivo junto.
