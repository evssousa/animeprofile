// Contato sem formulário (como nos outros sites): a pessoa escolhe o assunto, vê o que resolve na hora e o e-mail sai com o assunto e
// um roteiro prontos. Sem formulário não há o que o spam preencher, e a triagem na caixa de entrada fica pelo assunto.
import { Bug, ChevronRight, Flag, Lightbulb, LifeBuoy, Mail, Megaphone, PencilLine, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO } from "~/components/base";
import { SecoesConta, type ItemSecao } from "~/components/conta/SecoesConta";
import { BotaoCopiar } from "~/components/institucional/Pecas";
import { useSistemas } from "~/components/layout/UserMenu";
import { PageHeader } from "~/components/PageHeader";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";

export function meta() {
  return seo({
    title: "Contato",
    description: "Fale com a equipe do Anime Profile por e-mail: dúvidas, suporte, correções, parcerias, imprensa e privacidade.",
    path: "/contato",
  });
}

type Assunto = Omit<ItemSecao, "conteudo"> & {
  /** Assunto do e-mail. Sem ele, o caminho não é por e-mail. */
  assunto?: string;
  /** O que ajuda a responder rápido; vira o roteiro no corpo do e-mail. */
  mande?: string[];
  /** Caminhos que resolvem sem esperar resposta. */
  jaResolve?: { texto: string; to: string }[];
};

const ASSUNTOS: (Assunto & { sistema?: "anuncie" })[] = [
  {
    id: "suporte", titulo: "Conta e suporte", resumo: "Senha, AP Coins, figurinhas", icone: LifeBuoy, assunto: "Suporte",
    descricao: "Algo da sua conta não está como deveria.",
    jaResolve: [{ texto: "Esqueci minha senha", to: "/esqueci-senha" }, { texto: "Mudar meu nome, foto ou e-mail", to: "/configuracoes" }, { texto: "Baixar meus dados ou excluir a conta", to: "/configuracoes?aba=privacidade" }],
    mande: ["O @ do seu perfil", "O que aconteceu e quando", "Celular ou computador, e o navegador"],
  },
  {
    id: "correcao", titulo: "Erro em uma matéria", resumo: "Informação errada ou desatualizada", icone: PencilLine, assunto: "Correção",
    descricao: "Corrigimos e deixamos uma nota no fim do texto dizendo o que mudou.",
    mande: ["O link da matéria", "O trecho com o erro", "A informação correta e, se tiver, a fonte"],
  },
  {
    id: "sugestao", titulo: "Dúvida ou ideia", resumo: "Pauta, sugestão, pergunta", icone: Lightbulb, assunto: "Dúvida ou sugestão",
    descricao: "Uma pauta que faltou, uma ideia para o site ou algo que você não entendeu.",
    mande: ["Sua ideia ou pergunta", "Em que parte do site ela entra"],
  },
  {
    id: "defeito", titulo: "Algo quebrou", resumo: "Tela travada, botão sem resposta", icone: Bug, assunto: "Defeito no site",
    descricao: "Quanto mais detalhe, mais rápido conseguimos repetir o problema e consertar.",
    mande: ["O endereço da página", "O que você tocou e o que apareceu", "Celular ou computador, e o navegador", "Um print, se der"],
  },
  {
    id: "denuncia", titulo: "Denúncia e direitos autorais", resumo: "O que não deveria estar aqui", icone: Flag,
    descricao: "Use o botão Denunciar no próprio conteúdo e escolha o motivo: ele já chega com o endereço certo, sem precisar de e-mail.",
    jaResolve: [{ texto: "Como pedir a remoção de uma obra sua", to: "/legal/dmca" }, { texto: "Proteção a menores", to: "/legal/menores" }],
  },
  {
    id: "parceria", titulo: "Parceria e imprensa", resumo: "Lançamentos, press kits, eventos", icone: Mail, assunto: "Parceria ou imprensa",
    descricao: "Mensagens de divulgação em massa podem ficar sem resposta.",
    mande: ["Quem você representa", "O que está propondo", "Datas importantes, se houver"],
  },
  {
    id: "anunciar", titulo: "Anunciar", resumo: "Preços e regras", icone: Megaphone, sistema: "anuncie",
    descricao: "Preços, regras e o pedido ficam numa página só. Você só paga depois que a matéria é aprovada.",
    jaResolve: [{ texto: "Ver preços e pedir uma matéria", to: "/anuncie" }],
  },
  {
    id: "privacidade", titulo: "Privacidade", resumo: "Seus dados e a LGPD", icone: ShieldCheck, assunto: "Privacidade (LGPD)",
    descricao: "A maior parte dos pedidos você mesmo resolve na sua conta, sem esperar resposta.",
    jaResolve: [{ texto: "Baixar meus dados ou excluir a conta", to: "/configuracoes?aba=privacidade" }, { texto: "Ler a Política de Privacidade", to: "/legal/privacidade" }],
    mande: ["O @ do seu perfil, se tiver conta", "O que você precisa"],
  },
];

const mailto = (assunto: string, mande: string[] = []) =>
  `mailto:${SITE.email}?subject=${encodeURIComponent(`[${SITE.name}] ${assunto}`)}${mande.length ? `&body=${encodeURIComponent(mande.map((m) => `${m}:\r\n\r\n`).join(""))}` : ""}`;

function Corpo({ a }: { a: Assunto }) {
  return (
    <>
      {a.jaResolve && (
        <div>
          {a.assunto && <h3 className="mb-2 font-semibold">Resolva agora</h3>}
          <ul className="divide-y divide-line overflow-clip rounded-2xl bg-sunken">
            {a.jaResolve.map((l) => (
              <li key={l.texto}>
                <Link to={l.to} className="flex min-h-13 items-center justify-between gap-3 px-4 py-2.5 font-semibold hover:text-link">
                  {l.texto} <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {a.assunto && (
        <div>
          <h3 className="font-semibold">{a.jaResolve ? "Se não resolveu, conte no e-mail" : "Conte no e-mail"}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft marker:text-brand">
            {a.mande?.map((m) => <li key={m}>{m}</li>)}
          </ul>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <a href={mailto(a.assunto, a.mande)} className={BOTAO_MARCA_QUADRADO}>
              <Mail className="size-4" aria-hidden /> Escrever e-mail
            </a>
            <BotaoCopiar texto={SITE.email} rotulo="Copiar endereço" className={BOTAO_SECUNDARIO} />
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Vai para <span className="font-semibold break-words text-ink">{SITE.email}</span>, com o assunto e estes itens já no texto.
          </p>
        </div>
      )}
    </>
  );
}

export default function Contato() {
  // Com o Anuncie desligado, o assunto dele some daqui.
  const sistema = useSistemas();
  const itens = ASSUNTOS.filter((a) => !a.sistema || sistema(a.sistema).visivel).map((a) => ({ ...a, conteudo: <Corpo a={a} /> }));
  return (
    <>
      <PageHeader label="Fale com a gente" title="Sobre o que você" destaque="quer falar?" intro="Escolha o assunto. Às vezes dá para resolver na hora; quando não der, a equipe lê todas as mensagens e tenta responder em até 3 dias úteis." />
      <div className={PAGINA_SEM_TOPO}>
        <SecoesConta
          rotulo="Assuntos"
          itens={itens}
          rodape={
            <p>
              Ao escrever, você concorda com a{" "}
              <Link to="/legal/privacidade" className="text-link underline underline-offset-2">
                Política de Privacidade
              </Link>
              .
            </p>
          }
        />
      </div>
    </>
  );
}
