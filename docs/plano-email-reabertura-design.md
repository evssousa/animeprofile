# Plano: design do e-mail de reabertura (temporário, 2026-12-13)

## Objetivo
Trocar o HTML "cru" do aviso de reabertura por um layout com a cara do site (faixa escura, vermelho da marca, painel escuro),
**sem mudar uma palavra do texto aprovado** ([email-reabertura.md](email-reabertura.md)).

## Contexto
- Hoje `textoAviso()` em `app/server/auth/aviso-contas.server.ts` monta `<p>`, `<ul>` e um botão. O dono recebeu o teste e achou "muito simples".
- Não existe outro modelo de e-mail em tabela no projeto; este é o primeiro.
- Imagem disponível: só `public/logo-192.png` (PNG 192×192, quadrado vermelho de cantos arredondados com o rosto branco) →
  `https://animeprofile.com.br/logo-192.png`. Não usar SVG, WebP nem `/icons/*` (são variações do mesmo ícone).
- Cores do site (`app/app.css`, tema claro): brand `#c2352b`, degradê `#c2352b → #a32b22`, night `#111111`, glow `#ff9a90`,
  ink `#1a1314`, ink-soft `#5f5354`, line `#e5dede`, sunken `#f3f0f0`, paper `#fcfafa`, brand-soft `#fbedec`.

## Arquivos afetados
- `app/server/auth/aviso-contas.server.ts` (só a montagem do `html`; `assunto`, `text`, `previa` e as constantes de texto ficam iguais)
- `tests/aviso-contas-db.test.ts` (o teste da linha 92 continua valendo; acrescentar 2 checagens, passo 5)
- `docs/email-reabertura.md` (uma linha: "layout em `plano-email-reabertura-design.md`")

## Direção visual
Uma "página do site" em miniatura: faixa escura no alto (como o topo/`PageHeader`) com logo e o título, um fio vermelho de 4 px
separando do corpo branco, os dois caminhos de entrada como cartões com barra vermelha à esquerda, botão vermelho largo, e
"O que tem para fazer agora" num **painel escuro** (como Figurinhas/Otaku TV no site). Nada de emoji, ícone decorativo ou imagem
além do logo. Hierarquia: 1) título na faixa escura, 2) botão "Entrar na minha conta", 3) painel escuro, 4) rodapé cinza.

## Estrutura (de cima para baixo)

Tudo em tabelas `role="presentation" cellpadding="0" cellspacing="0" border="0"`, CSS inline, fonte
`font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif` em todo `<td>` com texto (sem fonte externa).
Largura: tabela interna `width="100%" style="max-width:600px"` + tabela fantasma do Outlook (`<!--[if mso]><table width="600">…<![endif]-->`).
Padding lateral de **24 px** em todos os blocos (cabe em 390 px sem media query: 390 − 2×12 de calha − 2×24 = 318 px de texto).

