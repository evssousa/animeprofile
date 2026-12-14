# E-mail de reabertura aos cadastrados (fatia 11)

**Status:** texto aprovado pelo dono em 2026-12-13; envio pronto no código, ainda não começado. O texto que sai está em
`app/server/auth/aviso-contas.server.ts` (mudou aqui, mude lá). Layout em [plano-email-reabertura-design.md](plano-email-reabertura-design.md).

## Texto

**Assunto:** Sua conta no Anime Profile está de volta

**Prévia (linha que aparece ao lado do assunto):** Suas moedas e figurinhas estão guardadas. Veja como entrar.

---

Olá, {nome}!

O Anime Profile mudou de casa e está de cara nova. Sua conta continua lá, com o seu perfil, suas AP Coins e suas figurinhas.

**Como entrar**

- **Você entrava com e-mail e senha?** Use a mesma senha.
- **Você entrava com o Google, ou esqueceu a senha?** O botão do Google não existe mais. Na tela de entrada, toque em "Esqueceu sua senha? Criar ou redefinir", digite este e-mail e crie sua senha pelo link que vai chegar.

[ Entrar na minha conta ] → https://animeprofile.com.br/login

**O que tem para fazer agora**

- **Check-in diário:** AP Coins todo dia, com prêmio que cresce até o dia 30.
- **Figurinhas:** abra pacotes e complete álbuns de anime.
- **Missões:** tarefas diárias e semanais que pagam AP Coins e XP.
- **Loja:** molduras, cores de nome e emblemas para o seu perfil.
- **Quarto Otaku (novo):** decore seu canto, monte seu boneco, siga a galera e interaja com os quartos deles.

Se algo da sua conta estiver diferente do que você lembra, ou se não conseguir entrar, fale com a gente: https://animeprofile.com.br/contato

Até já,
Equipe Anime Profile

---

*Você está recebendo este e-mail porque tem uma conta no Anime Profile. Não quer receber avisos como este? [Cancelar e-mails]({link_de_descadastro}). Para excluir a conta, entre e vá em Configurações → Privacidade.*

## Como enviar

1. Em `/admin/users`, pôr o login em **"Todos"**.
2. Conferir o limite diário de envio no Zoho (171 e-mails, mais os links de senha que as pessoas vão pedir).
3. Em `/admin/emails`, **"Enviar teste para mim"** e conferir como chegou (inclusive o spam).
4. Ainda em `/admin/emails`, **"Começar envio"**.

A tarefa `aviso-contas` manda 20 a cada 10 minutos, só para conta ativa com e-mail confirmado ou do Google, sem pedido de exclusão
nem descadastro, uma vez por pessoa. Três falhas seguidas pausam o envio e o motivo aparece na tela; cada endereço é tentado até 3
vezes. Quando não falta ninguém, ela se desliga.
