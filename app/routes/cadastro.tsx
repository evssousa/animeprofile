// Criar conta (/cadastro). Sem a casca do site (ver root.tsx). O cadastro liga e desliga em /admin/sistemas. docs/plano-cadastro.md.
import { useEffect, useRef, useState } from "react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { AtSign, CalendarCheck, Check, Clock, EyeOff, Loader2, Mail, MailCheck, Sofa, Sparkles, UserPlus } from "lucide-react";
import type { Route } from "./+types/cadastro";
import { PACOTES } from "~/lib/economia/pacotes";
import { AuthMoldura } from "~/components/AuthMoldura";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO } from "~/components/base";
import { ForcaSenha } from "~/components/conta/ForcaSenha";
import { Honeypot, Notice, PasswordField, SubmitButton, TextField } from "~/components/form";
import { Turnstile } from "~/components/Turnstile";
import { useSistemas } from "~/components/layout/UserMenu";
import { dominioDe, sugerirDominio, usernameDoEmail, type ErrosCadastro } from "~/lib/cadastro";
import { campanhaAtual } from "~/lib/campanha";
import { safeRedirect } from "~/lib/safe-redirect";
import { SITE } from "~/lib/site";
import { isAdmin, temCookieAdmin } from "~/server/admin/auth.server";
import { carimbo } from "~/server/auth/anti-robo.server";
import { cadastroAberto, pedirCadastro, reenviarCadastro } from "~/server/auth/cadastro.server";
import { turnstileChaves } from "~/server/auth/turnstile.server";
import { getViewer } from "~/server/auth/viewer.server";
import { hasDatabase, query } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => [
  { title: "Criar conta | Anime Profile" },
  { name: "robots", content: "noindex, follow" },
  { tagName: "link", rel: "canonical", href: `${SITE.url}/cadastro` },
];

export async function loader({ request }: Route.LoaderArgs) {
  const sp = new URL(request.url).searchParams;
  // O admin com o cookie do painel vê a tela para testar; quem já tem sessão vai embora.
  const admin = temCookieAdmin(request) && (await isAdmin(request));
  if (!admin && (await getViewer(request))) throw redirect(safeRedirect(sp.get("redirect"), "/"));
  const modo = hasDatabase() ? await cadastroAberto(request) : null;
  let convite: { username: string; avatar: string | null } | null = null;
  const ref = (sp.get("ref") ?? "").trim().toUpperCase();
  if (modo && /^[A-Z0-9]{4,12}$/.test(ref)) {
    const [dono] = await query<{ username: string | null; avatar_url: string | null }>(
      "SELECT p.username, p.avatar_url FROM referral_codes r JOIN users u ON u.id = r.user_id AND u.status = 'ativo' JOIN profiles p ON p.id = r.user_id WHERE r.code = ?",
      [ref],
    );
    if (dono?.username) convite = { username: dono.username, avatar: dono.avatar_url };
  }
  return { modo, t: carimbo(), turnstile: modo ? (turnstileChaves()?.siteKey ?? null) : null, convite };
}

export async function action({ request }: Route.ActionArgs) {
  const vazio = { email: "", erros: {} as ErrosCadastro, sugestao: undefined as string | undefined, reenviado: false, t: undefined as string | undefined };
  if (!sameOrigin(request)) return data({ ...vazio, estado: "origem" as const }, { status: 403 });
  const form = await request.formData();
  const campo = (nome: string, max = 255) => String(form.get(nome) ?? "").slice(0, max);
  const email = campo("email").trim().toLowerCase();

  if (campo("intent") === "reenviar") {
    const r = await reenviarCadastro(request, email);
    return data({ ...vazio, email, estado: r.estado, reenviado: r.estado === "enviado" });
  }
  const r = await pedirCadastro(request, {
    email,
    username: campo("username", 40),
    senha: campo("senha", 210),
    idade: form.get("idade") === "on",
    marketing: form.get("novidades") === "on",
    isca: campo("site"),
    carimbo: campo("t", 60),
    turnstile: campo("cf-turnstile-response", 4000),
    ref: campo("ref", 20),
    redirect: campo("redirect", 300),
    campanha: campo("campanha", 40),
  });
  return data({
    ...vazio,
    email,
    estado: r.estado,
    erros: r.estado === "campos" ? r.erros : {},
    sugestao: r.estado === "campos" ? r.sugestao : undefined,
    // Carimbo já "maduro": depois de um "tente de novo", o segundo clique não pode cair na trava de pressa.
    t: r.estado === "robo" ? carimbo(Date.now() - 5000) : undefined,
  });
}

