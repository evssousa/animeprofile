# Textos para publicar na abertura das Mensagens

Prontos, **ainda não publicados**. Entram no mesmo envio que liga o interruptor "Para todos" (fatia 8 do [plano](plano-mensagens.md)).
Nesse envio, atualizar também o campo `updated` das páginas mudadas.

## Privacidade (`app/content/paginas/legal-privacidade.md`)

Depois do item 2.3, item novo:

> ### 2.3.1 Mensagens entre membros
>
> Só as duas pessoas da conversa veem as mensagens. Elas ficam guardadas no nosso banco e **não têm criptografia de ponta a ponta**. A equipe não
> tem tela para abrir conversas: lê apenas a cópia das últimas 20 mensagens de uma conversa quando alguém dela denuncia a outra pessoa, e o que uma ordem legal exigir.
> Cada leitura de trecho denunciado fica registrada. Você apaga uma mensagem sua para os dois, ou uma conversa só para você. Em
> [Editar perfil → Privacidade](/configuracoes?aba=privacidade) você escolhe quem pode começar uma conversa; por padrão, só amigos.

Ainda no 2.3.1, parágrafo sobre os GIFs:

> A busca de GIFs é do Klipy. Quando você abre essa busca ou vê um GIF, o seu navegador fala direto com o Klipy, que recebe o seu endereço IP, o
> que você digitou na busca e um número sorteado no seu aparelho. Nada da sua conta vai junto.

No item 7, três linhas na tabela de retenção:

> | Mensagens | Até você apagar ou excluir a conta | Execução de contrato |
> | Pedido de conversa sem resposta ou recusado | 30 dias | Legítimo interesse |
> | Cópia de conversa denunciada | 6 meses depois de a denúncia ser encerrada | Defesa em processo |

## Proteção a menores (`app/content/paginas/legal-menores.md`)

No item 4, parágrafo novo:

> Nas mensagens, por padrão só quem é amigo (os dois se seguem) consegue começar uma conversa, e não dá para mandar foto, áudio nem vídeo. Para
> denunciar a pessoa, toque nos três pontinhos da conversa, em **"Denunciar usuário"**, e escolha **"Risco a menor de idade"**. Os GIFs vêm da busca do Klipy, com o filtro de conteúdo mais forte.

## Convite de grupo antigo (`app/components/ContasEmBreveConteudo.tsx`)

Trocar "Os grupos fazem parte das Mensagens, que ainda estamos refazendo. Eles voltam junto com elas." por:

> As Mensagens voltaram para conversas entre duas pessoas. Os grupos do site antigo não voltaram.

E o título "Convites de grupo voltam em breve" por "Grupos novos não estão disponíveis".
