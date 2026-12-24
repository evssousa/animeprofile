# Documentação e plano do Anime Profile

Site principal, com contas. **Leia só este arquivo ao começar:** ele diz o que falta. O que já foi feito está em
[historico.md](historico.md) (só consulta) e o porquê das escolhas em [decisoes.md](decisoes.md).

## Status

**Versão 1: 5 de 8 metas prontas.** Previsão: 10/01/2027.

| Meta da versão 1 | Status |
|---|---|
| Notícias, artigos, animes, Otaku TV e robô no ar | ✅ |
| Contas: login, cadastro novo e perfil | ✅ |
| Economia: check-in, figurinhas, loja, missões e ranking | ✅ |
| Quarto Otaku, amigos e comentários | ✅ |
| Anuncie com pagamento, Instagram e vídeos | ✅ |
| Visual igual ao do site antigo, nas páginas do site | 🔄 falta fechar perfil, check-in e institucionais |
| Visual igual ao do site antigo, no painel | ⏳ |
| Conferência final no celular e no computador | ⏳ |

Legenda: ✅ feito · 🔄 em andamento · ⏳ falta

**Abertos para todos (conferido em 2026-12-24):** Figurinhas, Quarto Otaku, Missões, Ranking, Seguir e amigos, Check-in, Meu Perfil,
Cadastro, Loja, Comentários, Otaku TV, Favoritar animes, Anuncie, Reportar.
**Fechados:** Salvos, Quiz, Blog, Feed, Mensagens, Premium, Indicações. Salvos, Quiz e Blog não abrem agora (decisão do dono, 2026-12-24).

## Próximos passos

1. Visual, fatia 10 (perfil e notificações; `/salvos` pronto, mas fechado): no ar em 2026-12-24 (d924b76); ajustar pelo retorno do dono ([plano](plano-paridade-lovable.md)) (P)
2. Visual, fatia 11 (check-in): no ar em 2026-12-24; ajustar pelo retorno do dono (P)
3. Visual, fatia 13 (institucionais, contas e 404): no ar em 2026-12-24; ajustar pelo retorno do dono (P)
4. Visual, fatia 14 (painel: estrutura e componentes): no ar em 2026-12-24; ajustar pelo retorno do dono (P)
5. Visual, fatia 15 (painel: telas): no ar em 2026-12-24; ajustar pelo retorno do dono (P)
6. Visual, fatia 16: atualizar o [design.md](design.md), com alturas e alvos de toque no celular (P)
7. Conferência final: páginas principais em 390 e 1440 px, claro e escuro (P)

## Pendências suas

- **Fatia 10 do visual:** no ar desde 2026-12-24; olhar o seu perfil e `/notificacoes` no celular e no computador e dizer "ok" ou o que ajustar.
- **Fatia 11 do visual:** olhar `/check-in` no celular e no computador e dizer "ok" ou o que ajustar.
- **Fatia 13 do visual:** olhar `/contato`, `/como-instalar`, `/sobre`, `/login` e um endereço que não existe, e dizer "ok" ou o que ajustar.
- **Fatias 14 e 15 do visual (painel):** olhar o `/admin` e as telas que você mais usa, no celular e no computador, e dizer "ok" ou o que ajustar.
- **Destaques pagos, teste de R$ 1:** opcional, só antes de começar a vender os destaques. Roteiro em [historico.md](historico.md).

## Depois da versão 1

Congelado: só entra em Próximos passos quando as 8 metas estiverem prontas, ou se o dono trocar por algo da lista acima.

- Abrir Salvos, Quiz e Blog. Antes do Blog: visual dele (fatia 12) e as 3 imagens quebradas em posts da comunidade.
- Outros sistemas fechados: Feed, Mensagens, Premium com Rubis, Indicações.
- Loja de personalização: capas, efeito do nome, aura, fundo e outros ([plano](plano-loja-personalizacao.md), a partir da fatia 10).
- Entrar com Google e Turnstile no cadastro.
- Quarto Otaku: mural de recados e roupas do boneco na loja.
- Ranking com setas de subiu e desceu e prêmio semanal. Meta semanal no check-in.
- Avisos no celular (push). Imagem do personagem na página do anime.

## Regra das missões (permanente)