const AVISOS: Partial<Record<string, string>> = {
  robo: "Não conseguimos confirmar que você não é um robô. Tente de novo.",
  limite: "Muitos cadastros a partir desta rede ou deste e-mail. Tente de novo em 1 hora.",
  teto: "Muitos cadastros agora. Tente de novo mais tarde.",
  erro_email: "Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.",
  origem: "Pedido recusado. Recarregue a página e tente de novo.",
};

const WEBMAIL: Record<string, [string, string]> = {
  "gmail.com": ["Abrir o Gmail", "https://mail.google.com/"],
  "hotmail.com": ["Abrir o Outlook", "https://outlook.live.com/"],
  "outlook.com": ["Abrir o Outlook", "https://outlook.live.com/"],
  "live.com": ["Abrir o Outlook", "https://outlook.live.com/"],
  "yahoo.com": ["Abrir o Yahoo", "https://mail.yahoo.com/"],
  "yahoo.com.br": ["Abrir o Yahoo", "https://mail.yahoo.com/"],
  "icloud.com": ["Abrir o iCloud", "https://www.icloud.com/mail/"],
};

const secundario = `${BOTAO_SECUNDARIO} w-full disabled:opacity-60`;
const principal = `${BOTAO_MARCA_QUADRADO} h-12 w-full`;

export default function Cadastro({ loaderData, actionData }: Route.ComponentProps) {
  const [sp] = useSearchParams();
  const busy = useNavigation().state === "submitting";
  const estado = actionData?.estado;
  const [voltou, setVoltou] = useState<unknown>(null);
  const redirecionar = sp.get("redirect") ?? "";
  const linkLogin = redirecionar ? `/login?redirect=${encodeURIComponent(redirecionar)}` : "/login";
  const enviado = (estado === "enviado" || (estado === "erro_email" && !!actionData?.email)) && voltou !== actionData;
  const fechado = estado === "fechado" || (!loaderData.modo && !enviado);

  return (
    <AuthMoldura
      titulo="Criar conta"
      rodape={
        fechado ? null : (
          <p className="mt-6 text-center text-[0.95rem] text-ink-soft">
            Já tem conta?{" "}
            <Link to={linkLogin} className="font-semibold text-link underline">
              Entrar
            </Link>
          </p>
        )
      }
    >
      {loaderData.modo === "previa" && (
        <div role="status" className="mb-4 flex gap-2 rounded-xl border border-info/40 bg-info-soft px-3 py-2 text-[0.85rem] text-info">
          <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            <strong>Prévia</strong> · O cadastro está aberto só para você. Teste com um e-mail que não tenha conta.{" "}
            <Link to="/admin/sistemas" className="underline">
              Sistemas
            </Link>
          </p>
        </div>
      )}
      {enviado ? (
        <Enviado email={actionData!.email} falhou={estado === "erro_email"} reenviado={actionData!.reenviado} busy={busy} quando={actionData} onErrei={() => setVoltou(actionData)} />
      ) : fechado ? (
        <Fechado />
      ) : (
        <Formulario loaderData={loaderData} actionData={actionData} busy={busy} redirecionar={redirecionar} codigo={sp.get("ref") ?? ""} />
      )}
    </AuthMoldura>
  );
}

