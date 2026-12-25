# Rubis em AP Coins enquanto o Premium está desligado

Feito em 2026-12-17, a pedido do dono: "O que tiver como Rubi deve ser convertido para Coins e só volta a ser Rubi quando o
Premium for ativado. Ser Premium também precisa do sistema Premium ativado."

## Regra

- **A chave é o sistema "premium"** em `/admin/sistemas`. Para uma conta, vale `abertoParaConta` (Para todos, ou Para mim na
  conta do dono). Para o público (selo no perfil), só "Para todos". Código: `app/server/economia/premium.server.ts`.
- **Premium desligado = ninguém é Premium:** sem multiplicador de AP no check-in, sem saves extras do plano nem o save dos dias
  7/14/21, sem desconto na Loja e sem o selo "Premium" no perfil. O `premium_plan`/`premium_until` continuam no banco: a
  carteira chega "sem plano" só na memória (`operacao` em `carteira.server.ts`, `semPlano`), nada é regravado.
- **Rubis viram AP (só preço e prêmio; nenhum saldo é convertido):**
  - Pacotes especiais de figurinhas (5 com rara, 5 com épica, 1 rara+ do álbum): a aba "Rubis" vira "Especiais", com preço em AP.
  - Save de sequência: comprado com AP.
  - Prêmio de nível com Rubis: chega em AP (hoje nenhum nível dá Rubis).
  - Itens da Loja em Rubis (cores e emblemas especiais, molduras): passam a ser vendidos em AP.
  - Móveis do quarto: a loja do quarto só vende em AP e hoje não há móvel em Rubis; se houver no futuro, usar a taxa "outros".
- **Os saldos de Rubis** (852 Rubis em 28 contas, importados do site antigo) ficam guardados e escondidos (o topo e a faixa do
  perfil já só mostram Rubis com o Premium aberto). Religar o Premium devolve tudo em Rubis, como antes.
- Regras puras em `app/lib/economia/rubis.ts` (`emAp`, `itemEmAp`).

## Taxas (Custos, grupo "Rubis em AP (Premium desligado)", migration 065)

Os preços em Rubis do site antigo seguem escalas diferentes por tipo, então há uma taxa por tipo, escolhida para ficar perto
dos itens parecidos que já custam AP:

| Chave | 1 Rubi = | Exemplo |
|---|---|---|
| `rubi.ap_pacotes` | 1.000 AP | save → 1.000 e Rubis dos prêmios de nível (os pacotes em Rubis saíram de venda em 2026-12-24, migration 068: todos custam AP, mesmo com o Premium ligado) |
| `rubi.ap_moldura` | 3.000 AP | moldura de 4 a 13 Rubis → 12.000 a 39.000 AP (as de AP custam 15.000 a 37.500) |
| `rubi.ap_cor` | 50 AP | cor de 30 a 60 Rubis → 1.500 a 3.000 AP (as especiais de AP custam 1.500 a 2.500) |
| `rubi.ap_emblema` | 75 AP | emblema de 20 a 60 Rubis → 1.500 a 4.500 AP |
| `rubi.ap_outros` | 50 AP | demais itens e móveis |

## Fora do escopo

- Termos de Uso, Privacidade e "Sobre" continuam falando de Rubis e do Rubi Premium (texto jurídico/institucional: só com
  decisão do dono).
- A venda de itens em Rubis com o Premium ligado continua como antes (a Loja não vende em Rubis; ver plano-loja-coins.md).
