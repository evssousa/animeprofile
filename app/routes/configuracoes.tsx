// Editar perfil e conta (/configuracoes?aba=perfil|conta|privacidade). Só para quem está logado. Foto e capa vão por /configuracoes/foto.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { data, Form, Link, redirect, useBlocker, useFetcher, useNavigation, useSearchParams } from "react-router";
import { Ban, Cake, CheckCircle2, Cookie, Crown, Download, FileText, KeyRound, Link2, LogOut, Mail, MapPin, MessageCircle, MessagesSquare, Monitor, PartyPopper, ShieldCheck, Smartphone, Smile, Sparkles, Trash2, UserPlus, UserRound, Users, XCircle } from "lucide-react";
import type { Route } from "./+types/configuracoes";
import { PageHeader } from "~/components/PageHeader";
import { Pagina } from "~/components/layout/Pagina";
import { AbasPerfil, type Aba } from "~/components/perfil/AbasPerfil";
import { BarraSalvar } from "~/components/conta/BarraSalvar";
import { CampoUsername } from "~/components/conta/CampoUsername";
import { EditorMarkdown } from "~/components/conta/EditorMarkdown";
import { RedesLinks } from "~/components/conta/RedesLinks";
import { TopAnimes, type AnimeFav } from "~/components/conta/TopAnimes";
import { PalcoEditar } from "~/components/conta/PalcoEditar";
import { SecoesConta, type ItemSecao } from "~/components/conta/SecoesConta";
import { useEnviarFoto } from "~/components/conta/useEnviarFoto";
import { Interruptor } from "~/components/Interruptor";
import { Notice, PasswordField, SubmitButton, TextField } from "~/components/form";
import { useSistemas } from "~/components/layout/UserMenu";
import { Img } from "~/components/stickers";
import { limparUsuario, REDES, redesPublicas, type LinkRede } from "~/lib/perfil/redes";
import { filtrarVisual } from "~/lib/loja/recursos";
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
import { Barra } from "~/components/base";
import { ACAO } from "~/components/perfil/CabecalhoPerfil";
import { cancelarExclusao, definirMarketing, definirMostrarMomentos, definirNasSugestoes, definirPrivacidadeInteracao, definirPrivacidadeMensagens, lerMostrarMomentos, lerNasSugestoes, lerPrivacidadeInteracao, lerPrivacidadeMensagens, lerExclusao, lerPrivacidade, pedirExclusao, type Exclusao } from "~/server/perfil/privacidade.server";
import { nomeProposito } from "~/lib/legal";
import { ESCOLHAS_PRIVACIDADE, PRIVACIDADES as PRIVACIDADES_MENSAGENS, type Privacidade as PrivacidadeMensagens } from "~/lib/mensagens";
import { CookiesAparelho } from "~/components/conta/CookiesAparelho";
import { listarAparelhos, pedirTrocaEmail, sairDoAparelho, sairDosOutros } from "~/server/perfil/conta.server";
import { enviarLinkSenha } from "~/server/auth/emails.server";
import { criarTokenSenha } from "~/server/auth/tokens.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { visuaisDe } from "~/server/loja/visual.server";
import { quartoNoPerfil } from "~/server/mundo/social.server";
import { sameOrigin } from "~/server/http.server";
import { meuPerfil, sairDeTodos, salvarPerfil, trocarSenha } from "~/server/perfil/perfil.server";

const CorpoDoBoneco = lazy(() => import("~/components/mundo/CorpoDoBoneco"));