| # | Bloco | Fundo | Conteúdo e medidas |
|---|---|---|---|
| 0 | Documento | `#f3f0f0` no `<body>` e na tabela externa (`bgcolor` + `style`) | `<!doctype html>`, `<html lang="pt-BR">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width,initial-scale=1">`, `<meta name="color-scheme" content="light">`, `<meta name="supported-color-schemes" content="light">`, `<title>` = assunto. Calha externa: `padding:24px 12px`. |
| 1 | Prévia oculta | — | `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">{previa}</div>` seguido de ~60× `&#847;&zwnj;&nbsp;` (para o Gmail não puxar o corpo para a prévia). |
| 2 | Faixa escura (topo) | `#111111`, `border-radius:16px 16px 0 0`, `padding:28px 24px 32px` | **Linha do logo:** `<img src="https://animeprofile.com.br/logo-192.png" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px">` + célula com "Anime **Profile**" 18px/1 700 `#ffffff`, "Profile" em `#ff9a90`; `padding-left:12px`, `vertical-align:middle`. **24 px** abaixo: "Olá, {nome}!" 15px/22px 700 `#ff9a90`. **8 px** abaixo: o assunto como título, "Sua conta no Anime Profile está de volta", 28px/34px 800 `#ffffff`, `letter-spacing:-0.5px`, `margin:0`. **14 px** abaixo: o parágrafo de abertura, 16px/26px `#d6cfd0`. |
| 3 | Fio da marca | `#c2352b` | Linha de `height:4px;font-size:0;line-height:0` (td vazio com `&nbsp;`). |
| 4 | Corpo: Como entrar | `#ffffff`, `padding:32px 24px 8px` | Título "Como entrar" 20px/26px 800 `#1a1314`, `margin:0 0 16px`. Dois **cartões** (um por caminho), 12 px entre eles: tabela com `bgcolor="#fcfafa"`, `border:1px solid #e5dede`, `border-left:4px solid #c2352b`, `border-radius:12px`, `padding:16px 18px`. Dentro: pergunta 16px/22px 700 `#1a1314` (`margin:0 0 4px`); resposta 15px/24px `#5f5354`. No 2º cartão, o trecho "Esqueceu sua senha? Criar ou redefinir" vira um **chip**: `<span style="background:#fbedec;color:#a32b22;font-weight:700;padding:1px 6px;border-radius:4px;white-space:nowrap">` (as aspas do texto ficam fora do chip). |
| 5 | Botão | `#ffffff`, `padding:20px 24px 32px` | Botão **largo** (100% da coluna; no celular vira alvo grande): `<table width="100%"><tr><td align="center" bgcolor="#c2352b" style="border-radius:12px;background:#c2352b;background-image:linear-gradient(135deg,#c2352b,#a32b22)">` com `<a href="{entrar}" style="display:block;padding:16px 24px;font-size:17px;line-height:22px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">Entrar na minha conta</a>`. O `bgcolor` garante o vermelho no Outlook (que ignora o degradê). |
| 6 | Painel escuro: O que tem para fazer agora | célula externa `#ffffff`, `padding:0 24px 32px`; painel `bgcolor="#111111"`, `border-radius:14px`, `padding:24px 20px 8px` | Título "O que tem para fazer agora" 20px/26px 800 `#ffffff`, `margin:0 0 8px`. Os 5 itens de `FAZER`, um por linha de tabela, `padding:14px 0`, separados por `border-top:1px solid #2a2a2a` (o 1º sem borda). Cada linha: célula do marcador `width="14" valign="top" style="padding-top:7px"` com um quadradinho `8×8` `bgcolor="#c2352b"` (td `font-size:0;line-height:0`), depois a célula de texto: nome 16px/22px 700 `#ffffff`; descrição 14px/22px `#bdb5b6` logo abaixo (`display:block`). Em "Quarto Otaku (novo)": nome "Quarto Otaku" + selo `<span style="background:#c2352b;color:#ffffff;font-size:11px;line-height:16px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:2px 7px;border-radius:999px;margin-left:6px;vertical-align:2px">novo</span>`. Sem os dois-pontos do texto puro (o nome em negrito já separa). |
| 7 | Ajuda e despedida | `#ffffff`, `padding:0 24px 32px`, `border-radius:0 0 16px 16px` | Parágrafo de ajuda 15px/24px `#5f5354`, link "animeprofile.com.br/contato" (`href` = `{contato}`) `color:#c2352b;font-weight:700;text-decoration:underline`. **20 px** abaixo: "Até já," 15px/24px `#1a1314` e "Equipe Anime Profile" 15px/24px 700 `#1a1314` (`<br>` entre eles). |
| 8 | Rodapé (fora do cartão) | `#f3f0f0`, `padding:20px 24px 8px`, `align="center"` | 12px/18px `#6e6263`: frase do "porque" + "Não quer receber avisos como este?" + link "Cancelar e-mails" (`color:#5f5354;text-decoration:underline`) + `<br>` + a frase de excluir a conta. Abaixo, 8 px: "animeprofile.com.br" 12px 700 `#8a7d7e`, link para `SITE.url`, sem sublinhado. |

Só as frases do texto aprovado aparecem; os únicos acréscimos visuais são o nome do site no topo, o selo "novo" (já está no texto
como "(novo)") e o endereço do site no rodapé.

## Modo escuro, imagens bloqueadas e clientes
- **Imagens bloqueadas:** o logo é o único `<img>`, tem `alt=""` (o nome "Anime Profile" está em texto ao lado) e
  `width`/`height` fixos, então nada se desloca. Nenhum texto depende de imagem; o botão é HTML.