function Formulario({ loaderData, actionData, busy, redirecionar, codigo }: Pick<Route.ComponentProps, "loaderData" | "actionData"> & { busy: boolean; redirecionar: string; codigo: string }) {
  const sistema = useSistemas();
  const [email, setEmail] = useState(actionData?.email ?? "");
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [t, setT] = useState(loaderData.t);
  // Preenchido depois de abrir: o HTML do servidor sai vazio.
  const [campanha, setCampanha] = useState("");
  useEffect(() => setCampanha(campanhaAtual() ?? ""), []);
  const [conferencia, setConferencia] = useState<{ u: string; ok?: boolean; motivo?: string; sugestao?: string } | null>(null);
  const avisoRef = useRef<HTMLDivElement>(null);
  const aviso = actionData ? AVISOS[actionData.estado] : undefined;
  const erros = actionData?.erros ?? {};

  useEffect(() => {
    if (actionData?.t) setT(actionData.t);
    if (aviso) avisoRef.current?.focus();
  }, [actionData, aviso]);

  // Checagem do @ enquanto digita, com 400 ms de espera.
  useEffect(() => {
    if (username.length < 3) return setConferencia(null);
    const parar = new AbortController();
    const timer = setTimeout(() => {
      setConferencia({ u: username });
      fetch(`/api/cadastro/usuario?u=${encodeURIComponent(username)}`, { signal: parar.signal })
        .then((r) => r.json() as Promise<{ ok: boolean; motivo?: string; sugestao?: string }>)
        .then((r) => setConferencia({ u: username, ...r }))
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(timer);
      parar.abort();
    };
  }, [username]);

  const atual = conferencia?.u === username ? conferencia : null;
  const sugestao = atual?.sugestao ?? (erros.username ? actionData?.sugestao : undefined);
  const erroUsername = atual?.ok === false ? atual.motivo : atual?.ok ? undefined : erros.username;
  const corrigido = sugerirDominio(email);
  const pilulas = [
    { sid: "figurinhas" as const, icone: Sparkles, texto: `${PACOTES.gratis.quantas} figurinhas grátis` },
    { sid: "checkin" as const, icone: CalendarCheck, texto: "AP Coins todo dia" },
    { sid: "quarto" as const, icone: Sofa, texto: "Seu quarto em 3D" },
  ].filter((p) => sistema(p.sid).visivel);

  return (
    <>
      <h2 className="font-display text-[1.4rem] font-bold tracking-[-0.01em]">Crie sua conta</h2>
      <p className="mt-1 text-[0.92rem] text-ink-soft">Grátis. Só e-mail, @usuário e senha.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {pilulas.map(({ icone: Icone, texto }) => (
          <li key={texto} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-soft px-2.5 text-[0.78rem] font-semibold text-brand dark:text-glow dark:text-link">
            <Icone className="size-3.5" aria-hidden /> {texto}
          </li>
        ))}
      </ul>
      {loaderData.convite && (
        <p className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-sunken px-3 py-2 text-[0.85rem]">
          {loaderData.convite.avatar && <img src={loaderData.convite.avatar} alt="" width={24} height={24} className="size-6 shrink-0 rounded-full object-cover" />}
          <span>
            Você veio pelo convite de <strong>@{loaderData.convite.username}</strong>
          </span>
        </p>
      )}
      <Form method="post" replace className="relative mt-5 flex flex-col gap-4">
        {aviso && (
          <div ref={avisoRef} tabIndex={-1} className="outline-none">
            <Notice tone="erro">
              <span className="flex items-start gap-2">
                {(actionData?.estado === "limite" || actionData?.estado === "teto") && <Clock className="mt-0.5 size-[18px] shrink-0" aria-hidden />}
                {aviso}
              </span>
            </Notice>
          </div>
        )}
        <Honeypot />
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="ref" value={codigo} />
        <input type="hidden" name="redirect" value={redirecionar} />
        <input type="hidden" name="campanha" value={campanha} />
        <div>
          <TextField
            label="E-mail" name="email" type="email" icon={Mail} autoComplete="email" placeholder="voce@email.com" maxLength={255} error={erros.email}
            value={email} onChange={(e) => setEmail(e.target.value)}
            onBlur={() => !username && setUsername(usernameDoEmail(email))}
          />
          {corrigido && (
            <p className="mt-1.5 text-[0.82rem] text-ink-soft">
              Você quis dizer <strong>{corrigido}</strong>?{" "}
              <button type="button" onClick={() => setEmail(corrigido)} className="font-semibold text-link underline">
                Usar
              </button>
            </p>
          )}
        </div>
        <div>
          <TextField
            label="@usuário" name="username" icon={AtSign} autoComplete="username" maxLength={20} error={erroUsername}
            value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ""))}
          />
          <p className="mt-1.5 flex items-center gap-1.5 text-[0.82rem] text-ink-soft" aria-live="polite">
            {atual && atual.ok === undefined ? (
              <>
                <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden /> Conferindo...
              </>
            ) : atual?.ok ? (
              <span className="flex items-center gap-1.5 text-ok">
                <Check className="size-3.5" aria-hidden /> @{username} está livre
              </span>
            ) : (
              "É o seu endereço: animeprofile.com.br/u/você. Dá para trocar depois."
            )}
          </p>
          {sugestao && (
            <button type="button" onClick={() => setUsername(sugestao)} className="mt-1 text-[0.82rem] font-semibold text-link underline">
              Usar @{sugestao}
            </button>
          )}
        </div>
        <PasswordField label="Senha" name="senha" autoComplete="new-password" maxLength={200} hint="Mínimo de 8 caracteres." error={erros.senha} onChange={(e) => setSenha(e.target.value)} />
        <ForcaSenha senha={senha} />
        <div className="flex flex-col gap-1">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[0.88rem]">
            <input type="checkbox" name="idade" required className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
            <span>
              Tenho 16 anos ou mais (se tenho menos de 18, meu responsável autorizou) e aceito os{" "}
              <Link to="/legal/termos" target="_blank" className="font-semibold text-link underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link to="/legal/privacidade" target="_blank" className="font-semibold text-link underline">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>
          {erros.idade && <p className="text-[0.82rem] font-medium text-brand dark:text-glow">{erros.idade}</p>}
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[0.88rem]">
            <input type="checkbox" name="novidades" className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
            <span>Quero receber novidades do Anime Profile por e-mail.</span>
          </label>
        </div>
        <Turnstile siteKey={loaderData.turnstile} tentativa={actionData} />
        <SubmitButton busy={busy} busyLabel="Criando sua conta..." className="h-12 w-full">
          Criar conta
        </SubmitButton>
      </Form>
    </>
  );
}