const TOPO = {
  perfil: { title: "Editar", destaque: "perfil", intro: "Mude aqui e veja na hora como fica para quem visita." },
  conta: { title: "Entrada e", destaque: "segurança", intro: "Seu e-mail, sua senha e onde a conta está aberta." },
  privacidade: { title: "Sua", destaque: "privacidade", intro: "Quem fala com você, o que enviamos e o que guardamos." },
} as const;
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
    ? { interacao: await lerPrivacidadeInteracao(u.userId), nasSugestoes: await lerNasSugestoes(u.userId), bloqueados: await bloqueados(u.userId) }
    : null;
  const mensagens = aba === "privacidade" && (await abertoParaConta(u.userId, "mensagens")) ? await lerPrivacidadeMensagens(u.userId) : null;
  const momentos = aba === "privacidade" && (await abertoParaConta(u.userId, "feed")) ? await lerMostrarMomentos(u.userId) : null;
  // Avisos por e-mail: só para quem enxerga o quarto.
  const avisosEmail = aba === "privacidade" && (await abertoParaConta(u.userId, "quarto")) ? await lerEmailSocial(u.userId) : null;
  // O topo ao vivo da aba Perfil: o mesmo visual da Loja e o mesmo boneco da página pública.
  const [abertos, quarto] = aba === "perfil"
    ? await Promise.all([recursosAbertos(request), p.username && (await abertoParaConta(u.userId, "quarto")) ? quartoNoPerfil(p.username).catch(() => null) : null])
    : [new Set<never>(), null];
  const bruto = abertos.size ? ((await visuaisDe([u.userId]).catch(() => null))?.[u.userId] ?? null) : null;
  const palco = { visual: bruto ? filtrarVisual(bruto, abertos) : null, boneco: quarto?.corpo ?? null, retrato: quarto?.retrato ?? null, montar: quarto && !quarto.corpo ? quarto.boneco : null };
  return { p, aba, aparelhos, privacidade, exclusao, social, mensagens, momentos, avisosEmail, palco };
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
  if (intent === "privacidade-mensagens") {
    const ok = await definirPrivacidadeMensagens(u.userId, f.get("valor"));
    return ok ? { intent, ok: true } : { intent, ok: false, erro: "Escolha inválida." };
  }
  if (intent === "nas-sugestoes") {
    await definirNasSugestoes(u.userId, f.get("aceito") === "1");
    return { intent, ok: true };
  }
  if (intent === "mostrar-momentos") {
    await definirMostrarMomentos(u.userId, f.get("aceito") === "1");
    return { intent, ok: true };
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
const select = "min-h-12 w-full rounded-2xl border border-line bg-surface px-4 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none aria-[invalid=true]:border-brand";
const inputCls = select;

/** Onde fica cada campo que o servidor pode recusar. */
const SECAO_DO_CAMPO: Record<string, string> = { nome: "identidade", username: "identidade", bio: "identidade", animes: "top-animes", sobre: "sobre-mim", aniversario: "detalhes", genero: "detalhes", local: "detalhes", redes: "redes" };
type Palco = Route.ComponentProps["loaderData"]["palco"];

function AbaPerfil({ p, palco, r }: { p: Perfil; palco: Palco; r?: Resp }) {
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
  const foto = useEnviarFoto("avatar", p.avatar);
  const capa = useEnviarFoto("capa", p.capa);
  const [corpoNovo, setCorpoNovo] = useState<string | null>(null);
  const [pedida, setPedida] = useState<{ id: string; vez: unknown } | null>(null);
  // Campo recusado pelo servidor: abre a seção dele.
  useEffect(() => {
    if (r?.intent === "perfil" && !r.ok && r.campo && SECAO_DO_CAMPO[r.campo]) setPedida({ id: SECAO_DO_CAMPO[r.campo], vez: r });
  }, [r]);
  const redes = v.redes.filter((x) => x.usuario.trim()).map((x) => ({ ...x, usuario: limparUsuario(x.usuario) }));
  const passos: { feito: boolean; texto: string; ir: () => void }[] = [
    { feito: !!foto.url, texto: "Escolher uma foto", ir: foto.escolher },
    { feito: !!capa.url, texto: "Escolher a capa", ir: capa.escolher },
    { feito: !!v.bio.trim(), texto: "Escrever a bio", ir: () => setPedida({ id: "identidade", vez: {} }) },
    { feito: v.animes.length >= 5, texto: "Completar o Top 5", ir: () => setPedida({ id: "top-animes", vez: {} }) },
    { feito: !!v.sobre.trim(), texto: "Contar sobre você", ir: () => setPedida({ id: "sobre-mim", vez: {} }) },
  ];
  const feitos = passos.filter((x) => x.feito).length;
  const proximo = passos.find((x) => !x.feito);
  const erroP = (campo: string) => erroDe(campo) && <p className="mt-1.5 text-[0.9rem] font-medium text-link">{erroDe(campo)}</p>;
  const itens: ItemSecao[] = [
    {
      id: "identidade", titulo: "Nome e bio", icone: Smile, resumo: [norm.nome(v.nome) || "Sem nome", v.username && `@${norm.username(v.username)}`].filter(Boolean).join(", "), descricao: "Como você aparece no perfil e nos comentários.",
      conteudo: (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField label="Nome" name="nome" value={v.nome} onChange={(e) => set("nome")(e.target.value)} maxLength={LIMITES.nome} error={erroDe("nome")} />
            <CampoUsername
              valor={v.username}
              original={p.username ?? ""}
              onChange={set("username")}
              travado={!!p.usernameLivreEm}
              erro={erroDe("username")}
              hint={p.usernameLivreEm ? `Você poderá trocar o @ depois de ${new Intl.DateTimeFormat("pt-BR").format(new Date(p.usernameLivreEm))}.` : "Dá para trocar 1 vez a cada 30 dias."}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <label htmlFor="bio" className="font-semibold">Bio</label>
              <span className={`text-sm tabular-nums ${contBio >= LIMITES.bio ? "font-semibold text-link" : contBio >= LIMITES.bio * 0.9 ? "font-semibold text-warn" : "text-ink-soft"}`}>{contBio} de {LIMITES.bio}</span>
            </div>
            <textarea id="bio" name="bio" rows={3} maxLength={LIMITES.bio} value={v.bio} onChange={(e) => set("bio")(e.target.value)} placeholder="Uma ou duas frases sobre você" aria-invalid={erroDe("bio") ? true : undefined} className={`${inputCls} resize-y`} />
            {erroP("bio")}
          </div>
          {foto.url && <button type="button" onClick={foto.remover} disabled={foto.enviando} className="-my-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink"><Trash2 className="size-4" aria-hidden /> Remover a foto de perfil</button>}
        </>
      ),
    },
    {
      id: "top-animes", titulo: "Animes favoritos", icone: Crown, resumo: v.animes.length === 0 ? "Escolha o seu Top 5" : v.animes.length < 5 ? `${v.animes.length} de 5 no Top 5` : v.animes.length === 5 ? "Top 5 completo" : `Top 5 e mais ${v.animes.length - 5}`,
      conteudo: (
        <>
          <input type="hidden" name="animes" value={JSON.stringify(v.animes.map((a) => a.id))} />
          {erroP("animes")}
          <TopAnimes lista={v.animes} onChange={set("animes")} />
        </>
      ),
    },
    ...(figurinhasAbertas ? [{
      id: "vitrine", titulo: "Figurinhas em destaque", icone: Sparkles, resumo: p.vitrine.length ? `${p.vitrine.length} de 6 fixadas` : "Aparecem as mais raras", descricao: "Abra uma figurinha no álbum e toque em Fixar. Nos lugares vazios entram as suas mais raras.",
      conteudo: (
        <>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {p.vitrine.map((f) => <li key={f.id}><Img src={f.thumb} name={f.nome} className="aspect-[3/4] w-full rounded-xl" /></li>)}
            {Array.from({ length: Math.max(0, 6 - p.vitrine.length) }, (_, k) => <li key={k} aria-hidden className="grid aspect-[3/4] place-items-center rounded-xl bg-sunken font-display text-xl font-bold text-ink-soft">{p.vitrine.length + k + 1}</li>)}
          </ul>
          <Link to="/figurinhas" className={ACAO}>Escolher nos álbuns</Link>
        </>
      ),
    }] : []),
    {
      id: "sobre-mim", titulo: "Sobre mim", icone: MessageCircle, resumo: v.sobre.trim().replace(/[#*_>`~]/g, "").slice(0, 60) || "Um texto maior sobre você", descricao: "Aparece no fim do seu perfil, com espaço para contar mais.",
      conteudo: <EditorMarkdown valor={v.sobre} onChange={set("sobre")} max={LIMITES.sobre} erro={erroDe("sobre")} />,
    },
    {
      id: "detalhes", titulo: "Aniversário e cidade", icone: Cake, resumo: [v.aniversario && diaEMes(v.aniversario), v.local.trim(), rotuloGenero(v.genero)].filter(Boolean).join(", ") || "Tudo opcional", descricao: "Tudo opcional. O ano do aniversário nunca aparece para ninguém.",
      conteudo: (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="aniversario" className="mb-1.5 block font-semibold">Aniversário</label>
              <input id="aniversario" name="aniversario" type="date" min="1900-01-01" max={hoje} value={v.aniversario} onChange={(e) => set("aniversario")(e.target.value)} aria-invalid={erroDe("aniversario") ? true : undefined} className={inputCls} />
              {erroP("aniversario")}
              <input type="hidden" name="mostrarAniversario" value={v.mostrar && v.aniversario ? "1" : "0"} />
              <div className="mt-1.5"><Interruptor ligado={v.mostrar && !!v.aniversario} disabled={!v.aniversario} rotulo="Mostrar dia e mês no perfil" onMudar={set("mostrar")} /></div>
            </div>
            <div>
              <label htmlFor="genero" className="mb-1.5 block font-semibold">Gênero</label>
              <select id="genero" name="genero" value={v.genero} onChange={(e) => set("genero")(e.target.value)} aria-invalid={erroDe("genero") ? true : undefined} className={select}>
                {GENEROS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
              {erroP("genero")}
            </div>
          </div>
          <div>
            <label htmlFor="local" className="mb-1.5 block font-semibold">Cidade</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
              <input id="local" name="local" value={v.local} onChange={(e) => set("local")(e.target.value)} maxLength={LIMITES.local} placeholder="Ex.: Recife, PE" aria-invalid={erroDe("local") ? true : undefined} className={`${inputCls} !pl-11`} />
            </div>
            {erroP("local") || <p className="mt-1.5 text-[0.9rem] text-ink-soft">Só cidade e estado, nunca o endereço.</p>}
          </div>
        </>
      ),
    },
    {
      id: "redes", titulo: "Redes", icone: Link2, resumo: redes.map((x) => REDES.find((y) => y.id === x.rede)?.nome).join(", ") || "Instagram, TikTok, MyAnimeList…", descricao: "Digite só o seu usuário. O link é montado sozinho.",
      conteudo: (
        <>
          <input type="hidden" name="redes" value={JSON.stringify(v.redes)} />
          <RedesLinks lista={v.redes} onChange={set("redes")} erro={erroDe("redes")} />
        </>
      ),
    },
  ];
  return (
    <>
      <PalcoEditar
        p={{ username: norm.username(v.username) || (p.username ?? "usuario"), nome: norm.nome(v.nome) || "Seu nome", bio: v.bio.trim() || null, avatar: foto.url ?? palco.retrato, capa: capa.url, nivel: p.nivel, premium: false, redes: redesPublicas(redes) }}
        visual={palco.visual} boneco={corpoNovo ?? palco.boneco} foto={foto} capa={capa} comBoneco={sistemas("quarto").visivel} comLoja={lojaAberta} link={p.username ? `/u/${p.username}` : null}
      />
      {/* Boneco ainda sem foto de corpo inteiro: o navegador tira uma vez, como no perfil. */}
      {palco.montar && !corpoNovo && <Suspense fallback={null}><CorpoDoBoneco boneco={palco.montar} onPronto={setCorpoNovo} /></Suspense>}
      <Form method="post" className="mt-7 lg:mt-10">
        <input type="hidden" name="intent" value="perfil" />
        {r?.intent === "perfil" && !r.ok && r.erro && !(r.campo && SECAO_DO_CAMPO[r.campo]) && <div className="mb-4"><Notice tone="erro">{r.erro}</Notice></div>}
        <SecoesConta
          rotulo="O que editar"
          itens={itens}
          pedida={pedida}
          topo={proximo && (
            <div className="mb-1.5 px-1 lg:mb-5 lg:px-3">
              <Barra valor={feitos} max={passos.length} rotulo="Perfil montado" fina />
              <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                <span className="text-ink-soft">{feitos} de {passos.length} prontos</span>
                <button type="button" onClick={proximo.ir} className="min-h-10 font-semibold text-link hover:underline">{proximo.texto}</button>
              </p>
            </div>
          )}
        />
        <BarraSalvar mudou={mudou} salvando={salvando} salvo={r?.intent === "perfil" && r.ok} erro={r?.intent === "perfil" && !r.ok && r.campo ? "Confira o campo em vermelho" : null} onDescartar={() => setV(inicial())} />
      </Form>
    </>
  );
}

function AbaConta({ p, aparelhos, r }: { p: Perfil; aparelhos: Aparelho[]; r?: Resp }) {
  const busy = useNavigation().state === "submitting";
  const [trocando, setTrocando] = useState(false);
  const desde = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${p.desde.replace(" ", "T")}Z`));
  const campo = "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none";
  const outros = aparelhos.filter((a) => !a.atual).length;
  const itens: ItemSecao[] = [
    {
      id: "email", titulo: "E-mail", icone: Mail, resumo: p.email, descricao: "É com ele que você entra e recebe nossos avisos.",
      conteudo: (
        <>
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
        </>
      ),
    },
    p.temSenha ? {
      id: "senha", titulo: "Senha", icone: KeyRound, resumo: "Definida", descricao: "Use pelo menos 8 caracteres.",
      conteudo: (
        <>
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
              <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full sm:w-auto sm:self-start">Trocar senha</SubmitButton>
            </Form>
        </>
      ),
    } : {
      id: "senha", titulo: "Senha", icone: KeyRound, resumo: "Falta criar", descricao: "Sua conta ainda não tem senha. Enviamos um link para o seu e-mail.",
      conteudo: (
        <>
            <Form method="post" className="flex flex-col gap-3">
              <input type="hidden" name="intent" value="criar-senha" />
              {r?.intent === "criar-senha" && (r.ok ? <Notice tone="ok">{r.msg}</Notice> : <Notice tone="erro">{r.erro}</Notice>)}
              <SubmitButton busy={busy} busyLabel="Enviando..." className="h-12 w-full sm:w-auto sm:self-start">Enviar o link</SubmitButton>
            </Form>
        </>
      ),
    },
    {
      id: "aparelhos", titulo: "Aparelhos", icone: Monitor, resumo: outros === 0 ? "Só este" : `Este e mais ${outros}`, descricao: "Onde sua conta está aberta agora.",
      conteudo: (
        <>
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
                  {!a.atual && (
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
              <button type="submit" className="min-h-11 text-sm font-semibold text-brand underline dark:text-glow">Sair de todos (inclusive deste)</button>
            </Form>
          </div>
        </>
      ),
    },
  ];
  return <SecoesConta rotulo="Seções da conta" itens={itens} inicial={p.temSenha ? undefined : "senha"} rodape={<>Conta criada em {desde}</>} />;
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

function CartaoMensagens({ inicial }: { inicial: PrivacidadeMensagens }) {
  const f = useFetcher();
  const atual = (f.formData?.get("valor") as PrivacidadeMensagens | undefined) ?? inicial;
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Quem pode começar uma conversa comigo" className="grid gap-2">
        {PRIVACIDADES_MENSAGENS.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={atual === v}
            onClick={() => f.submit({ intent: "privacidade-mensagens", valor: v }, { method: "post" })}
            className={`rounded-2xl border p-3 text-left ${atual === v ? "border-brand bg-brand-soft" : "border-line hover:bg-sunken"}`}
          >
            <span className="block font-semibold">{ESCOLHAS_PRIVACIDADE[v].nome}</span>
            <span className="block text-sm text-ink-soft">{ESCOLHAS_PRIVACIDADE[v].efeito}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-soft">Vale para começar. Conversas que já existem continuam até alguém bloquear.</p>
    </div>
  );
}

function CartaoSugestoes({ inicial }: { inicial: boolean }) {
  const f = useFetcher();
  const enviado = f.formData ? f.formData.get("aceito") === "1" : null;
  return (
    <div className="space-y-3">
      <Interruptor ligado={enviado ?? inicial} ocupado={f.state !== "idle"} rotulo="Aparecer nas sugestões de pessoas" onMudar={(v) => f.submit({ intent: "nas-sugestoes", aceito: v ? "1" : "0" }, { method: "post" })} />
      <p className="text-sm text-ink-soft">Quem gosta dos mesmos animes encontra você mais fácil. Desligado, seu perfil continua no ar, só não é sugerido.</p>
    </div>
  );
}

function CartaoMomentos({ inicial }: { inicial: boolean }) {
  const f = useFetcher();
  const enviado = f.formData ? f.formData.get("aceito") === "1" : null;
  return (
    <div className="space-y-3">
      <Interruptor ligado={enviado ?? inicial} ocupado={f.state !== "idle"} rotulo="Mostrar minhas conquistas no Feed" onMudar={(v) => f.submit({ intent: "mostrar-momentos", aceito: v ? "1" : "0" }, { method: "post" })} />
      <p className="text-sm text-ink-soft">Álbum completo, 30 dias de check-in, figurinha lendária e post no Blog. Ficam no quadro por até 3 dias, e quem vê pode dar parabéns.</p>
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

function ExcluirConta({ exclusao, r, comMensagens }: { comMensagens: boolean; exclusao: Exclusao; r?: Resp }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const busy = useNavigation().state === "submitting";
  const [frase, setFrase] = useState("");
  const ate = exclusao ? dataBr(exclusao.venceEm) : null;
  useEffect(() => {
    if (r?.intent === "excluir-conta" && !r.ok) dlg.current?.showModal();
  }, [r]);
  if (exclusao) {
    return (
      <>
        {r?.intent === "cancelar-exclusao" && !r.ok && <Notice tone="erro">{r.erro}</Notice>}
        <p className="rounded-xl border border-warn/40 bg-warn-soft p-3 text-sm font-semibold text-warn">Sua conta será excluída em {ate}. Até lá, seu perfil está fora do ar.</p>
        <p className="text-sm text-ink-soft">Se mudou de ideia, cancele agora. Depois dessa data, os dados pessoais são apagados e não dá para voltar atrás.</p>
        <Form method="post">
          <input type="hidden" name="intent" value="cancelar-exclusao" />
          <SubmitButton busy={busy} busyLabel="Cancelando..." className="h-11">Cancelar exclusão</SubmitButton>
        </Form>
      </>
    );
  }
  const pronto = frase.trim() === "EXCLUIR";
  return (
    <>
      <button type="button" onClick={() => dlg.current?.showModal()} className="inline-flex h-11 items-center gap-2 rounded-full border border-brand/50 px-4 font-bold text-brand dark:text-glow">
        <Trash2 className="size-4" aria-hidden /> Excluir conta…
      </button>
      <dialog ref={dlg} aria-labelledby="excluir-titulo" className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/50">
        <Form method="post" className="space-y-4 p-5 sm:p-6">
          <input type="hidden" name="intent" value="excluir-conta" />
          <h2 id="excluir-titulo" className="font-display text-lg font-bold">Excluir minha conta</h2>
          <ul className="space-y-2 text-sm">
            {["Seu perfil sai do ar na hora.", "Em 7 dias seus dados pessoais são apagados e não dá para voltar atrás.", "Suas publicações são apagadas. Seus comentários ficam como “Conta excluída”.", ...(comMensagens ? ["As mensagens que você mandou são apagadas. A outra pessoa fica com o que ela escreveu."] : []), "AP Coins, Rubis, figurinhas e itens se perdem.", "Registros que a lei manda guardar (compras e consentimentos) ficam pelo prazo legal, sem seus dados pessoais."].map((t) => (
              <li key={t} className="flex gap-2"><XCircle className="mt-0.5 size-4 shrink-0 text-brand dark:text-glow" aria-hidden /> {t}</li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">Quer guardar uma cópia? Baixe seus dados antes, em “Seus dados”.</p>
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
    </>
  );
}

function AbaPrivacidade({ p, d, exclusao, social, mensagens, momentos, avisosEmail, r }: { mensagens: PrivacidadeMensagens | null; momentos: boolean | null; p: Perfil; d: DadosPrivacidade; exclusao: Exclusao; social: { interacao: Privacidade; nasSugestoes: boolean; bloqueados: Bloqueado[] } | null; avisosEmail: boolean | null; r?: Resp }) {
  const itens: ItemSecao[] = [
    ...(social ? [
      { id: "interacao", titulo: "Quem pode interagir", icone: Users, resumo: ROTULO_PRIVACIDADE[social.interacao], descricao: "Vale para as interações do boneco no Quarto Otaku.", conteudo: <CartaoInteracao inicial={social.interacao} /> },
      { id: "sugestoes", titulo: "Sugestões de pessoas", icone: UserPlus, resumo: social.nasSugestoes ? "Você aparece" : "Você não aparece", conteudo: <CartaoSugestoes inicial={social.nasSugestoes} /> },
      { id: "bloqueados", titulo: "Pessoas bloqueadas", icone: Ban, resumo: social.bloqueados.length ? `${social.bloqueados.length} ${social.bloqueados.length === 1 ? "pessoa" : "pessoas"}` : "Ninguém", conteudo: <ListaBloqueados itens={social.bloqueados} /> },
    ] : []),
    ...(mensagens ? [{ id: "mensagens", titulo: "Mensagens", icone: MessagesSquare, resumo: ESCOLHAS_PRIVACIDADE[mensagens].nome, descricao: "Quem pode começar uma conversa comigo.", conteudo: <CartaoMensagens inicial={mensagens} /> }] : []),
    ...(momentos !== null ? [{ id: "conquistas", titulo: "Conquistas no Feed", icone: PartyPopper, resumo: momentos ? "Aparecem para todos" : "Só você sabe", conteudo: <CartaoMomentos inicial={momentos} /> }] : []),
    {
      id: "emails", titulo: "E-mails", icone: Mail, resumo: [d.marketing && "Novidades", avisosEmail && "Quarto e amigos"].filter(Boolean).join(", ") || "Só os essenciais", descricao: "Os avisos de segurança da conta chegam sempre.",
      conteudo: (
        <div className="grid gap-6">
          {avisosEmail !== null && <CartaoAvisosEmail inicial={avisosEmail} />}
          <CartaoNovidades inicial={d.marketing} />
        </div>
      ),
    },
    { id: "cookies", titulo: "Cookies", icone: Cookie, resumo: "Neste aparelho", descricao: "A escolha vale só para este navegador.", conteudo: <CookiesAparelho /> },
    {
      id: "seus-dados", titulo: "Seus dados", icone: Download, resumo: "Baixar uma cópia", descricao: "Uma cópia do que guardamos da sua conta, em JSON (LGPD).",
      conteudo: (
        <>
          <p className="text-sm text-ink-soft">Vem dentro: conta e perfil, carteira e extrato, figurinhas, seus posts e comentários, salvos, quem você segue, quem segue você e quem você bloqueou, animes favoritos, check-ins, notificações, aparelhos e consentimentos.{mensagens ? " Das mensagens, só o que você enviou." : ""} Nunca a senha.</p>
          <a href="/configuracoes/dados" className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 font-bold hover:bg-sunken">
            <Download className="size-4" aria-hidden /> Baixar meus dados
          </a>
        </>
      ),
    },
    {
      id: "documentos", titulo: "Termos e consentimentos", icone: FileText, resumo: d.termos.aceitoEm ? `Aceitos em ${dataBr(d.termos.aceitoEm)}` : "Termos ainda não aceitos",
      conteudo: (
        <>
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
          <Link to="/legal/cookies" className="inline-block py-1.5 text-sm font-semibold text-link hover:underline">Política de Cookies</Link>
          <h3 id="consentimentos" className="!mb-0 pt-2 font-display text-lg font-bold">Histórico</h3>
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
        </>
      ),
    },
    { id: "excluir-conta", titulo: exclusao ? "Exclusão pedida" : "Excluir conta", icone: Trash2, perigo: true, resumo: exclusao ? `Será excluída em ${dataBr(exclusao.venceEm)}` : "Com 7 dias para desistir", descricao: exclusao ? undefined : "Você tem 7 dias para desistir.", conteudo: <ExcluirConta exclusao={exclusao} r={r} comMensagens={mensagens !== null} /> },
  ];
  return <SecoesConta rotulo="Seções de privacidade" itens={itens} inicial={exclusao ? "excluir-conta" : undefined} />;
}

export default function Configuracoes({ loaderData, actionData }: Route.ComponentProps) {
  const { p, aba, aparelhos, privacidade, exclusao, social, mensagens, momentos, avisosEmail, palco } = loaderData;
  const [, setSp] = useSearchParams();
  const r = actionData && "intent" in actionData ? actionData : undefined;
  return (
    <>
      <PageHeader label="Sua conta" {...TOPO[aba]} />
      <Pagina semTopo>
        <AbasPerfil abas={ABAS} ativa={aba} rotulo="Seções da conta" className="mb-6" onMudar={(c) => setSp({ aba: c }, { replace: true, preventScrollReset: true })} />
        <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} tabIndex={-1}>
          {aba === "perfil" && <AbaPerfil p={p} palco={palco} r={r} />}
          {aba === "conta" && <AbaConta p={p} aparelhos={aparelhos} r={r} />}
          {aba === "privacidade" && privacidade && <AbaPrivacidade p={p} d={privacidade} exclusao={exclusao} social={social} mensagens={mensagens} momentos={momentos} avisosEmail={avisosEmail} r={r} />}
        </div>
      </Pagina>
    </>
  );
}
