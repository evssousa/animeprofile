# E-mail de reabertura aos cadastrados (fatia 11)

**Status:** rascunho de 2026-12-13, aguardando o dono aprovar. Nada foi enviado.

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

## Antes de enviar

1. O dono aprova o texto.
2. Criar a tarefa `aviso-contas` (lotes de 20 a cada 10 min, sem repetir, só e-mail confirmado ou com Google, com descadastro):
   [plano](plano-fechar-menus-e-abrir-usuarios.md), fatia 11.
3. Conferir o limite diário de envio do Zoho (171 e-mails, mais os links de senha que as pessoas vão pedir).
4. Testar o envio e o "Criar ou redefinir" com uma conta de teste.
5. Pôr o login em "Todos" em `/admin/users`: sem isso o link de senha não é enviado.
