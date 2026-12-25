// Interagir com alguém pelo boneco (Buddypoke, docs/plano-quarto-otaku-social.md): a grade de interações e o curtir do
// quarto. Usado no perfil (/u/:username) e na visita (/u/:username/quarto). Lê "quem sou eu" no navegador, então serve a
// páginas cacheáveis. `rapido`: só as 4 do atalho e "Mais".
import { useState } from "react";
import { Link } from "react-router";
import { Heart, Loader2 } from "lucide-react";
import { interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import { pedirQuarto, useMeuQuarto, type BonecoDados } from "./apoio";
import { GradeInteracoes } from "./GradeInteracoes";
import { JanelaInteracao } from "./JanelaInteracao";

export type Dono = { nome: string; username: string; boneco: BonecoDados };

export function BotaoCurtir({ dono, curtidas: inicial, curtiuInicial, logado, onCurtiu }: { dono: string; curtidas: number; curtiuInicial: boolean; logado: boolean; onCurtiu?: (v: boolean) => void }) {
  const [curtiu, setCurtiu] = useState<boolean | null>(null);
  const [n, setN] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ativo = curtiu ?? curtiuInicial;
  const total = n ?? inicial;
  const forma = "inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-full text-[0.95rem] font-semibold transition";
  if (!logado)
    return (
      <Link to={`/login?redirect=/u/${dono}/quarto`} className={`${forma} bg-gradient-brand hover:opacity-90`}>
        <Heart className="size-[18px]" aria-hidden /> Curtir o quarto <b className="tabular-nums opacity-85">{total}</b>
      </Link>
    );
  return (
    <div>
      <button
        type="button"
        disabled={ocupado}
        aria-pressed={ativo}
        onClick={async () => {
          setOcupado(true);
          setErro(null);
          const r = await pedirQuarto({ intent: ativo ? "descurtir" : "curtir", para: dono });
          setOcupado(false);
          if (r.ok) {
            setCurtiu(Boolean(r.curtiu));
            setN(r.curtidas ?? total);
            onCurtiu?.(Boolean(r.curtiu));
          } else setErro(r.erro);
        }}
        className={`${forma} ${ativo ? "bg-sunken" : "bg-gradient-brand hover:opacity-90"}`}
      >
        {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Heart className={`size-[18px] ${ativo ? "fill-[#e5484d] text-[#e5484d]" : ""}`} aria-hidden />}
        {ativo ? "Você curtiu" : "Curtir o quarto"} <b className="tabular-nums opacity-85">{total}</b>
      </button>
      {erro && <p className="mt-1.5 text-[0.78rem] text-brand dark:text-glow">{erro}</p>}
    </div>
  );
}

export function PainelInteragir({ dono, rapido = false, titulo = true }: { dono: Dono; rapido?: boolean; titulo?: boolean }) {
  const eu = useMeuQuarto(dono.username);
  const [aberta, setAberta] = useState<TipoInteracao | null>(null);
  const [soOlhar, setSoOlhar] = useState(false);
  const abrir = (t: TipoInteracao, enviar = true) => {
    setSoOlhar(!enviar);
    setAberta(t);
  };
  const souEu = eu.logado && eu.username?.toLowerCase() === dono.username.toLowerCase();

  if (souEu)
    return (
      <div className="rounded-2xl bg-sunken/60 p-3 text-[0.82rem] text-ink-soft">
        Esse é o seu boneco! As interações que você recebe ficam no{" "}
        <Link to="/quarto#interacoes" className="font-semibold text-brand hover:underline dark:text-glow">
          Quarto Otaku
        </Link>
        {eu.novas > 0 ? ` (${eu.novas} nova${eu.novas > 1 ? "s" : ""})` : ""}.
      </div>
    );

  return (
    <div>
      {titulo && (
        <p className="mb-2 text-[0.8rem] font-semibold text-ink-soft">
          Interagir com {dono.nome.split(" ")[0]}
        </p>
      )}
      <GradeInteracoes rapido={rapido} onEscolher={(t) => abrir(t)} onMais={() => abrir("oi", false)} />
      {aberta && interacaoPorId(aberta) && (
        <JanelaInteracao
          modo="enviar"
          logado={eu.logado || !eu.carregado}
          enviarJa={!soOlhar}
          tipoInicial={aberta}
          eu={eu.boneco ? { nome: eu.nome, username: eu.username ?? "", boneco: eu.boneco } : null}
          outro={{ nome: dono.nome, username: dono.username, boneco: dono.boneco }}
          onFechar={() => setAberta(null)}
        />
      )}
    </div>
  );
}
