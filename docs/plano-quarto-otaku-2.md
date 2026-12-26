# Quarto Otaku 2: visual novo e muito mais itens

Pedido do dono em 2026-12-25: aplicar o visual do protótipo e ampliar o quarto (móveis, cores, roupas, cabelos, rosto, acessórios,
itens de época, estilos de quarto e quarto maior), o bastante para não precisar criar mais por um bom tempo.

## Regras

- Ninguém perde nada: quartos, cores, tamanhos (8, 10 e 12) e roupas de hoje continuam valendo e grátis como estão.
- Item de época só é vendido na época; quem comprou fica com ele e usa o ano todo.
- Tudo com AP Coins. Rosto, pele e cor do cabelo são grátis.
- Temas genéricos: nada de personagem, marca ou logotipo (o repositório é público).
- Os itens entram na produção sozinhos: o servidor confere o kit ao subir e insere o que falta, já com a miniatura
  (`public/mundo/itens/<slug>.webp`, gerada por `scripts/quarto/`). Não depende do painel.

## Fatias

| # | O que | Status |
|---|---|---|
| 1 | Visual do protótipo nas 5 telas (Início, Decorar, Avatar, Visitar e a visita); foto do quarto com o boneco; "Em alta" cai para os mais novos | ✅ 25/12 |
| 2 | Base: `season` no item, tabela de estilos comprados, cor livre nos móveis, roupas à venda, kit que entra sozinho | ✅ 25/12 |
| 3 | Móveis novos e mascotes (154, 56 deles de época) | ✅ 25/12 |
| 4 | Cabelos, roupas, acessórios, olhos, bocas, marcas do rosto e mechas | ✅ 25/12 |
| 5 | Pisos, papéis de parede, clima, quarto de 14 e 16, temas prontos | ✅ 25/12 |
| 6 | Itens de época (93, em 12 épocas) | ✅ 25/12 |

## Épocas (`app/lib/mundo/epocas.ts`, horário de Brasília)

Natal 01/12 a 06/01 · Ano Novo 20/12 a 15/01 · Carnaval (10 dias antes até a quarta de cinzas) · Dia dos Namorados 07/02 a 15/02 e
01/06 a 14/06 · Sakura 20/03 a 20/04 · Páscoa (14 dias antes até o dia seguinte) · Orgulho Nerd 18/05 a 31/05 · Festa Junina 01/06 a 30/06 ·
Tanabata 01/07 a 15/07 · Tsukimi (lua cheia) 10/09 a 30/09 · Dia das Crianças 05/10 a 14/10 · Halloween 15/10 a 02/11.

## Preços

Pequenos 25 a 150 · móveis 150 a 700 · roupas 60 a 350 · pisos e papéis 150 a 400 · clima 300 a 500 · quarto 14: 800 · quarto 16: 1.800 ·
tema pronto: soma dos itens com 25% de desconto.