function Enviado({ email, falhou, reenviado, busy, quando, onErrei }: { email: string; falhou: boolean; reenviado: boolean; busy: boolean; quando: unknown; onErrei: () => void }) {
  const [resta, setResta] = useState(falhou ? 0 : 60);
  useEffect(() => {
    setResta(falhou ? 0 : 60);
  }, [quando, falhou]);
  useEffect(() => {
    if (resta <= 0) return;
    const timer = setTimeout(() => setResta(resta - 1), 1000);
    return () => clearTimeout(timer);
  }, [resta]);
  const webmail = WEBMAIL[dominioDe(email)];
  return (
    <div className="flex flex-col items-center text-center">
      <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand dark:text-glow dark:text-link">
        <MailCheck className="size-7" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-[1.3rem] font-bold">Confira seu e-mail</h2>
      {falhou ? (
        <div className="mt-3 w-full text-left">
          <Notice tone="erro">{AVISOS.erro_email}</Notice>
        </div>
      ) : (
        <p className="mt-2 text-[0.95rem] break-words">
          Enviamos um link para <strong>{email}</strong>. Abra e toque em <strong>Confirmar minha conta</strong>. Ele vale por 24 horas.
        </p>
      )}
      <p className="mt-2 text-[0.85rem] text-ink-soft">Não chegou? Olhe o spam e a aba Promoções.</p>
      {reenviado && (
        <div className="mt-3 w-full">
          <Notice tone="ok">E-mail reenviado.</Notice>
        </div>
      )}
      <div className="mt-5 flex w-full flex-col gap-2">
        {webmail && !falhou && (
          <a href={webmail[1]} target="_blank" rel="noreferrer" className={principal}>
            {webmail[0]}
          </a>
        )}
        <Form method="post" replace>
          <input type="hidden" name="intent" value="reenviar" />
          <input type="hidden" name="email" value={email} />
          <button type="submit" disabled={busy || resta > 0} className={`${secundario} tabular-nums`}>
            {falhou ? "Tentar de novo" : resta > 0 ? `Reenviar em 0:${String(resta).padStart(2, "0")}` : "Reenviar e-mail"}
          </button>
        </Form>
      </div>
      <button type="button" onClick={onErrei} className="mt-4 text-[0.9rem] font-semibold text-link underline">
        Errei o e-mail
      </button>
      <Link to="/" className="mt-3 text-[0.9rem] font-semibold text-ink-soft underline">
        Explorar o site enquanto isso
      </Link>
    </div>
  );
}

function Fechado() {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="grid size-14 place-items-center rounded-full bg-sunken text-ink-soft">
        <UserPlus className="size-7" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-[1.3rem] font-bold">O cadastro está fechado agora</h2>
      <p className="mt-2 text-[0.95rem] text-ink-soft">Estamos preparando a chegada de contas novas. Volte em breve. Já tem conta?</p>
      <div className="mt-5 flex w-full flex-col gap-2">
        <Link to="/login" className={principal}>
          Entrar
        </Link>
        <Link to="/" className={secundario}>
          Ir para a página inicial
        </Link>
      </div>
    </div>
  );
}
