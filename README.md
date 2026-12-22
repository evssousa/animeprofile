<div align="center">

<img src="public/logo-192.png" width="96" alt="Logo do Anime Profile" />

# Anime Profile

**Rede social otaku brasileira: perfil, coleção de figurinhas, quarto em 3D, notícias e comunidade.**

Notícias de animes escritas automaticamente, a temporada e o calendário de episódios, um perfil que
se personaliza, figurinhas para colecionar, missões, ranking e um quarto otaku em 3D para visitar
os amigos.

[**animeprofile.com.br**](https://animeprofile.com.br)

</div>

> [!IMPORTANT]
> **Todos os direitos reservados.**
> O código está público apenas para leitura. Não é um projeto open source:
> não é permitido copiar, redistribuir, publicar outra versão do site nem reaproveitar o código, o
> visual ou os textos, no todo ou em parte. Veja [LICENSE](LICENSE).

![Página inicial do Anime Profile](docs/screenshots/home.webp)

## O que é

O Anime Profile é uma comunidade brasileira para quem gosta de anime. Quem só visita encontra
notícias, a temporada, o calendário, fichas de animes e personagens, quizzes e a Otaku TV. Quem cria
uma conta ganha um perfil público, escreve no blog, comenta, segue outras pessoas e entra num jogo
leve de coleção: check-in diário, pacotes de figurinhas, moedas, loja de personalização, missões,
níveis e ranking.

## A proposta

O site nasceu numa plataforma de criação com IA, presa a serviços pagos à parte. Esta versão foi
**refeita do zero** em código próprio, numa hospedagem única, sem perder ninguém: as contas, as senhas,
as coleções, os saldos e as matérias dos usuários foram importados do banco antigo, e o domínio mudou
de casa sem sair do ar.

A ideia é ser um lugar para **voltar todo dia**, não só para ler uma notícia: o check-in, as missões e
as visitas ao quarto dos amigos dão motivo para isso. As notícias trazem as pessoas pelo Google; a
comunidade faz elas ficarem. A receita vem de anúncios e de matérias patrocinadas.

### Destaques

- **Notícias por IA, com checagem** — um robô lê fontes do mundo dos animes, escreve em português
  com o Gemini e passa por regras objetivas de qualidade antes de publicar.
- **Animes de verdade** — temporada, "no ar hoje", Top 10, calendário de episódios, fichas de animes
  e personagens (dados do AniList) e aberturas e encerramentos na Otaku TV (AnimeThemes). Quem segue
  um anime recebe aviso de episódio novo.
- **Economia sem erro** — check-in com sequência e baú, pacotes de figurinhas, AP Coins, loja de
  molduras, cores e emblemas, missões diárias e semanais, níveis e ranking. Toda conta é feita no
  servidor, dentro de transações, e testada com banco de verdade.
- **Quarto Otaku em 3D** — um quarto em voxel com avatar personalizável (three.js), móveis comprados
  na loja, visitas e interações entre os bonecos dos amigos, no espírito do Buddypoke do Orkut.
- **Comunidade** — perfis públicos, blog dos usuários com editor visual e moderação, comentários,
  seguir e amizades, bloqueio e privacidade.
- **Anuncie** — página com preços e regras e matérias patrocinadas pagas por Pix ou cartão (Mercado
  Pago), com aprovação, selo de publicidade e destaques pagos.
- **Painel `/admin` com interruptores** — cada sistema (quiz, blog, figurinhas, quarto, missões...)
  tem dois interruptores, "para mim" e "para todos": um recurso novo é testado em produção pelo dono
  antes de abrir ao público.
- **App instalável** — PWA com página offline, Google Analytics só com consentimento (LGPD) e
  AdSense com Modo de Consentimento v2.

## Telas

| Matéria | Celular |
|---|---|
| ![Página de matéria](docs/screenshots/materia.webp) | ![Página inicial no celular](docs/screenshots/celular.webp) |

| Figurinhas | Animes no ar hoje | Otaku TV |
|---|---|---|
| ![Sorteio e coleção de figurinhas](docs/screenshots/figurinhas.webp) | ![Animes da temporada e no ar hoje](docs/screenshots/animes.webp) | ![Otaku TV](docs/screenshots/otaku-tv.webp) |

<sub>Capturas do site no ar, sem login, em dezembro de 2026.</sub>

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, React Router 8 (modo framework, SSR), Tailwind CSS 4, TypeScript |
| 3D | three.js com React Three Fiber |
| Editor de texto | TipTap (o mesmo do site antigo: os textos importados abrem sem conversão) |
| Servidor | Node.js, Express 5 |
| Banco | MariaDB (`mysql2`), migrations SQL versionadas e aplicadas no início do app |
| Dados | AniList, AnimeThemes, Google Gemini |
| Pagamentos | Mercado Pago (Checkout Pro) |
| Testes | Vitest, com banco descartável para a economia e a coleção |
| Hospedagem | VPS própria com Coolify (Docker), deploy automático a cada push |

## Decisões técnicas

O registro completo está em [`docs/decisoes.md`](docs/decisoes.md). Alguns exemplos:

- **Migração sem perder ninguém.** As senhas do sistema antigo continuam valendo: o login reconhece o
  formato antigo e troca pelo novo no primeiro acesso.
- **Dinheiro de mentira tratado como dinheiro de verdade.** Todo saldo, pacote e prêmio passa por uma
  porta única: transação, trava, chave contra repetição e extrato de cada movimento. Tetos diários e
  semanais impedem que as missões inflem a economia.
- **Recurso novo nasce desligado.** Os interruptores por sistema deixam o dono usar o recurso no site
  real antes de abrir, sem ramo separado nem ambiente de teste.
- **Tempo real sem conexão permanente.** Avisos são consultados a cada minuto, só com a aba visível, e
  o chat pede só o que chegou depois da última mensagem: simples, barato e sem servidor de WebSocket.

## Documentação

A pasta [`docs/`](docs/README.md) tem o status do projeto, a arquitetura, o banco de dados, o design
e o plano de cada recurso: [arquitetura](docs/arquitetura.md) · [banco de dados](docs/banco-de-dados.md) ·
[design](docs/design.md) · [deploy](docs/deploy-vps.md) · [decisões](docs/decisoes.md)

## Licença

© 2026 Anime Profile. **Todos os direitos reservados.** Este repositório é público só para leitura.
Nenhuma licença de uso, cópia, modificação ou distribuição é concedida. Nomes e imagens de animes e
personagens pertencem aos seus donos. Detalhes em [LICENSE](LICENSE).
