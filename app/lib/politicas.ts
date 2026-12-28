// As seis políticas: menu, resumo em linguagem simples e atalhos. O resumo só ajuda a ler: não pode dizer nada que o texto completo
// (app/content/paginas/legal-*.md) não diga. Mudou o texto, confira o resumo.
import { Baby, Cookie, Copyright, FileText, Newspaper, ShieldCheck, type LucideIcon } from "lucide-react";

export type Politica = { to: string; nome: string; icone: LucideIcon; resumo: string[]; atalhos: ({ texto: string; to: string } | "cookies")[] };

export const POLITICAS: Politica[] = [
  {
    to: "/legal/termos", nome: "Termos de uso", icone: FileText,
    resumo: ["Para ter conta é preciso ter 16 anos. Menor de 18, só com autorização do responsável.", "É proibido criar várias contas para ganhar prêmios, e isso pode encerrar todas.", "AP Coins e figurinhas não valem dinheiro.", "O que você publica continua seu, e você nos autoriza a hospedar, exibir e adaptar para o site funcionar."],
    atalhos: [{ texto: "Encerrar minha conta", to: "/configuracoes?aba=privacidade" }],
  },
  {
    to: "/legal/privacidade", nome: "Privacidade", icone: ShieldCheck,
    resumo: ["Não vendemos os seus dados.", "Para a conta, pedimos e-mail, nome de usuário e senha. O resto é opcional.", "A contagem de visitas do site não usa cookies nem guarda o seu IP.", "Você baixa os seus dados ou pede a exclusão da conta quando quiser."],
    atalhos: [{ texto: "Baixar ou excluir meus dados", to: "/configuracoes?aba=privacidade" }, "cookies"],
  },
  {
    to: "/legal/cookies", nome: "Cookies", icone: Cookie,
    resumo: ["Os essenciais mantêm você conectado e guardam o tema.", "Estatística e anúncios personalizados só com a sua permissão, um de cada vez.", "Sem permissão, os anúncios aparecem, mas não são personalizados."],
    atalhos: ["cookies"],
  },
  {
    to: "/legal/dmca", nome: "Direitos autorais", icone: Copyright,
    resumo: ["Uma obra sua está aqui sem autorização? Use o botão Denunciar no próprio conteúdo.", "Diga quem é o titular, qual é a obra e o endereço exato.", "Quem teve o conteúdo removido pode contestar."],
    atalhos: [{ texto: "Outros contatos", to: "/contato#denuncia" }],
  },
  {
    to: "/legal/menores", nome: "Proteção a menores", icone: Baby,
    resumo: ["O site é para quem tem 16 anos ou mais.", "Menor de 18 precisa da autorização e da supervisão dos responsáveis.", "Viu algo que põe um menor em risco? Denuncie no próprio conteúdo ou ligue para o Disque 100."],
    atalhos: [],
  },
  {
    to: "/legal/padroes-editoriais", nome: "Padrões editoriais", icone: Newspaper,
    resumo: ["Toda notícia cita a fonte, e rumor é identificado como rumor.", "Correção de fato ganha uma nota no fim do texto.", "Quem paga não compra nota, ranking nem lugar em lista.", "A IA ajuda em algumas matérias; as decisões são de gente."],
    atalhos: [{ texto: "Pedir uma correção", to: "/contato#correcao" }],
  },
];
