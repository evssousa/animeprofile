// Usuários (/admin/users), só leitura (docs/plano-contas-fase2.md, entrega 3): conferir as contas importadas do site
// antigo. Papéis, suspensões e links de senha entram na Parte B, junto com o login.
import { useEffect, useRef } from "react";
import { Form, Link, useNavigation, useSubmit } from "react-router";
import { ChevronRight, Search, Users } from "lucide-react";
import type { Route } from "./+types/usuarios";
import { Aviso, Botao, Cabecalho, Cartao, Selo, Vazio } from "~/components/admin/ui";
import { Avatar, entraCom } from "~/components/admin/usuario-ui";
import { adminMeta } from "~/lib/admin-meta";
import { contagens, listar, type LinhaUsuario } from "~/server/admin/usuarios.server";
import { FILTROS, ORDENS, POR_PAGINA, type Filtro, type Ordem } from "~/server/admin/usuarios-filtros";
import { requireAdmin } from "~/server/auth/viewer.server";
import { CartaoAbertura } from "~/components/admin/CartaoAbertura";
import { MODOS, type ModoAbertura } from "~/lib/abertura";
import { encerrarTodasAsSessoes, mudarAbertura, resumoAbertura } from "~/server/admin/contas-admin.server";

export const meta = () => adminMeta("Usuários");

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  if (intent === "abertura") {
    const modo = String(f.get("modo") ?? "") as ModoAbertura;
    if (!MODOS.includes(modo)) return { ok: false, msg: "Modo inválido." };
    await mudarAbertura(modo);
    return { ok: true, msg: modo === "fechado" ? "Login fechado. As sessões dos usuários pararam de valer." : modo === "lista" ? "Só a lista pode entrar." : "Todas as contas podem entrar." };
  }
  if (intent === "encerrar") return { ok: true, msg: `${await encerrarTodasAsSessoes()} sessão(ões) encerrada(s).` };
  return { ok: false, msg: "Ação desconhecida." };
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const resumo = await resumoAbertura().catch(() => null);
  const sp = new URL(request.url).searchParams;
  const q = (sp.get("q") ?? "").slice(0, 100);
  const filtro = (FILTROS as readonly string[]).includes(sp.get("filtro") ?? "") ? (sp.get("filtro") as Filtro) : "todos";
  const ordem = (ORDENS as readonly string[]).includes(sp.get("ordem") ?? "") ? (sp.get("ordem") as Ordem) : "cadastro";
  const pagina = Math.max(1, Number(sp.get("pagina")) || 1);
  try {
    const [lista, n] = await Promise.all([listar({ q, filtro, ordem, pagina }), contagens()]);
    return { q, filtro, ordem, lista, n, resumo, erro: false as const };
  } catch (e) {
    console.error(`[usuarios] lista: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return { q, filtro, ordem, lista: null, n: null, resumo, erro: true as const };
  }
}

const fmt = new Intl.NumberFormat("pt-BR");
const ddmm = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const ROTULO_FILTRO: Record<Filtro, string> = {
  todos: "Todos", com_senha: "Só senha", so_google: "Só Google", senha_e_google: "Senha e Google", nao_confirmados: "Não confirmados",
  suspensos_no_antigo: "Suspensos no antigo", equipe: "Equipe", premium: "Premium", liberados: "Liberados",
};
const PAPEL: Record<string, string> = { admin: "Admin", moderator: "Moderador", author: "Autor" };

function Linha({ u, voltar }: { u: LinhaUsuario; voltar: string }) {
  const nome = u.display_name || u.username || u.email;
  return (
    <li>
      <Link to={`/admin/users/${u.id}${voltar}`} className="flex items-center gap-3 px-3 py-3 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-link">
        <Avatar url={u.avatar_url} nome={nome} />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-semibold">{nome}</span>
            {u.papeis.map((p) => (
              <Selo key={p} tom="info">{PAPEL[p] ?? p}</Selo>
            ))}
            {u.premium && <Selo tom="ok">Premium</Selo>}
            {u.status === "suspenso" && <Selo tom="erro">Suspenso no antigo</Selo>}
            {!u.confirmado && <Selo tom="aviso">Não confirmado</Selo>}
          </p>
          <p className="truncate text-[0.8rem] text-ink-soft">
            {u.username ? `@${u.username} · ` : ""}
            {u.email} · {entraCom(u)}
          </p>
        </div>
        <span className="hidden shrink-0 text-right text-[0.8rem] text-ink-soft tabular-nums md:block">
          {u.level !== null && (
            <span className="block font-semibold text-ink">
              Nv. {fmt.format(u.level)} · {fmt.format(u.ap_coins ?? 0)} AP
            </span>
          )}
          {u.old_last_sign_in_at ? `último acesso no antigo ${ddmm(u.old_last_sign_in_at)}` : "nunca entrou no antigo"}
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-soft" aria-hidden />
      </Link>
    </li>
  );
}

export default function Usuarios({ loaderData }: Route.ComponentProps) {
  const { q, filtro, ordem, lista, n, erro } = loaderData;
  const nav = useNavigation();
  const submit = useSubmit();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const url = (o: Partial<{ q: string; filtro: string; ordem: string; pagina: number }>) => {
    const sp = new URLSearchParams();
    const v = { q, filtro, ordem, pagina: 1, ...o };
    if (v.q) sp.set("q", v.q);
    if (v.filtro !== "todos") sp.set("filtro", v.filtro);
    if (v.ordem !== "cadastro") sp.set("ordem", v.ordem);
    if (v.pagina > 1) sp.set("pagina", String(v.pagina));
    const s = sp.toString();
    return `/admin/users${s ? `?${s}` : ""}`;
  };
  const voltar = (() => {
    const s = url({ pagina: lista?.pagina ?? 1 }).split("?")[1];
    return s ? `?voltar=${encodeURIComponent(s)}` : "";
  })();
  const sel = "h-10 rounded-[10px] border border-line bg-surface px-3 text-[0.88rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link max-sm:text-[16px]";

  return (
    <div className="space-y-5">
      <Cabecalho titulo="Usuários" desc={`${n ? fmt.format(n.todos) : "—"} contas importadas do site antigo. Quem pode entrar depende da chave abaixo.`} />
      {loaderData.resumo && <CartaoAbertura resumo={loaderData.resumo} />}
      {erro && <Aviso tom="erro">Não deu para ler os usuários agora.</Aviso>}

      <Form ref={form} method="get" className="flex flex-col gap-2 lg:flex-row" onChange={(e) => (e.target as HTMLElement).tagName === "SELECT" && submit(e.currentTarget)}>
        {filtro !== "todos" && <input type="hidden" name="filtro" value={filtro} />}
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="Buscar por @usuário, nome, e-mail ou ID…"
            aria-label="Buscar usuários"
            onChange={(e) => {
              const f = e.currentTarget.form;
              clearTimeout(timer.current);
              timer.current = setTimeout(() => f && submit(f, { replace: true }), 400);
            }}
            className={`${sel} w-full pl-9`}
          />
        </div>
        <select name="ordem" defaultValue={ordem} aria-label="Ordem" className={sel}>
          <option value="cadastro">Cadastro mais recente</option>
          <option value="acesso">Último acesso no antigo</option>
          <option value="nome">Nome</option>
          <option value="coins">Mais AP Coins</option>
          <option value="nivel">Maior nível</option>
        </select>
      </Form>

      {n && (
        <div className="flex flex-wrap gap-2">
          {FILTROS.filter((f) => f === "todos" || f === filtro || n[f] > 0).map((f) => (
            <Link
              key={f}
              to={url({ filtro: f })}
              aria-current={f === filtro ? "page" : undefined}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8rem] font-semibold ${f === filtro ? "border-brand bg-brand-soft text-ink" : "border-line text-ink-soft hover:text-ink"}`}
            >
              {ROTULO_FILTRO[f]} <span className="tabular-nums opacity-60">{fmt.format(n[f])}</span>
            </Link>
          ))}
        </div>
      )}

      {lista && (
        <Cartao className={`!p-0 sm:!p-0 ${nav.state === "loading" ? "opacity-60" : ""}`}>
          {!lista.linhas.length ? (
            <Vazio icone={Users} titulo="Nenhum usuário encontrado" acao={<Botao href="/admin/users">Limpar busca</Botao>} />
          ) : (
            <ul className="divide-y divide-line">
              {lista.linhas.map((u) => (
                <Linha key={u.id} u={u} voltar={voltar} />
              ))}
            </ul>
          )}
        </Cartao>
      )}

      {lista && lista.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[0.85rem] text-ink-soft">
          <span className="tabular-nums">
            Mostrando {fmt.format((lista.pagina - 1) * POR_PAGINA + 1)}–{fmt.format(Math.min(lista.pagina * POR_PAGINA, lista.total))} de {fmt.format(lista.total)}
          </span>
          {lista.paginas > 1 && (
            <div className="flex gap-2">
              {lista.pagina > 1 && <Botao href={url({ pagina: lista.pagina - 1 })}>Anterior</Botao>}
              {lista.pagina < lista.paginas && <Botao href={url({ pagina: lista.pagina + 1 })}>Próxima</Botao>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
