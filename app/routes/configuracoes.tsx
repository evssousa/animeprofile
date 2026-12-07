// Editar perfil e conta (/configuracoes?aba=perfil|conta|privacidade). Só para quem está logado. Foto e capa vão por /configuracoes/foto.
import { PAGINA } from "~/lib/layout";
import { useRef } from "react";
import { data, Form, Link, redirect, useFetcher, useNavigation, useRevalidator, useSearchParams } from "react-router";
import { Check, Download, LogOut } from "lucide-react";
import type { Route } from "./+types/configuracoes";
import { Notice, PasswordField, SubmitButton, TextArea, TextField } from "~/components/form";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { enviarLinkSenha } from "~/server/auth/emails.server";
import { criarTokenSenha } from "~/server/auth/tokens.server";
import { sameOrigin } from "~/server/http.server";
import { meuPerfil, sairDeTodos, salvarPerfil, trocarSenha } from "~/server/perfil/perfil.server";

export const meta = () => [{ title: "Configurações | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

const ABAS = [
  { id: "perfil", rotulo: "Perfil" },
  { id: "conta", rotulo: "Conta" },
  { id: "privacidade", rotulo: "Privacidade" },
] as const;

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/configuracoes");
  const p = await meuPerfil(u.userId);
  if (!p) throw data("Conta não encontrada", { status: 404 });
  const aba = new URL(request.url).searchParams.get("aba");
  return { p, aba: ABAS.some((a) => a.id === aba) ? (aba as (typeof ABAS)[number]["id"]) : "perfil" };
}

type Resp = { intent: string; ok: boolean; campo?: string; erro?: string; msg?: string };

export async function action({ request }: Route.ActionArgs): Promise<Resp | Response> {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/configuracoes");
  if (!sameOrigin(request)) return new Response("Origem inválida", { status: 403 });
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  if (intent === "perfil") {
    const r = await salvarPerfil(u.userId, { nome: String(f.get("nome") ?? ""), username: String(f.get("username") ?? ""), bio: String(f.get("bio") ?? "") });
    return r.ok ? { intent, ok: true } : { intent, ok: false, campo: r.campo, erro: r.erro };
  }
  if (intent === "senha") {
    const nova = String(f.get("nova") ?? "");
    if (nova !== String(f.get("repetir") ?? "")) return { intent, ok: false, erro: "As senhas novas não são iguais." };
    const r = await trocarSenha(u.userId, String(f.get("atual") ?? ""), nova);
    return r.ok ? { intent, ok: true, msg: "Senha trocada." } : { intent, ok: false, erro: r.erro };
  }
  if (intent === "criar-senha") {
    const p = await meuPerfil(u.userId);
    if (!p) return { intent, ok: false, erro: "Conta não encontrada." };
    const r = await enviarLinkSenha(u.userId, p.email, await criarTokenSenha(u.userId));
    return r === "enviado" ? { intent, ok: true, msg: "Enviamos o link para o seu e-mail." } : { intent, ok: false, erro: "Não foi possível enviar o e-mail agora." };
  }
  if (intent === "sair-todos") {
    await sairDeTodos(u.userId);
    return redirect("/login");
  }
  return { intent, ok: false, erro: "Ação desconhecida." };
}

const card = "rounded-[14px] border border-line bg-surface p-5";

function Foto({ tipo, atual, rotulo }: { tipo: "avatar" | "capa"; atual: string | null; rotulo: string }) {
  const f = useFetcher<{ url?: string | null; erro?: string }>();
  const rev = useRevalidator();
  const input = useRef<HTMLInputElement>(null);
  const url = f.data && "url" in f.data ? f.data.url : atual;
  const enviar = (arquivo: File | null, remover = false) => {
    const d = new FormData();
    d.set("tipo", tipo);
    if (remover) d.set("remover", "1");
    else if (arquivo) d.set("arquivo", arquivo);
    else return;
    f.submit(d, { method: "post", action: "/configuracoes/foto", encType: "multipart/form-data" });
    setTimeout(() => rev.revalidate(), 800);
  };
  return (
    <div>
      <p className="mb-2 font-semibold">{rotulo}</p>
      <div className="flex items-center gap-4">
        <div className={`shrink-0 overflow-hidden bg-sunken ${tipo === "avatar" ? "size-24 rounded-full" : "aspect-[16/5] w-40 rounded-[12px]"}`}>{url && <img src={url} alt="" className="size-full object-cover" />}</div>
        <div className="flex flex-col items-start gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => enviar(e.target.files?.[0] ?? null)} />
          <button type="button" disabled={f.state !== "idle"} onClick={() => input.current?.click()} className="h-11 rounded-full border border-line px-4 font-bold hover:bg-sunken disabled:opacity-60">
            {f.state !== "idle" ? "Enviando..." : tipo === "avatar" ? "Trocar foto" : "Trocar capa"}
          </button>
          {url && (
            <button type="button" onClick={() => enviar(null, true)} className="text-[0.85rem] font-semibold text-ink-soft underline">
              Remover
            </button>
          )}
        </div>
      </div>
      {f.data?.erro && <p className="mt-2 text-[0.9rem] font-medium text-brand">{f.data.erro}</p>}
    </div>
  );
}

export default function Configuracoes({ loaderData, actionData }: Route.ComponentProps) {
  const { p, aba } = loaderData;
  const busy = useNavigation().state === "submitting";
  const [, setSp] = useSearchParams();
  const r = actionData && "intent" in actionData ? actionData : undefined;
  return (
    <div className={PAGINA}>
      <h1 className="text-[1.75rem] font-extrabold">Configurações</h1>
      <nav aria-label="Abas" className="mt-4 flex border-b border-line">
        {ABAS.map((a) => (
          <button key={a.id} type="button" onClick={() => setSp({ aba: a.id }, { replace: true })} aria-current={a.id === aba ? "page" : undefined} className={`h-11 border-b-2 px-4 font-semibold ${a.id === aba ? "border-brand" : "border-transparent text-ink-soft"}`}>
            {a.rotulo}
          </button>
        ))}
      </nav>

      <div className="mt-5 space-y-5">
        {aba === "perfil" && (
          <>
            <section className={`${card} space-y-6`}>
              <Foto tipo="avatar" atual={p.avatar} rotulo="Foto" />
              <Foto tipo="capa" atual={p.capa} rotulo="Capa" />
            </section>
            <Form method="post" className={`${card} flex flex-col gap-4`}>
              <input type="hidden" name="intent" value="perfil" />
              {r?.intent === "perfil" && r.erro && <Notice tone="erro">{r.erro}</Notice>}
              {r?.intent === "perfil" && r.ok && (
                <Notice tone="ok">
                  <span className="inline-flex items-center gap-2 text-ok">
                    <Check className="size-4" aria-hidden /> Salvo
                  </span>
                </Notice>
              )}
              <TextField label="Nome" name="nome" defaultValue={p.nome} maxLength={40} />
              <TextField label="@usuário" name="username" defaultValue={p.username ?? ""} maxLength={20} hint={p.usernameLivreEm ? `Você poderá trocar o @ depois de ${new Intl.DateTimeFormat("pt-BR").format(new Date(p.usernameLivreEm))}.` : "Seu endereço fica /u/seu-usuario. Dá para trocar 1 vez a cada 30 dias."} />
              <div>
                <TextArea label="Bio" name="bio" rows={4} maxLength={300} defaultValue={p.bio} />
                <p className="mt-1 text-right text-[0.8rem] text-ink-soft">até 300 caracteres</p>
              </div>
              <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full sm:w-auto">
                Salvar
              </SubmitButton>
              {p.username && (
                <Link to={`/u/${p.username}`} className="text-[0.9rem] font-semibold text-link underline">
                  Ver meu perfil
                </Link>
              )}
            </Form>
          </>
        )}

        {aba === "conta" && (
          <>
            <section className={card}>
              <h2 className="font-bold">E-mail</h2>
              <p className="mt-1 [overflow-wrap:anywhere]">{p.email}</p>
              <p className="mt-1 text-[0.85rem] text-ink-soft">Para trocar o e-mail, fale com a gente em <Link to="/contato" className="text-link underline">Contato</Link>.</p>
            </section>
            {p.temSenha ? (
              <Form method="post" className={`${card} flex flex-col gap-4`}>
                <input type="hidden" name="intent" value="senha" />
                <h2 className="font-bold">Trocar senha</h2>
                {r?.intent === "senha" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
                <PasswordField label="Senha atual" name="atual" autoComplete="current-password" maxLength={200} />
                <PasswordField label="Nova senha" name="nova" autoComplete="new-password" maxLength={200} />
                <PasswordField label="Repetir a nova senha" name="repetir" autoComplete="new-password" maxLength={200} />
                <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full sm:w-auto">
                  Trocar senha
                </SubmitButton>
              </Form>
            ) : (
              <Form method="post" className={`${card} flex flex-col gap-3`}>
                <input type="hidden" name="intent" value="criar-senha" />
                <h2 className="font-bold">Criar senha</h2>
                <p className="text-[0.9rem] text-ink-soft">Sua conta ainda não tem senha. Enviamos um link para o seu e-mail.</p>
                {r?.intent === "criar-senha" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
                <SubmitButton busy={busy} busyLabel="Enviando..." className="h-12 w-full sm:w-auto">
                  Enviar o link
                </SubmitButton>
              </Form>
            )}
            <Form method="post" className={card}>
              <input type="hidden" name="intent" value="sair-todos" />
              <h2 className="font-bold">Aparelhos</h2>
              <p className="mt-1 text-[0.9rem] text-ink-soft">{p.sessoes} sessão(ões) aberta(s).</p>
              <button type="submit" className="mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-brand/40 px-4 font-bold text-brand dark:text-glow">
                <LogOut className="size-4" aria-hidden /> Sair de todos os aparelhos
              </button>
            </Form>
          </>
        )}

        {aba === "privacidade" && (
          <>
            <section className={card}>
              <h2 className="font-bold">Baixar meus dados</h2>
              <p className="mt-1 text-[0.9rem] text-ink-soft">Um arquivo com o que guardamos da sua conta (sem a senha).</p>
              <a href="/configuracoes/dados" className="mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 font-bold hover:bg-sunken">
                <Download className="size-4" aria-hidden /> Baixar JSON
              </a>
            </section>
            <section className={card}>
              <h2 className="font-bold">Pedir exclusão da conta</h2>
              <p className="mt-1 text-[0.9rem] text-ink-soft">Respondemos em até 15 dias, como manda a LGPD.</p>
              <a href={`mailto:contato@animeprofile.com.br?subject=${encodeURIComponent(`Excluir minha conta - @${p.username ?? ""}`)}`} className="mt-3 inline-flex h-11 items-center rounded-full border border-brand/40 px-4 font-bold text-brand dark:text-glow">
                Pedir exclusão por e-mail
              </a>
              <p className="mt-3 text-[0.85rem] text-ink-soft">
                Veja também a <Link to="/legal/privacidade" className="text-link underline">Política de Privacidade</Link>.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
