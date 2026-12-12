// /quarto/amigos: amigos, quem te segue, quem você segue e "Descobrir" (docs/plano-quarto-amizades-retorno.md, fatia 6).
import { useState } from "react";
import { redirect } from "react-router";
import { Search, Users } from "lucide-react";
import type { Route } from "./+types/quarto-amigos";
import { Vazio } from "~/components/base";
import { JanelaInteracao } from "~/components/mundo/social/JanelaInteracao";
import { CabecalhoMundo } from "~/components/mundo/usuario/CabecalhoMundo";
import { CartaoPessoa, type PessoaDoCartao } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import { PAGINA } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { obterBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { vestiveisDoLook } from "~/server/mundo/editor-lugar.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { listar } from "~/server/social/seguir.server";
import { sugestoesPara } from "~/server/social/sugestoes.server";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  await portaoSistema(request, "amigos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/quarto/amigos");
  const eu = { id: u.userId };
  const [amigos, seguidores, seguindo, sugestoes, boneco] = await Promise.all([
    listar(u.userId, eu, "amigos", 0, 90),
    listar(u.userId, eu, "seguidores", 0, 90),
    listar(u.userId, eu, "seguindo", 0, 90),
    sugestoesPara(u.userId),
    obterBonecoDoUsuario(u.userId),
  ]);
  return {
    eu: { nome: u.nome, username: u.username ?? "", boneco: { look: boneco.look, vestiveis: await vestiveisDoLook(boneco.look) } },
    listas: { amigos: amigos.pessoas, te_seguem: seguidores.pessoas, seguindo: seguindo.pessoas },
    sugestoes: sugestoes.map(({ nome, username, retrato, motivo }) => ({ nome, username, retrato, motivo, relacao: (motivo === "Te segue" ? "te_segue" : "nenhuma") as "te_segue" | "nenhuma" })),
  };
}

export const meta = () => [{ title: "Amigos | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

type Aba = "amigos" | "te_seguem" | "seguindo" | "descobrir";
const ABAS: { chave: Aba; rotulo: string; vazio: string }[] = [
  { chave: "amigos", rotulo: "Amigos", vazio: "Amizade aqui é seguir um ao outro. Comece pelo Descobrir." },
  { chave: "te_seguem", rotulo: "Te seguem", vazio: "Ninguém te segue ainda. Interagir e decorar o quarto ajuda." },
  { chave: "seguindo", rotulo: "Seguindo", vazio: "Você ainda não segue ninguém." },
  { chave: "descobrir", rotulo: "Descobrir", vazio: "Sem sugestões por agora. Volte depois de interagir e favoritar uns animes." },
];

export default function QuartoAmigos({ loaderData }: Route.ComponentProps) {
  const { eu, listas, sugestoes } = loaderData;
  const [aba, setAba] = useState<Aba>(listas.amigos.length ? "amigos" : "descobrir");
  const [busca, setBusca] = useState("");
  const [com, setCom] = useState<PessoaDoCartao | null>(null);
  const { escondido, dispensar } = useDispensados();
  const base: PessoaDoCartao[] = aba === "descobrir" ? sugestoes.filter((s) => !escondido(s.username)) : listas[aba];
  const q = busca.trim().toLowerCase().replace(/^@/, "");
  const pessoas = q ? base.filter((p) => p.nome.toLowerCase().includes(q) || p.username.toLowerCase().includes(q)) : base;
  return (
    <div className={PAGINA}>
      <CabecalhoMundo aba="amigos" linkInicio="/quarto" linkQuarto="/quarto/decorar" linkAvatar="/quarto/avatar" emPainel />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Pessoas" className="flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none]">
          {ABAS.map((a) => (
            <button key={a.chave} type="button" role="tab" aria-selected={aba === a.chave} onClick={() => setAba(a.chave)} className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap ${aba === a.chave ? "bg-gradient-brand text-white shadow-glow" : "text-ink-soft hover:text-ink"}`}>
              {a.rotulo}
              {a.chave !== "descobrir" && <span className="ml-1 tabular-nums">({listas[a.chave].length})</span>}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-72">
          <span className="sr-only">Buscar por nome ou @</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou @" className="h-11 w-full rounded-full border border-line bg-surface pr-4 pl-9 text-base focus:ring-2 focus:ring-link/40 focus:outline-none sm:text-sm" />
        </label>
      </div>
      <div className="mt-5">
        {pessoas.length === 0 ? (
          <Vazio icone={Users}>{q ? "Ninguém com esse nome nesta aba." : ABAS.find((a) => a.chave === aba)!.vazio}</Vazio>
        ) : (
          <ul className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
            {pessoas.map((p) => (
              <CartaoPessoa key={p.username} p={p} onInteragir={setCom} onDispensar={aba === "descobrir" ? () => dispensar(p.username) : undefined} />
            ))}
          </ul>
        )}
      </div>
      {com && (
        <JanelaInteracao modo="enviar" logado enviarJa={false} tipoInicial="oi" eu={eu} outro={{ nome: com.nome, username: com.username, boneco: null }} onFechar={() => setCom(null)} />
      )}
    </div>
  );
}
