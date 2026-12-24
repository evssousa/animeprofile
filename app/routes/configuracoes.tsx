// Editar perfil e conta (/configuracoes?aba=perfil|conta|privacidade). Só para quem está logado. Foto e capa vão por /configuracoes/foto.
import { useEffect, useRef, useState } from "react";
import { data, Form, Link, redirect, useBlocker, useFetcher, useNavigation, useSearchParams } from "react-router";
import { CheckCircle2, Cookie, History, XCircle, Mail, Monitor, Smartphone, CalendarDays, Crown, Download, Link2, ExternalLink, FileText, KeyRound, LogOut, MapPin, Shield, ShieldCheck, Smile, Sparkles, Trash2, UserRound, Users, Ban } from "lucide-react";
import type { Route } from "./+types/configuracoes";
import { PageHeader } from "~/components/PageHeader";
import { Pagina } from "~/components/layout/Pagina";
import { AbasPerfil, type Aba } from "~/components/perfil/AbasPerfil";
import { BarraSalvar } from "~/components/conta/BarraSalvar";
import { CampoUsername } from "~/components/conta/CampoUsername";
import { EditorMarkdown } from "~/components/conta/EditorMarkdown";
import { RedesLinks } from "~/components/conta/RedesLinks";
import { TopAnimes, type AnimeFav } from "~/components/conta/TopAnimes";
import { PreviaPerfil } from "~/components/conta/PreviaPerfil";
import { Secao } from "~/components/conta/Secao";
import { Interruptor } from "~/components/Interruptor";
import { Notice, PasswordField, SubmitButton, TextField } from "~/components/form";
import { useSistemas } from "~/components/layout/UserMenu";
import { Img } from "~/components/stickers";
import { limparUsuario, type LinkRede } from "~/lib/perfil/redes";
import { diaEMes, GENEROS, LIMITES, rotuloGenero } from "~/lib/perfil/validar";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { encerrarSessao, idDaSessao, tokenDoCookie } from "~/server/auth/sessao.server";
import type { Aparelho } from "~/server/perfil/conta.server";
import type { DadosPrivacidade } from "~/server/perfil/privacidade.server";
import { PRIVACIDADES, ROTULO_PRIVACIDADE, type Privacidade } from "~/lib/social/relacoes";
import { abertoParaConta } from "~/server/missoes/catalogo.server";
import { bloqueados, desbloquear, type Bloqueado } from "~/server/social/bloqueio.server";
import { contaPorUsername } from "~/server/social/seguir.server";
import { definirEmailSocial, lerEmailSocial } from "~/server/social/email-social.server";
import { Pilula } from "~/components/base";
import { cancelarExclusao, definirMarketing, definirPrivacidadeInteracao, lerPrivacidadeInteracao, lerExclusao, lerPrivacidade, pedirExclusao, type Exclusao } from "~/server/perfil/privacidade.server";
import { nomeProposito } from "~/lib/legal";
import { CookiesAparelho } from "~/components/conta/CookiesAparelho";
import { listarAparelhos, pedirTrocaEmail, sairDoAparelho, sairDosOutros } from "~/server/perfil/conta.server";
import { enviarLinkSenha } from "~/server/auth/emails.server";
import { criarTokenSenha } from "~/server/auth/tokens.server";
import { sameOrigin } from "~/server/http.server";
import { meuPerfil, sairDeTodos, salvarPerfil, trocarSenha } from "~/server/perfil/perfil.server";

const TITULOS = { perfil: "Editar perfil", conta: "Conta", privacidade: "Privacidade" } as const;
export const meta = ({ loaderData }: Route.MetaArgs) => [{ title: `${TITULOS[loaderData?.aba ?? "perfil"]} | Anime Profile` }, { name: "robots", content: "noindex, nofollow" }];

const ABAS: Aba<"perfil" | "conta" | "privacidade">[] = [
  { chave: "perfil", rotulo: "Perfil", icone: UserRound },
  { chave: "conta", rotulo: "Conta", icone: KeyRound },
  { chave: "privacidade", rotulo: "Privacidade", icone: ShieldCheck },
];
type ChaveAba = (typeof ABAS)[number]["chave"];

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/configuracoes");
  const p = await meuPerfil(u.userId);
  if (!p) throw data("Conta não encontrada", { status: 404 });
  const aba = (ABAS.some((a) => a.chave === new URL(request.url).searchParams.get("aba")) ? new URL(request.url).searchParams.get("aba") : "perfil") as ChaveAba;
  const cookie = tokenDoCookie(request);
  const aparelhos = aba === "conta" ? await listarAparelhos(u.userId, cookie ? idDaSessao(cookie) : null) : [];
  const mais = new URL(request.url).searchParams.get("mais") === "1";
  const privacidade = aba === "privacidade" ? await lerPrivacidade(u.userId, mais ? 50 : 6) : null;
  const exclusao = aba === "privacidade" ? await lerExclusao(u.userId) : null;
  // Seguir e amigos: os dois cartões só aparecem para quem enxerga o sistema.
  const social = aba === "privacidade" && (await abertoParaConta(u.userId, "amigos"))
    ? { interacao: await lerPrivacidadeInteracao(u.userId), bloqueados: await bloqueados(u.userId) }
    : null;
  // Avisos por e-mail: só para quem enxerga o quarto.
  const avisosEmail = aba === "privacidade" && (await abertoParaConta(u.userId, "quarto")) ? await lerEmailSocial(u.userId) : null;
  return { p, aba, aparelhos, privacidade, exclusao, social, avisosEmail };
}

