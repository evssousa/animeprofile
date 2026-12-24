// Contato sem formulário (como nos outros sites): cada canal abre o e-mail com o assunto pronto. Sem formulário não há
// o que o spam preencher, e a triagem na caixa de entrada fica pelo assunto.
import { Mail } from "lucide-react";
import { Link } from "react-router";
import { useSistemas } from "~/components/layout/UserMenu";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO, CARTAO } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export function meta() {
  return seo({
    title: "Contato",
    description: "Fale com a equipe do Anime Profile por e-mail: dúvidas, suporte, correções, parcerias, imprensa e privacidade.",
    path: "/contato",
  });
}

const CHANNELS = [
  { title: "Dúvida ou sugestão", subject: "Dúvida ou sugestão", text: "Uma ideia para o site, uma pauta ou uma pergunta sobre como algo funciona." },
  { title: "Suporte", subject: "Suporte", text: "Problema com conta, AP Coins, figurinhas ou pagamento. Informe o @ do seu perfil." },
  { title: "Correção em uma matéria", subject: "Correção", text: "Mande o link da matéria, o trecho com o erro e a informação correta (com fonte, se tiver)." },
  { title: "Parceria e imprensa", subject: "Parceria ou imprensa", text: "Lançamentos, press kits e convites para eventos.", anunciar: " Para anunciar ou publicar matéria paga, veja Anuncie.", link: { to: "/anuncie", label: "Preços e regras para anunciar" } },
  { title: "Privacidade", subject: "Privacidade (LGPD)", text: "Pedidos sobre seus dados pessoais, de acordo com a LGPD." },
  { title: "Outro assunto", subject: "Contato", text: "Elogio, crítica ou qualquer coisa que não caiba nos outros canais." },
];

const mailto = (subject: string) => `mailto:${SITE.email}?subject=${encodeURIComponent(`[${SITE.name}] ${subject}`)}`;

export default function Contato() {
  // Com o Anuncie desligado, os links para ele somem daqui.
  const anuncie = useSistemas()("anuncie").visivel;
  return (
    <>
      <PageHeader
        label="Fale com a gente"
        title="Contato"
        intro="Escolha o canal e o e-mail já sai com o assunto certo. A equipe lê todas as mensagens e tenta responder em até 3 dias úteis."
      />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-4`}>
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-brand/30 bg-brand/5 p-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold">Envie um e-mail</h2>
            <p className="mt-1 text-[1.05rem] font-semibold break-words text-link sm:text-lg max-[359px]:text-[0.9rem]">{SITE.email}</p>
          </div>
          <a href={mailto("Contato")} className={`${BOTAO_MARCA_QUADRADO} w-full shrink-0 sm:w-auto`}>
            <Mail className="size-4" aria-hidden /> Escrever agora
          </a>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CHANNELS.map((c) => (
            <li key={c.title} className={`${CARTAO} flex flex-col gap-3 p-5 sm:p-6`}>
              <h2 className="font-display text-lg font-bold">{c.title}</h2>
              <p className="flex-1 text-[0.95rem] text-ink-soft">{c.text}{anuncie && c.anunciar}</p>
              <a href={mailto(c.subject)} className={BOTAO_SECUNDARIO} aria-label={`Enviar e-mail: ${c.title}`}>
                <Mail className="size-4" aria-hidden />
                Enviar e-mail
              </a>
              {anuncie && c.link && (
                <Link to={c.link.to} className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-link underline underline-offset-4">
                  {c.link.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          Mensagens de divulgação em massa podem ficar sem resposta.{" "}
          {anuncie && (
            <>
              Quer anunciar? Veja{" "}
              <Link to="/anuncie" className="text-link underline underline-offset-2">
                Anuncie
              </Link>
              .{" "}
            </>
          )}
          Ao escrever, você concorda com a{" "}
          <a href="/legal/privacidade" className="text-link underline underline-offset-2">
            Política de Privacidade
          </a>
          .
        </p>
      </div>
    </>
  );
}