Recurso novo pede missão nova ([plano-missoes.md](plano-missoes.md)): uma linha em `EVENTOS` (`app/lib/missoes/eventos.ts`);
`registrarEvento(userId, "<tipo>", { ref })` no servidor depois do sucesso; a missão entra por migration (`INSERT IGNORE INTO missions`, com
`is_active = 0` se o sistema estiver fechado) ou em `/admin/missoes`; conferir o orçamento (tetos diário e semanal, nunca Rubis).

## Documentos

**Uso no dia a dia:** [arquitetura](arquitetura.md) · [banco de dados](banco-de-dados.md) · [design](design.md) · [deploy na VPS](deploy-vps.md) ·
[endereços](enderecos.md) · [Instagram e vídeos](redes-e-videos.md) · [AdSense](adsense.md)

**Ligados ao que falta:** [visual do site antigo](plano-paridade-lovable.md)

**Planos já executados (consulta), por assunto:**

- Contas e perfil: [login](plano-contas-login.md) · [importação](plano-contas-fase2.md) · [abertura](plano-fechar-menus-e-abrir-usuarios.md) ·
  [cadastro](plano-cadastro.md) · [Meu perfil](plano-meu-perfil.md) · [Editar perfil](plano-editar-perfil.md) ·
  [e-mail de reabertura](email-reabertura.md) · [layout do e-mail](plano-email-reabertura-design.md)
- Economia: [etapa 2](plano-economia-etapa2.md) · [check-in v2](plano-checkin-v2.md) · [AP Coins e loja](plano-loja-coins.md) ·
  [personalização](plano-loja-personalizacao.md) · [missões](plano-missoes.md) · [ranking](plano-ranking.md) · [Rubis em AP](plano-rubis-em-ap.md)
- Quarto Otaku: [base](plano-quarto-otaku.md) · [visual do QG](plano-quarto-visual-qg.md) · [voxel chibi](plano-quarto-voxel-chibi.md) ·
  [social](plano-quarto-otaku-social.md) · [laços e loja](plano-quarto-lacos-loja.md) · [amizades](plano-quarto-amizades-retorno.md)
- Conteúdo: [quiz, blog e figurinhas](plano-quiz-blog-figurinhas.md) · [blog dos usuários](plano-blog-usuarios.md) ·
  [comentários](plano-comentarios-materias.md) · [robô de notícias](plano-robo-noticias.md) · [Otaku TV](plano-otaku-tv.md) ·
  [favoritar animes](plano-animes-favoritos-seguir.md)
- Menus e navegação: [menu lateral](plano-sidebar-esquerda.md) · [barras laterais](plano-sidebars.md) · [topo](plano-navbar.md) ·
  [menus de quem entrou](plano-menus-logado.md) · [design dos menus](plano-design-menus.md) · [celular](plano-navegacao-celular.md)
- Painel: [telas](plano-telas-painel.md) · [visitas](plano-painel-visitas.md) · [sistemas](plano-sistemas-interruptores.md) ·
  [molduras, emblemas e receita](plano-painel-molduras-emblemas-receita.md)
- Publicidade: [Anuncie](plano-anuncie.md) · [editor do cliente](plano-editor-patrocinado.md) · [destaques pagos](plano-extras-patrocinado.md)
- Infraestrutura: [Google Analytics](plano-google-analytics.md) · [VPS](plano-vps.md) · [virada](plano-virada-parcial.md) ·
  [avisos da virada](avisos-virada.md) · [inventário do site antigo](inventario.md) · [deploy antigo](deploy-hostinger.md)

## Como atualizar este arquivo

- **Terminou uma tarefa:** apague a linha de Próximos passos, marque a meta no Status e escreva 1 ou 2 linhas no topo de
  [historico.md](historico.md). Não deixe tarefa pronta, nem relato do que foi feito, em Próximos passos.
- **Ideia nova:** vai para "Depois da versão 1", em uma linha. Não vira próximo passo nem plano enquanto a versão 1 não fechar.
- **Erro no ar ou pedido urgente do dono:** pode passar na frente.
- **Pendências suas:** só o que depende do dono e ainda vale. Pergunta com resposta recomendada segue a recomendada e não vira pendência.
- **Limites:** até 8 próximos passos, até 6 pendências, uma ou duas linhas cada. Detalhe vai no documento da área.
