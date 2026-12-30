// Um grupo do site antigo (/mensagens/grupo/:id): só leitura, só para quem participava.
import { data, Link, redirect } from "react-router";
import { ArrowLeft } from "lucide-react";
import type { Route } from "./+types/mensagens-grupo";
import { AnexoDaMensagem } from "~/components/mensagens/Anexo";
import { agrupar, horaDe } from "~/lib/mensagens";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { lerGrupo } from "~/server/mensagens/grupos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ request, params }: Route.LoaderArgs) {
  await portaoSistema(request, "mensagens");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/mensagens");
  const g = /^[0-9a-f-]{36}$/i.test(params.id ?? "") ? await lerGrupo(u.userId, params.id!) : null;
  if (!g) throw data("Grupo não encontrado", { status: 404 });
  return { g, agora: Date.now() };
}

export default function GrupoAntigo({ loaderData: { g, agora } }: Route.ComponentProps) {
  return (
    <div className="flex min-h-0 flex-col bg-paper max-lg:fixed max-lg:inset-0 max-lg:z-40 lg:flex-1">
      <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-surface px-2 lg:px-4">
        <Link to="/mensagens" aria-label="Voltar para as conversas" className="grid size-11 shrink-0 place-items-center rounded-full hover-soft lg:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <div className="min-w-0 px-1">
          <h2 className="truncate text-base leading-tight font-bold">{g.titulo}</h2>
          <p className="text-xs text-ink-soft">Grupo antigo, {g.pessoas} {g.pessoas === 1 ? "pessoa" : "pessoas"}</p>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 lg:px-6">
        <div className="mx-auto max-w-[720px]">
          {agrupar(g.mensagens, agora).map(({ m, dia, primeiro, ultimo }) => (
            <div key={m.id}>
              {dia && <p className="mx-auto my-4 w-fit rounded-full bg-sunken px-3 py-1 text-xs font-semibold text-ink-soft" suppressHydrationWarning>{dia}</p>}
              <div className={`flex flex-col gap-1 ${m.minha ? "items-end" : "items-start"} ${primeiro || !m.minha ? "mt-3" : "mt-[3px]"}`}>
                {!m.minha && <p className="px-1 text-xs font-semibold text-ink-soft">{m.nome}</p>}
                {m.anexo && <AnexoDaMensagem a={m.anexo} />}
                {m.enquete ? (
                  <div className="w-full max-w-[320px] rounded-2xl bg-sunken p-3.5">
                    <p className="font-semibold">{m.enquete.pergunta}</p>
                    <ul className="mt-2 grid grid-cols-1 gap-1.5">
                      {m.enquete.opcoes.map((o, i) => (
                        <li key={i} className="flex justify-between gap-3 rounded-xl bg-surface px-3 py-2 text-sm">
                          <span className="min-w-0 break-words">{o.texto}</span>
                          <span className="shrink-0 text-ink-soft">{o.votos} {o.votos === 1 ? "voto" : "votos"}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  (m.texto || m.apagada || !m.anexo) && (
                    <p className={`max-w-[78%] rounded-[20px] px-3.5 py-2.5 text-base leading-[1.45] break-words whitespace-pre-wrap ${m.texto === null ? "border border-line text-ink-soft italic" : m.minha ? "bg-brand text-white" : "bg-sunken"}`}>
                      {m.texto ?? (m.apagada ? "Mensagem apagada" : "Mensagem escondida")}
                    </p>
                  )
                )}
                {ultimo && <p className="px-1 text-xs text-ink-soft" suppressHydrationWarning>{horaDe(m.em)}</p>}
              </div>
            </div>
          ))}
          <p className="mt-6 text-center text-xs text-ink-soft">Os grupos do site antigo ficam aqui só para leitura.</p>
        </div>
      </div>
    </div>
  );
}
