# Ciclo das figurinhas: pacote diário e venda de repetidas

Status: **proposta, esperando o "sim" do dono** (pedido em 2026-12-26). Nada implementado.

Objetivo do dono: abrir pelo menos 3 figurinhas por dia e poder vendê-las por AP Coins para comprar mais pacotes, num ciclo sem fim.

## Hoje (produção, 2026-12-26)
- Comum+ custa 1.000 AP por 6 figurinhas. Só com check-in (60 a 350 AP por dia, conforme a sequência) dá um pacote a cada 4 dias, cerca de 1,7 figurinha por dia.
- Repetida só vira fragmento, que serve para evoluir. São cerca de 16 mil cópias repetidas e 8 mil fragmentos parados nas contas.

## Proposta
1. **Pacote do dia**: 3 figurinhas grátis por dia para quem tem conta, sem acumular, virando ao meio-dia junto com o check-in. Mesmas chances do Comum+, sem chance de dourado.
2. **Vender repetidas**: comum 20, rara 60, épica 200, lendária 800 AP. Só repetidas: a última cópia nunca sai. Cada venda gasta 1 cópia e 1 fragmento, então a pessoa escolhe entre vender e evoluir.
3. **Onde vender**: no fim da abertura do pacote ("Vender as repetidas por X AP"), na figurinha ampliada e em "Vender todas as repetidas", com escolha das raridades. Confirmação mostrando quanto recebe.
4. Valores em `economy_config` (editáveis no painel); tudo dentro de `operacao` (chave única, carteira travada, extrato).

## Por que esses preços
Vender um pacote inteiro devolve sempre menos do que ele custou: Comum+ 41%, Rara+ 26%, Épica+ 20%, Lendária 16%, Álbum 17%. Se devolvesse 100% ou mais, daria para fabricar moeda sem limite.
O ciclo não para porque o pacote do dia e o check-in repõem o que falta.

Simulação de 1 ano (300 jogadores por caso, catálogo de 224 figurinhas, sequência de check-in sem falhar, vende toda repetida; sem contar missões únicas, prêmios de nível e de álbum):

| Jogador | Hoje (1º mês) | Proposta (1º mês) | Proposta (12º mês) |
|---|---|---|---|
| Só check-in | 1,7 por dia | 5,0 | 7,1 |
| Check-in e metade das missões | 2,1 | 5,5 | 7,8 |
| Tudo | 2,7 | 6,2 | 8,8 |

Com 30/80/250/1.000 o Comum+ devolve 53% e o 12º mês vai de 8,9 a 11 por dia, mas a coleção enche antes (40% a 64% das pessoas em um ano, contra 20% a 44%).

## Cuidados
- As repetidas que já existem valeriam cerca de 546 mil AP, espalhadas em 20 contas (as cinco maiores somam 428 mil). Efeito único.
- Todos os álbuns têm as quatro raridades, menos Pokémon (só comum e rara): nenhum pacote de álbum devolve mais que 17%. Álbum novo só com lendárias passaria do limite; o painel deve avisar.
- Coleção cheia: tudo vira repetida e o ciclo segue, mas a novidade depende de álbuns novos.
- Quem já evoluiu tem mais cópias do que fragmentos: vende até o menor dos dois.

## Fatias
1. Migration (chaves de preço, tipo `diario`), servidor e testes. 2. Pacote do dia na tela, com contagem até o próximo. 3. Venda nas três telas. 4. Textos de "como funciona" e dúvidas da home.
