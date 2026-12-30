# Coluna ao lado de "Sobre mim" no perfil

Pedido do dono: "quase sempre sobra espaço vazio" ao lado de "Sobre mim". Desenho aprovado e construído em 2026-12-30.

**O que os números mostraram (2026-12-30, 53 contas ativas):** 40 não têm "Sobre mim", 49 têm conquistas do site antigo e só 3 não
têm conquistas, nem três favoritos, nem seguidores.

## O que aparece
- **Conquistas** (`components/perfil/Conquistas.tsx`): 4 medalhas (as escolhidas pelo dono ou as mais raras), "Ver as N" com a lista
  completa. O dono escolhe até 4 (`profiles.pinned_achievements`, migration 089; `POST /api/eu/perfil`).
- **Emblemas especiais** (pedido do dono, 2026-12-30): as conquistas que têm imagem própria (de evento) ficam num bloco à parte, fora das
  medalhas e da escolha das 4.
- **Gosto em animes:** os 3 gêneros mais presentes nos favoritos, com no mínimo 3 animes. Quem visita com conta vê também quantos
  favoritos tem iguais (`GET /api/eu/perfil`, comparado no navegador porque o perfil é cacheável).
- **Nakamas:** como antes; some com o Quarto Otaku fechado.

## Quem fica onde (`lib/perfil/coluna.ts`)
O servidor calcula por alto a altura do texto e enche o lado até ela. O que não cabe desce em pares; o que sobra sozinho usa a linha
toda. Texto mais alto que a coluna para na altura dela, com "Ler mais" (no celular, em 330 px). Sem texto, os blocos usam a largura
toda e o dono vê o convite para escrever.

## Conquistas que não aparecem
**As de sistema desligado** em `/admin/sistemas` (pedido do dono, 2026-12-30): cada tipo tem o seu (`sistemaDaConquista`) e volta sozinho
quando o sistema liga. Missões desligado esconde todas. Sempre fora: as de saldo e gasto (AP Coins, Rubis, vendas), porque não são públicos; as secretas; e as de coisas
do site antigo que não existem aqui (clãs, concurso de quartos, plantas, pets, ajuda e conjuntos do quarto)
(`TIPOS_OCULTOS` em `lib/perfil/conquistas.ts` e `is_secret`).

## Falta
Ninguém ganha conquistas novas desde 2026-11-14: contas novas ficam sem esse bloco até o sistema de conquistas voltar (tarefa à parte).