type Resp = { intent: string; ok: boolean; campo?: string; erro?: string; msg?: string };

const idAtualDe = (request: Request) => {
  const t = tokenDoCookie(request);
  return t ? idDaSessao(t) : null;
};

export async function action({ request }: Route.ActionArgs): Promise<Resp | Response> {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/configuracoes");
  if (!sameOrigin(request)) return new Response("Origem inválida", { status: 403 });
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  if (intent === "perfil") {
    const r = await salvarPerfil(u.userId, {
      nome: String(f.get("nome") ?? ""),
      username: String(f.get("username") ?? ""),
      bio: String(f.get("bio") ?? ""),
      sobre: String(f.get("sobre") ?? ""),
      local: String(f.get("local") ?? ""),
      genero: String(f.get("genero") ?? ""),
      aniversario: String(f.get("aniversario") ?? ""),
      mostrarAniversario: f.get("mostrarAniversario") === "1",
      redes: lerJson(f.get("redes")),
      animes: lerJson(f.get("animes")),
    });
    return r.ok ? { intent, ok: true } : { intent, ok: false, campo: r.campo, erro: r.erro };
  }
  if (intent === "senha") {
    const nova = String(f.get("nova") ?? "");
    if (nova !== String(f.get("repetir") ?? "")) return { intent, ok: false, erro: "As senhas novas não são iguais." };
    const r = await trocarSenha(u.userId, String(f.get("atual") ?? ""), nova);
    if (!r.ok) return { intent, ok: false, erro: r.erro };
    if (f.get("sairOutros") === "1") await sairDosOutros(u.userId, idAtualDe(request));
    return { intent, ok: true, msg: f.get("sairOutros") === "1" ? "Senha trocada. Os outros aparelhos saíram da conta." : "Senha trocada." };
  }
  if (intent === "criar-senha") {
    const p = await meuPerfil(u.userId);
    if (!p) return { intent, ok: false, erro: "Conta não encontrada." };
    const r = await enviarLinkSenha(u.userId, p.email, await criarTokenSenha(u.userId));
    return r === "enviado" ? { intent, ok: true, msg: "Enviamos o link para o seu e-mail." } : { intent, ok: false, erro: "Não foi possível enviar o e-mail agora." };
  }
  if (intent === "excluir-conta") {
    const e = await pedirExclusao(u.userId, String(f.get("senha") ?? ""), String(f.get("frase") ?? ""));
    if (!e.ok) return { intent, ok: false, erro: e.erro };
    // O pedido derrubou todas as sessões; limpa também os cookies deste navegador.
    const headers = new Headers();
    for (const c of await encerrarSessao(request)) headers.append("Set-Cookie", c);
    return redirect("/login?excluida=1", { headers });
  }
  if (intent === "cancelar-exclusao") {
    const ok = await cancelarExclusao(u.userId);
    return { intent, ok, msg: ok ? "Pedido cancelado. Sua conta continua como estava." : undefined, erro: ok ? undefined : "Não havia pedido para cancelar." };
  }
  if (intent === "privacidade-interacao") {
    const ok = await definirPrivacidadeInteracao(u.userId, f.get("valor"));
    return ok ? { intent, ok: true } : { intent, ok: false, erro: "Escolha inválida." };
  }
  if (intent === "desbloquear") {
    const alvo = await contaPorUsername(String(f.get("username") ?? ""));
    if (alvo) await desbloquear(u.userId, alvo.id);
    return { intent, ok: true };
  }
  if (intent === "email-social") {
    await definirEmailSocial(u.userId, f.get("aceito") === "1");
    return { intent, ok: true };
  }
  if (intent === "marketing") {
    await definirMarketing(u.userId, f.get("aceito") === "1");
    return { intent, ok: true };
  }
  if (intent === "trocar-email") {
    const r = await pedirTrocaEmail(u.userId, String(f.get("novo") ?? ""), String(f.get("senha") ?? ""));
    return r.ok ? { intent, ok: true, msg: `Mandamos um link para ${r.para}. O e-mail só muda quando você confirmar (vale 30 minutos).` } : { intent, ok: false, erro: r.erro };
  }
  if (intent === "sair-aparelho") {
    const ok = await sairDoAparelho(u.userId, String(f.get("chave") ?? ""), idAtualDe(request));
    return { intent, ok, msg: ok ? "Aparelho desconectado." : undefined, erro: ok ? undefined : "Não encontrei esse aparelho." };
  }
  if (intent === "sair-outros") {
    const n = await sairDosOutros(u.userId, idAtualDe(request));
    return { intent, ok: true, msg: n > 0 ? `${n} ${n === 1 ? "aparelho saiu" : "aparelhos saíram"} da conta.` : "Não havia outros aparelhos." };
  }
  if (intent === "sair-todos") {
    await sairDeTodos(u.userId);
    return redirect("/login");
  }
  return { intent, ok: false, erro: "Ação desconhecida." };
}

