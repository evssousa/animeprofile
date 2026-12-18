# Favoritar e seguir animes (2026-12-17)

Volta o que o site antigo tinha na ficha do anime: **Favoritar** (aparece no perfil) e **Seguir lançamentos** (aviso no sino
quando sai episódio novo).

## Como ficou

| Peça | Onde |
|---|---|
| Botões "Favoritar" e "Seguir lançamentos" | Ficha do anime (`/animes/<id>`), embaixo dos gêneros. Só para quem está logado: a ficha fica no cache da CDN, então os botões perguntam o estado em `/api/eu/anime` |
| Abas "Favoritos" e "Seguindo" | Hub de Animes (`/animes/favoritos`, `/animes/seguindo`), com botão de tirar em cada capa. No-store e noindex |
| Aviso de episódio | Tarefa `episodios-seguidos` (a cada 10 min). Usa os horários que `animes-anilist` já guarda em `anime_airing` (não chama o AniList). Episódio que saiu nas últimas 12 h; reserva com `anime_airing.notified_at`, então não avisa duas vezes |
| Interruptor | `/admin/sistemas` → **Favoritar e seguir animes** (grupo Descobrir), começa desligado. Desligado: sem botões, sem abas, sem aviso (os episódios dessa época não ficam guardados para depois) |

## Regras

- Título e capa vêm do nosso catálogo (`anime_catalog`), nunca do navegador. Anime adulto ou fora do catálogo não entra.
- Favorito novo entra **no fim** da lista (sem posição); o Top 5 continua sendo o que a pessoa ordena em Editar perfil.
- Teto: 100 favoritos (`MAX_FAVORITOS` em `app/lib/anime.ts`) e 300 animes seguidos.
- Aviso só para conta ativa e com o sistema aberto para ela ("Para mim" = só o dono).
- Os 32 avisos antigos (`anime_release:<id>:<ep>:<título>`, sem texto) agora mostram "Saiu o episódio X de Y." e levam à ficha.

## No perfil

O card de favoritos volta à Visão geral do perfil (tinha saído em 2026-12-07 "para voltar depois"), como no antigo: Top 5 com
medalhas e, embaixo, "Outros favoritos" com o nome sobre a capa, prévia de 21 e "Ver todos (n)". O dono vê "Gerenciar"
(aba Favoritos, se o sistema estiver aberto), "Editar Top 5" (Editar perfil) e, sem favoritos, o convite "Explorar animes".
Aparece mesmo com o sistema desligado: é dado do perfil.

## Correção junto

O editor do perfil carregava só 10 favoritos e, ao salvar, apagava o resto. 10 contas importadas têm mais de 10 (uma tem 67).
Agora o editor carrega e grava todos (até 100).

## Dados do antigo (produção, 2026-12-17)

302 favoritos de 26 contas; 39 "seguir" de 11 contas em 32 animes (6 em exibição).

## Depois (se o dono quiser)

- Botões para visitante (levando ao login) em vez de esconder.
- Aviso por e-mail ou push além do sino.
