# Quarto Otaku: laços e loja de móveis

Criado em 2026-12-11 (pedido do dono). Status: **feito e no ar atrás do sistema "quarto" ("Para mim")**, falta o ok do dono.

## Por quê

O dono pediu duas coisas:

1. **Os objetos devem ter um valor em coins**, para serem comprados ou vendidos. Para personalizar o quarto, é preciso comprar.
2. **As interações precisam de uma finalidade**: um motivo para fazê-las e para voltar a fazê-las.

## 1. Loja de móveis

- **O que já existia:**
  - `world_items` com preço (`price`, `currency = 'coins'`);
  - `world_inventory` com quantidade;
  - o kit inicial (`starter = 1`), grátis e sem limite.
  - Faltava comprar: o editor só dizia "Itens novos chegam com a loja, em breve".
- **Onde fica:** na gaveta do editor (`/quarto/decorar`), com as abas **Meus itens | Loja** e o saldo de AP no topo.
  - Na Loja, tocar num móvel mostra o preço e o botão "Comprar por X AP" (ou "Faltam N AP").
  - Em Meus itens, com um móvel comprado na mão, aparece "Vender por Y".
  - Comprar e vender pedem confirmação.
- **O que vai à venda:** móveis `active`, fora do kit inicial, com preço maior que 0 em AP Coins. Os preços e o que é kit inicial
  se mudam em `/admin/quarto`, sem código. Hoje são 13 grátis e 16 à venda, de 90 a 700 AP.
- **Comprar:** passa pela porta única da carteira (`operacao`, chave `quarto:compra:<user>:<pedido>`). Repetir o pedido não
  cobra de novo. O preço vem do banco, e se ele mudou entre a tela e o clique, a compra é recusada. São no máximo 20 cópias
  por móvel. Missões `comprar_movel` contam cada móvel diferente (`ref_sempre`), então comprar e vender o mesmo não conta duas vezes.
- **Vender:** paga metade do preço atual. Só vende uma cópia que está fora do quarto **salvo**. O valor entra por
  `ctx.devolver` (novo na carteira): volta ao saldo **sem contar como ganho** (pódio e totais da semana e do mês), para que
  comprar e vender não sirva para subir no ranking.
- Arquivos:
  - `app/server/mundo/loja-quarto.server.ts`;
  - intents `comprar`/`vender` em `routes/quarto-decorar.tsx`;
  - gaveta em `EditorLugar.tsx`.

## 2. Laços (o motivo para interagir e voltar)

Cada dupla que interage tem um **laço**, guardado em `room_bonds` (migration 053):

| Nível | Pontos | Libera | Prêmio (AP para cada um, uma vez) |
|---|---|---|---|
| Conhecidos | 0 | oi, abraço, toca aqui, cutucar, reverência | - |
| Colegas | 5 | dançar juntos | 5 |
| Amigos | 15 | pose de batalha | 15 |
| Melhores amigos | 35 | coração | 30 |
| Nakama | 70 | - | 60 |

- **Pontos:** cada interação vale 1 ponto, e **retribuir vale 2**. Retribuir é mandar para quem te mandou algo nas últimas
  24 h, depois da sua última interação com essa pessoa. Com o limite de 3 interações por pessoa por dia, chegar a Nakama leva umas duas semanas.
- **Prêmio por nível:** sai para os dois, com aviso no sino. Há um teto de 100 AP de laços por semana por pessoa; acima disso, o laço
  sobe sem pagar AP, o que evita "fazenda" com contas falsas. O evento `subir_laco` alimenta a missão "Suba 3 laços de nível".
- **Sequência de dias:** cresce só quando **os dois** interagem no mesmo dia (dia de Brasília). Ela fica em risco quando
  fechou ontem e alguém ainda não veio hoje.
  - O hub mostra "sequência acaba hoje", põe os laços em risco no topo e destaca o botão de quem precisa agir.
  - A janela diz de quem é a vez.
  - Esse é o gancho para voltar todo dia.
- **Interações travadas:** aparecem com cadeado e o nome do nível. Tocar mostra a **prévia** da cena, mas não envia.
- **Onde aparece:**
  - hub `/quarto`: "Seus laços" (no lugar de "Amigos do quarto") e o número "sequências acabam hoje";
  - janela de interação: barra do laço, chama da sequência e faixa "O laço subiu para X";
  - "Como funciona", com 4 passos.
- Arquivos:
  - `app/lib/mundo/lacos.ts` (regras puras);
  - `interacoes.server.ts` (`enviarInteracao` atualiza o laço na mesma transação, `lacoCom`, `meusLacos`);
  - `components/mundo/social/Laco.tsx`;
  - `GET /api/eu/quarto?laco=<@>`.

## Migration 053

- Tabela `room_bonds`.
- Missões únicas:
  - `u_movel_1` (30 AP);
  - `u_movel_5` (80 AP);
  - `u_laco_3` (60 AP).
- As diárias já estão no teto de 150 AP/dia, então nenhuma diária nova.

## Também nesta rodada (correções pedidas)

- **Girar e guardar uma peça já colocada.** Ao apertar o mouse, a peça vira o fantasma do arrasto. O clique do soltar caía no chão, que tirava a seleção.
  Agora o chão ignora o clique de um gesto que começou numa peça. Conferido no navegador: com o código antigo, o "Girar" sumia, e com o novo, ele fica e funciona.
- **Foto do quarto.** Antes, a foto esperava 5 s depois de salvar e quem saía antes ficava sem ela. Agora:
  - a foto sai 300 ms depois de salvar;
  - é tirada ao abrir o editor quando o quarto tem peças e ainda não tem foto;
  - uma falha aparece como aviso.

## Ideias para depois (não feitas)

- "Mais queridos da semana" na vitrine (quem mais recebeu interações).
- Interações exclusivas de Nakama (ex.: kamehameha), se o dono aprovar.
- Aviso no sino de manhã quando uma sequência está em risco (precisa de cron).