- **Modo escuro:** `color-scheme: light` faz o Apple Mail mostrar como foi desenhado. Gmail/Outlook que invertem cores:
  as áreas escuras já são escuras (não mudam), o branco vira escuro e o texto vira claro; o vermelho e os textos brancos sobre
  `#111111`/`#c2352b` continuam legíveis. Não usar texto cinza-claro sobre fundo branco nem imagem com fundo branco.
- **Outlook (Windows):** ignora `border-radius`, `max-width` e degradê: por isso a tabela fantasma de 600 px e `bgcolor` em todo
  fundo. O clique do botão fica no texto (aceitável; não usar VML).
- **Tamanho:** o HTML fica por volta de 10 a 14 KB (Gmail corta acima de 102 KB). Não repetir estilos em excesso: montar com
  pequenas constantes de estilo no TypeScript.

## Passos
1. Em `aviso-contas.server.ts`, criar constantes de estilo (`FONTE`, cores em um objeto `C` com os hex acima) e funções pequenas
   locais: `cartao(pergunta, respostaHtml)`, `itemFazer(nome, desc, novo?)`, `botao(href, rotulo)`. Manter `escapar` para o nome.
2. Trocar a montagem de `html` pelo documento dos blocos 0 a 8, na ordem da tabela. `FAZER` ganha o "novo" como 3º campo opcional
   (`["Quarto Otaku", "decore…", true]`) e o texto puro continua escrevendo "Quarto Otaku (novo):" (ajustar o `map` do `text`
   para sair idêntico ao de hoje).
3. O chip do 2º cartão: montar a resposta como `O botão do Google não existe mais. Na tela de entrada, toque em "<span…>Esqueceu sua senha? Criar ou redefinir</span>", digite este e-mail e crie sua senha pelo link que vai chegar.`
   (texto igual ao aprovado; só a marcação muda).
4. Manter a string `Olá, ${escapar(nome)}!` contígua (o teste da linha 92 procura `Olá, &lt;b&gt;x&lt;/b&gt;!`).
5. Em `tests/aviso-contas-db.test.ts`, junto da linha 92: `html` contém `https://animeprofile.com.br/logo-192.png` e
   `role="presentation"`, e `html.length < 100_000`; `text` continua com "Quarto Otaku (novo):".
6. Typecheck, testes (rodar de `C:\` maiúsculo), `npm run build`, commit e push.
7. Depois do deploy: `/admin/emails` → "Enviar teste para mim" e conferir (ver abaixo). Atualizar `docs/email-reabertura.md` e o README.

## Riscos e cuidados
- **Não mexer em palavra nenhuma** do texto; comparar o `text` antes/depois (deve sair idêntico).
- `SITE.url` vem de `VITE_SITE_URL`; o logo deve usar `${SITE.url}/logo-192.png`, e em produção isso é `https://animeprofile.com.br`.
  Conferir: `curl -sI https://animeprofile.com.br/logo-192.png` → `200` e `content-type: image/png`.
- Nada de `<style>` no `<head>` com regras essenciais, `<link>` de fonte, SVG, WebP, `position`, `flex` ou `grid`.
- O `List-Unsubscribe` e o envio em lotes não mudam.

## Como verificar
- Testes e build verdes; `text` idêntico ao atual.
- Teste real em: **Gmail web**, **Gmail no celular (390 px, tema escuro)**, **Outlook web/Hotmail** e, se der, **Outlook no Windows**.
  Conferir: sem rolagem lateral no celular; título em até 3 linhas em 390 px; botão ocupa a largura toda; painel escuro com os 5
  itens e o selo "novo"; rodapé legível; com "mostrar imagens" desligado o topo continua com "Anime Profile" e nada se desloca;
  no tema escuro nenhum texto some.
- Prévia na caixa de entrada mostra só "Suas moedas e figurinhas estão guardadas. Veja como entrar."

## Perguntas em aberto
Nenhuma que bloqueie. Se o dono quiser algo além do logo (ex.: uma faixa com figurinhas ou o boneco do Quarto), seria preciso
exportar um PNG novo para `public/email/` (~600×200, < 60 KB): fica para uma segunda versão.