function lerJson(v: FormDataEntryValue | null): never | undefined {
  try {
    return typeof v === "string" && v ? JSON.parse(v) : undefined;
  } catch {
    return undefined;
  }
}
type Perfil = Route.ComponentProps["loaderData"]["p"];

const norm = {
  nome: (v: string) => v.trim().replace(/\s+/g, " "),
  username: (v: string) => v.trim().replace(/^@/, "").toLowerCase(),
  texto: (v: string) => v.replace(/\r\n/g, "\n").trim(),
  local: (v: string) => v.replace(/\s+/g, " ").trim(),
};
const select = "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none aria-[invalid=true]:border-brand";
const inputCls = select;

function AbaPerfil({ p, r }: { p: Perfil; r?: Resp }) {
  const nav = useNavigation();
  const salvando = nav.state === "submitting" && nav.formData?.get("intent") === "perfil";
  const inicial = () => ({ nome: p.nome, username: p.username ?? "", bio: p.bio, sobre: p.sobre, local: p.local, genero: p.genero, aniversario: p.aniversario, mostrar: p.mostrarAniversario, redes: p.redes as LinkRede[], animes: p.animes as AnimeFav[] });
  const [v, setV] = useState(inicial);
  const ini = inicial();
  const mudou =
    norm.nome(v.nome) !== norm.nome(ini.nome) || norm.username(v.username) !== norm.username(ini.username) || norm.texto(v.bio) !== norm.texto(ini.bio) || norm.texto(v.sobre) !== norm.texto(ini.sobre) ||
    norm.local(v.local) !== norm.local(ini.local) || v.genero !== ini.genero || v.aniversario !== ini.aniversario || (!!v.aniversario && v.mostrar !== ini.mostrar) ||
    JSON.stringify(v.animes.map((a) => a.id)) !== JSON.stringify(ini.animes.map((a) => a.id)) || JSON.stringify(v.redes.filter((x) => x.usuario.trim()).map((x) => ({ ...x, usuario: limparUsuario(x.usuario) }))) !== JSON.stringify(ini.redes);
  // Depois de salvar e recarregar, o servidor manda os valores já normalizados.
  useEffect(() => {
    if (!mudou) setV(inicial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);
  // Aviso ao sair com alterações não salvas (I5).
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => mudou && !salvando && currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search);
  useEffect(() => {
    if (bloqueio.state !== "blocked") return;
    if (window.confirm("Você tem alterações não salvas. Sair mesmo assim?")) bloqueio.proceed();
    else bloqueio.reset();
  }, [bloqueio]);
  useEffect(() => {
    if (!mudou) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [mudou]);

  const set = <K extends keyof typeof v>(k: K) => (valor: (typeof v)[K]) => setV((a) => ({ ...a, [k]: valor }));
  const erroDe = (campo: string) => (r?.intent === "perfil" && !r.ok && r.campo === campo ? r.erro : undefined);
  const hoje = new Date().toISOString().slice(0, 10);
  const contBio = v.bio.length;
  const sistemas = useSistemas();
  const figurinhasAbertas = sistemas("figurinhas").visivel;
  const lojaAberta = sistemas("loja").visivel;
  return (
    <Form method="post" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <input type="hidden" name="intent" value="perfil" />
      <div className="lg:sticky lg:top-24 lg:order-2 lg:self-start">
        <PreviaPerfil d={{ nome: v.nome, username: norm.username(v.username) || (p.username ?? ""), bio: v.bio, local: v.local, aniversario: v.mostrar && v.aniversario ? diaEMes(v.aniversario) : null, genero: rotuloGenero(v.genero), nivel: p.nivel, avatar: p.avatar, capa: p.capa }} />
      </div>
      <div className="space-y-6 lg:order-1 lg:col-span-2">
        {r?.intent === "perfil" && !r.ok && r.erro && !r.campo?.match(/^(nome|username|bio|sobre|local|genero|aniversario)$/) && <Notice tone="erro">{r.erro}</Notice>}
        <Secao id="identidade" titulo="Identidade" descricao="Como você aparece nos comentários, no blog e no seu perfil." icone={Smile}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField label="Nome" name="nome" value={v.nome} onChange={(e) => set("nome")(e.target.value)} maxLength={LIMITES.nome} error={erroDe("nome")} />
            <CampoUsername
              valor={v.username}
              original={p.username ?? ""}
              onChange={set("username")}
              travado={!!p.usernameLivreEm}
              erro={erroDe("username")}
              hint={p.usernameLivreEm ? `Você poderá trocar o @ depois de ${new Intl.DateTimeFormat("pt-BR").format(new Date(p.usernameLivreEm))}.` : "Seu endereço fica /u/seu-usuario. Dá para trocar 1 vez a cada 30 dias."}
            />
          </div>
          <div>
            <label htmlFor="bio" className="mb-1.5 block font-semibold">Bio curta</label>
            <textarea id="bio" name="bio" rows={3} maxLength={LIMITES.bio} value={v.bio} onChange={(e) => set("bio")(e.target.value)} aria-invalid={erroDe("bio") ? true : undefined} className={`${inputCls} resize-y`} />
            <p className={`mt-1 text-right text-[0.75rem] tabular-nums ${contBio >= LIMITES.bio ? "font-semibold text-brand dark:text-glow" : contBio >= LIMITES.bio * 0.9 ? "font-semibold text-warn" : "text-ink-soft"}`}>{contBio}/{LIMITES.bio}</p>
            {erroDe("bio") && <p className="text-[0.9rem] font-medium text-brand dark:text-glow">{erroDe("bio")}</p>}
          </div>
        </Secao>
        <Secao id="sobre-mim" titulo="Sobre mim" descricao="Um texto maior para a página do seu perfil. Use a barra para formatar." icone={Sparkles}>
          <EditorMarkdown valor={v.sobre} onChange={set("sobre")} max={LIMITES.sobre} erro={erroDe("sobre")} />
        </Secao>
        <Secao id="detalhes" titulo="Detalhes" descricao="Tudo opcional. O ano do aniversário nunca aparece para ninguém." icone={CalendarDays}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="aniversario" className="mb-1.5 block font-semibold">Aniversário</label>
              <input id="aniversario" name="aniversario" type="date" min="1900-01-01" max={hoje} value={v.aniversario} onChange={(e) => set("aniversario")(e.target.value)} aria-invalid={erroDe("aniversario") ? true : undefined} className={inputCls} />
              {erroDe("aniversario") && <p className="mt-1.5 text-[0.9rem] font-medium text-brand dark:text-glow">{erroDe("aniversario")}</p>}
            </div>
            <div>
              <label htmlFor="genero" className="mb-1.5 block font-semibold">Gênero</label>
              <select id="genero" name="genero" value={v.genero} onChange={(e) => set("genero")(e.target.value)} aria-invalid={erroDe("genero") ? true : undefined} className={select}>
                {GENEROS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="local" className="mb-1.5 block font-semibold">Localização</label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
                <input id="local" name="local" value={v.local} onChange={(e) => set("local")(e.target.value)} maxLength={LIMITES.local} placeholder="Ex.: Recife, PE" aria-invalid={erroDe("local") ? true : undefined} className={`${inputCls} pl-10`} />
              </div>
              <p className={`mt-1.5 text-[0.9rem] ${erroDe("local") ? "font-medium text-brand dark:text-glow" : "text-ink-soft"}`}>{erroDe("local") ?? "Cidade e estado. Não coloque endereço."}</p>
            </div>
          </div>
          <input type="hidden" name="mostrarAniversario" value={v.mostrar && v.aniversario ? "1" : "0"} />
          <Interruptor ligado={v.mostrar && !!v.aniversario} disabled={!v.aniversario} rotulo="Mostrar dia e mês no perfil" onMudar={set("mostrar")} />
        </Secao>
        <Secao id="top-animes" titulo="Top animes" descricao="Os 5 primeiros formam o Top 5 do seu perfil. Os outros aparecem em “Outros favoritos”." icone={Crown}>
          <input type="hidden" name="animes" value={JSON.stringify(v.animes.map((a) => a.id))} />
          <TopAnimes lista={v.animes} onChange={set("animes")} />
          {erroDe("animes") && <p className="text-[0.9rem] font-medium text-brand dark:text-glow">{erroDe("animes")}</p>}
        </Secao>
        <Secao id="redes" titulo="Redes e links" descricao={`Até 5. Digite só o usuário; nós montamos o link.`} icone={Link2}>
          <input type="hidden" name="redes" value={JSON.stringify(v.redes)} />
          <RedesLinks lista={v.redes} onChange={set("redes")} erro={erroDe("redes")} />
        </Secao>
        {figurinhasAbertas && (
          <Secao id="vitrine" titulo="Vitrine de figurinhas" descricao="As figurinhas que você fixou aparecem no seu perfil (até 6)." icone={Sparkles} aside={<Link to="/figurinhas" className="py-1.5 text-sm font-semibold text-link hover:underline">Escolher no álbum</Link>}>
            {p.vitrine.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">Fixe até 6 figurinhas no diálogo da figurinha.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {p.vitrine.map((f) => <li key={f.id}><Img src={f.thumb} name={f.nome} className="aspect-[3/4] w-full rounded-lg" /></li>)}
              </ul>
            )}
          </Secao>
        )}
        {lojaAberta && (
          <Secao id="visual" titulo="Visual" descricao="Moldura da foto, cor do nome e emblemas ao lado do nome." icone={Crown} aside={<Link to="/loja?ver=meus" className="py-1.5 text-sm font-semibold text-link hover:underline">Personalizar na Loja</Link>}>
            <p className="text-sm text-ink-soft">Compre com AP Coins e use na Loja. O visual aparece no seu perfil e nos seus comentários.</p>
          </Secao>
        )}
        <BarraSalvar mudou={mudou} salvando={salvando} salvo={r?.intent === "perfil" && r.ok} erro={r?.intent === "perfil" && !r.ok && r.campo ? "Confira o campo destacado." : null} onDescartar={() => setV(inicial())} />
      </div>
    </Form>
  );
}

function AbaConta({ p, aparelhos, r }: { p: Perfil; aparelhos: Aparelho[]; r?: Resp }) {
  const busy = useNavigation().state === "submitting";
  const [trocando, setTrocando] = useState(false);
  const desde = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${p.desde.replace(" ", "T")}Z`));
  const campo = "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none";
  const outros = aparelhos.filter((a) => !a.atual).length;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Secao id="email" titulo="E-mail" descricao="O endereço que você usa para entrar e que recebe nossos avisos." icone={Mail}>
          <p className="[overflow-wrap:anywhere] font-semibold">{p.email}</p>
          {r?.intent === "trocar-email" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
          {trocando && !(r?.intent === "trocar-email" && r.ok) ? (
            <Form method="post" className="flex flex-col gap-4">
              <input type="hidden" name="intent" value="trocar-email" />
              <TextField label="Novo e-mail" name="novo" type="email" autoComplete="email" maxLength={254} />
              <PasswordField label="Sua senha atual" name="senha" autoComplete="current-password" maxLength={200} />
              <p className="text-sm text-ink-soft">Mandamos um link para o endereço novo. O e-mail só muda quando você confirmar, e avisamos o endereço antigo.</p>
              <div className="flex flex-wrap gap-2">
                <SubmitButton busy={busy} busyLabel="Enviando..." className="h-11">Enviar link de confirmação</SubmitButton>
                <button type="button" onClick={() => setTrocando(false)} className="h-11 rounded-full px-4 text-sm font-semibold text-ink-soft hover:text-ink">Cancelar</button>
              </div>
            </Form>
          ) : (
            <button type="button" onClick={() => setTrocando(true)} className="inline-flex h-11 items-center rounded-full border border-line px-4 font-bold hover:bg-sunken">Trocar e-mail</button>
          )}
        </Secao>
        {p.temSenha ? (
          <Secao id="senha" titulo="Trocar senha" icone={KeyRound}>
            <Form method="post" className="flex flex-col gap-4">
              <input type="hidden" name="intent" value="senha" />
              {r?.intent === "senha" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
              <PasswordField label="Senha atual" name="atual" autoComplete="current-password" maxLength={200} />
              <p className="-mt-2 text-sm"><Link to="/esqueci-senha" className="font-semibold text-link hover:underline">Esqueci a senha atual</Link></p>
              <PasswordField label="Nova senha" name="nova" autoComplete="new-password" maxLength={200} />
              <PasswordField label="Repetir a nova senha" name="repetir" autoComplete="new-password" maxLength={200} />
              <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold">
                <input type="checkbox" name="sairOutros" value="1" defaultChecked className="size-5 accent-[var(--brand)]" /> Sair dos outros aparelhos
              </label>
              <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full sm:w-auto">Trocar senha</SubmitButton>
            </Form>
          </Secao>
        ) : (
          <Secao id="senha" titulo="Criar senha" descricao="Sua conta ainda não tem senha. Enviamos um link para o seu e-mail." icone={KeyRound}>
            <Form method="post" className="flex flex-col gap-3">
              <input type="hidden" name="intent" value="criar-senha" />
              {r?.intent === "criar-senha" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
              <SubmitButton busy={busy} busyLabel="Enviando..." className="h-12 w-full sm:w-auto">Enviar o link</SubmitButton>
            </Form>
          </Secao>
        )}
        <Secao id="aparelhos" titulo="Aparelhos" descricao="Onde sua conta está aberta agora." icone={Monitor}>
          {(r?.intent === "sair-aparelho" || r?.intent === "sair-outros") && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
          <ul className="divide-y divide-line rounded-xl border border-line">
            {aparelhos.map((a) => {
              const Icone = a.celular ? Smartphone : Monitor;
              return (
                <li key={a.chave} className="flex items-center gap-3 p-3">
                  <Icone className="size-5 shrink-0 text-ink-soft" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.navegador} no {a.sistema}</p>
                    <p className="text-sm text-ink-soft">{a.atual ? "Este aparelho" : `Último uso ${a.ultimoUso}`}</p>
                  </div>
                  {a.atual ? (
                    <Pilula tom="neutro">Este aparelho</Pilula>
                  ) : (
                    <Form method="post">
                      <input type="hidden" name="intent" value="sair-aparelho" />
                      <input type="hidden" name="chave" value={a.chave} />
                      <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold hover:bg-sunken" aria-label={`Sair de ${a.navegador} no ${a.sistema}`}>
                        <LogOut className="size-4" aria-hidden /> Sair
                      </button>
                    </Form>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {outros > 0 && (
              <Form method="post">
                <input type="hidden" name="intent" value="sair-outros" />
                <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 font-bold hover:bg-sunken">Sair dos outros aparelhos</button>
              </Form>
            )}
            <Form method="post">
              <input type="hidden" name="intent" value="sair-todos" />
              <button type="submit" className="text-sm font-semibold text-brand underline dark:text-glow">Sair de todos (inclusive deste)</button>
            </Form>
          </div>
        </Secao>
      </div>
      <div className="space-y-6">
        <Secao titulo="Resumo da conta" icone={UserRound}>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-ink-soft">Membro desde</dt><dd className="text-right font-semibold">{desde}</dd></div>
            {p.username && <div className="flex justify-between gap-3"><dt className="text-ink-soft">Usuário</dt><dd className="font-semibold">@{p.username}</dd></div>}
          </dl>
        </Secao>
        <Secao titulo="Formas de entrar" icone={KeyRound}>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between gap-3"><span>E-mail e senha</span><span className={`font-semibold ${p.temSenha ? "text-ok" : "text-ink-soft"}`}>{p.temSenha ? "Definida" : "Sem senha (crie ao lado)"}</span></li>
            <li className="flex justify-between gap-3"><span>Google</span><span className="font-semibold text-ink-soft">Em breve</span></li>
          </ul>
        </Secao>
      </div>
    </div>
  );
}

const dataBr = (iso: string | null) => (iso ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${iso.replace(" ", "T")}Z`)) : null);
const dataHoraBr = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${iso.replace(" ", "T")}Z`));

function CartaoNovidades({ inicial }: { inicial: boolean }) {
  const f = useFetcher();
  const enviado = f.formData ? f.formData.get("aceito") === "1" : null;
  const ligado = enviado ?? inicial;
  return (
    <div className="space-y-3">
      <Interruptor ligado={ligado} ocupado={f.state !== "idle"} rotulo="Aceito receber novidades, recompensas e eventos" onMudar={(v) => f.submit({ intent: "marketing", aceito: v ? "1" : "0" }, { method: "post" })} />
      <p className="text-sm text-ink-soft">Hoje não enviamos e-mails de novidades. Se um dia enviarmos, será só para quem aceitar aqui. Você pode desistir a qualquer momento.</p>
    </div>
  );
}

function CartaoInteracao({ inicial }: { inicial: Privacidade }) {
  const f = useFetcher();
  const atual = (f.formData?.get("valor") as Privacidade | undefined) ?? inicial;
  return (
    <div role="radiogroup" aria-label="Quem pode interagir comigo" className="flex flex-wrap gap-2">
      {PRIVACIDADES.map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={atual === v}
          onClick={() => f.submit({ intent: "privacidade-interacao", valor: v }, { method: "post" })}
          className={`h-11 rounded-full px-4 text-sm font-semibold ${atual === v ? "bg-gradient-brand text-white shadow-glow" : "border border-line hover:bg-sunken"}`}
        >
          {ROTULO_PRIVACIDADE[v]}
        </button>
      ))}
    </div>
  );
}

function ListaBloqueados({ itens }: { itens: Bloqueado[] }) {
  const f = useFetcher();
  if (itens.length === 0) return <p className="text-sm text-ink-soft">Você não bloqueou ninguém. Dá para bloquear pelo botão “…” no perfil da pessoa.</p>;
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {itens.map((b) => (
        <li key={b.username} className="flex items-center justify-between gap-3 p-3">
          <p className="min-w-0 truncate font-semibold">{b.nome} <span className="text-sm font-normal text-ink-soft">@{b.username}</span></p>
          <button type="button" disabled={f.state !== "idle"} onClick={() => f.submit({ intent: "desbloquear", username: b.username }, { method: "post" })} className="h-10 shrink-0 rounded-full border border-line px-3 text-sm font-semibold hover:bg-sunken">
            Desbloquear
          </button>
        </li>
      ))}
    </ul>
  );
}

function CartaoAvisosEmail({ inicial }: { inicial: boolean }) {
  const f = useFetcher();
  const enviado = f.formData ? f.formData.get("aceito") === "1" : null;
  return (
    <div className="space-y-3">
      <Interruptor ligado={enviado ?? inicial} ocupado={f.state !== "idle"} rotulo="Avisos do Quarto e dos amigos por e-mail" onMudar={(v) => f.submit({ intent: "email-social", aceito: v ? "1" : "0" }, { method: "post" })} />
      <p className="text-sm text-ink-soft">Um resumo no domingo e um aviso quando uma sequência de 7 dias ou mais estiver para acabar. No máximo 2 e-mails por semana, e cada um tem o link para parar.</p>
    </div>
  );
}

function ExcluirConta({ exclusao, r }: { exclusao: Exclusao; r?: Resp }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const busy = useNavigation().state === "submitting";
  const [frase, setFrase] = useState("");
  const ate = exclusao ? dataBr(exclusao.venceEm) : null;
  useEffect(() => {
    if (r?.intent === "excluir-conta" && !r.ok) dlg.current?.showModal();
  }, [r]);
  if (exclusao) {
    return (
      <Secao id="excluir-conta" titulo="Exclusão da conta pedida" icone={Trash2} perigo>
        {r?.intent === "cancelar-exclusao" && !r.ok && <Notice tone="erro">{r.erro}</Notice>}
        <p className="rounded-xl border border-warn/40 bg-warn-soft p-3 text-sm font-semibold text-warn">Sua conta será excluída em {ate}. Até lá, seu perfil está fora do ar.</p>
        <p className="text-sm text-ink-soft">Se mudou de ideia, cancele agora. Depois dessa data, os dados pessoais são apagados e não dá para voltar atrás.</p>
        <Form method="post">
          <input type="hidden" name="intent" value="cancelar-exclusao" />
          <SubmitButton busy={busy} busyLabel="Cancelando..." className="h-11">Cancelar exclusão</SubmitButton>
        </Form>
      </Secao>
    );
  }
  const pronto = frase.trim() === "EXCLUIR";
  return (
    <Secao id="excluir-conta" titulo="Excluir minha conta" descricao="Você tem 7 dias para desistir." icone={Trash2} perigo>
      <button type="button" onClick={() => dlg.current?.showModal()} className="inline-flex h-11 items-center gap-2 rounded-full border border-brand/50 px-4 font-bold text-brand dark:text-glow">
        <Trash2 className="size-4" aria-hidden /> Excluir conta…
      </button>
      <dialog ref={dlg} aria-labelledby="excluir-titulo" className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/50">
        <Form method="post" className="space-y-4 p-5 sm:p-6">
          <input type="hidden" name="intent" value="excluir-conta" />
          <h2 id="excluir-titulo" className="font-display text-lg font-bold">Excluir minha conta</h2>
          <ul className="space-y-2 text-sm">
            {["Seu perfil sai do ar na hora.", "Em 7 dias seus dados pessoais são apagados e não dá para voltar atrás.", "Seus posts do blog são apagados. Seus comentários ficam como “Conta excluída”.", "AP Coins, Rubis, figurinhas e itens se perdem.", "Registros que a lei manda guardar (compras e consentimentos) ficam pelo prazo legal, sem seus dados pessoais."].map((t) => (
              <li key={t} className="flex gap-2"><XCircle className="mt-0.5 size-4 shrink-0 text-brand dark:text-glow" aria-hidden /> {t}</li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">Quer guardar uma cópia? Baixe seus dados antes, no cartão “Seus dados”.</p>
          {r?.intent === "excluir-conta" && !r.ok && <Notice tone="erro">{r.erro}</Notice>}
          <div>
            <label htmlFor="frase" className="mb-1.5 block font-semibold">Digite EXCLUIR para confirmar</label>
            <input id="frase" name="frase" value={frase} onChange={(e) => setFrase(e.target.value)} autoComplete="off" className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none" />
          </div>
          <PasswordField label="Sua senha" name="senha" autoComplete="current-password" maxLength={200} />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dlg.current?.close()} className="h-11 rounded-full border border-line px-5 font-bold hover:bg-sunken">Cancelar</button>
            <button type="submit" disabled={!pronto || busy} className="h-11 rounded-full bg-brand px-5 font-bold text-brand-ink disabled:opacity-50">Excluir conta</button>
          </div>
        </Form>
      </dialog>
    </Secao>
  );
}

function AbaPrivacidade({ p, d, exclusao, social, avisosEmail, r }: { p: Perfil; d: DadosPrivacidade; exclusao: Exclusao; social: { interacao: Privacidade; bloqueados: Bloqueado[] } | null; avisosEmail: boolean | null; r?: Resp }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Secao id="cookies" titulo="Cookies neste aparelho" descricao="A escolha vale só para este navegador." icone={Cookie}>
          <CookiesAparelho />
        </Secao>
        {social && (
          <>
            <Secao id="interacao" titulo="Quem pode interagir comigo" descricao="Vale para as interações do boneco no Quarto Otaku." icone={Users}>
              <CartaoInteracao inicial={social.interacao} />
            </Secao>
            <Secao id="bloqueados" titulo="Pessoas bloqueadas" icone={Ban}>
              <ListaBloqueados itens={social.bloqueados} />
            </Secao>
          </>
        )}
        <Secao id="novidades" titulo="E-mails de novidades" icone={Mail}>
          <CartaoNovidades inicial={d.marketing} />
        </Secao>
        {avisosEmail !== null && (
          <Secao id="avisos-quarto" titulo="E-mails do Quarto e dos amigos" icone={Mail}>
            <CartaoAvisosEmail inicial={avisosEmail} />
          </Secao>
        )}
        <Secao id="seus-dados" titulo="Seus dados" descricao="Uma cópia do que guardamos da sua conta, em JSON (LGPD)." icone={Download}>
          <p className="text-sm text-ink-soft">Vem dentro: conta e perfil, carteira e extrato, figurinhas, seus posts e comentários, salvos, quem você segue, quem segue você e quem você bloqueou, animes favoritos, check-ins, notificações, aparelhos e consentimentos. Nunca a senha.</p>
          <a href="/configuracoes/dados" className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 font-bold hover:bg-sunken">
            <Download className="size-4" aria-hidden /> Baixar meus dados
          </a>
        </Secao>
        <ExcluirConta exclusao={exclusao} r={r} />
      </div>
      <div className="space-y-6">
        <Secao titulo="Documentos" icone={Shield}>
          <ul className="space-y-2">
            <li>
              <Link to="/legal/termos" className="block rounded-xl border border-line p-3 hover:border-brand/40">
                <span className="font-semibold">Termos de Uso</span>
                <span className="block text-xs text-ink-soft">{d.termos.aceitoEm ? `Aceitos em ${dataBr(d.termos.aceitoEm)}` : "Ainda não aceitos"}{d.termos.versao ? ` · versão ${d.termos.versao}` : ""}</span>
              </Link>
            </li>
            <li>
              <Link to="/legal/privacidade" className="block rounded-xl border border-line p-3 hover:border-brand/40">
                <span className="font-semibold">Política de Privacidade</span>
                <span className="block text-xs text-ink-soft">Versão atual {d.versaoAtual}</span>
              </Link>
            </li>
          </ul>
          <Link to="/legal/cookies" className="text-sm font-semibold text-link hover:underline">Política de Cookies</Link>
        </Secao>
        <Secao id="consentimentos" titulo="Histórico de consentimentos" icone={History}>
          {d.consentimentos.length === 0 ? (
            <p className="text-sm text-ink-soft">Nenhum registro ainda.</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.consentimentos.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5 py-2.5">
                  {c.granted ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-hidden />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{nomeProposito(c.purpose)}</p>
                    <p className="text-xs text-ink-soft">{c.granted ? "Concedido" : "Recusado"} · {dataHoraBr(c.em)}</p>
                  </div>
                  <span className="font-mono text-[11px] text-ink-soft">{c.version}</span>
                </li>
              ))}
            </ul>
          )}
          {d.totalConsentimentos > d.consentimentos.length && (
            <Link to="/configuracoes?aba=privacidade&mais=1" preventScrollReset className="text-sm font-semibold text-link hover:underline">Ver mais</Link>
          )}
        </Secao>
      </div>
    </div>
  );
}

export default function Configuracoes({ loaderData, actionData }: Route.ComponentProps) {
  const { p, aba, aparelhos, privacidade, exclusao, social, avisosEmail } = loaderData;
  const [, setSp] = useSearchParams();
  const r = actionData && "intent" in actionData ? actionData : undefined;
  return (
    <>
      <PageHeader label="Sua conta" title="Editar" destaque="perfil" intro="Como as pessoas veem você e como sua conta funciona.">
        {p.username && (
          <Link to={`/u/${p.username}`} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken">
            <ExternalLink className="size-4" aria-hidden /> Ver meu perfil
          </Link>
        )}
      </PageHeader>
      <Pagina semTopo>
        <AbasPerfil abas={ABAS} ativa={aba} rotulo="Seções da conta" onMudar={(c) => setSp({ aba: c }, { replace: true, preventScrollReset: true })} />
        <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} tabIndex={-1}>
          {aba === "perfil" && <AbaPerfil p={p} r={r} />}
          {aba === "conta" && <AbaConta p={p} aparelhos={aparelhos} r={r} />}
          {aba === "privacidade" && privacidade && <AbaPrivacidade p={p} d={privacidade} exclusao={exclusao} social={social} avisosEmail={avisosEmail} r={r} />}
        </div>
      </Pagina>
    </>
  );
}
