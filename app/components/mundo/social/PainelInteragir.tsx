// Interagir com alguém pelo boneco (Buddypoke, docs/plano-quarto-otaku-social.md): a grade de interações e o curtir do
// quarto. Usado no perfil (/u/:username) e na visita (/u/:username/quarto). Lê "quem sou eu" no navegador, então serve a
// páginas cacheáveis. `rapido`: só as 4 do atalho e "Mais".
import { useState } from "react";
import { Link } from "react-router";
import { Heart, Loader2, MoreHorizontal } from "lucide-react";
import { INTERACOES, interacaoPorId, RAPIDAS, type TipoInteracao } from "~/lib/mundo/interacoes";
import { iconeInteracao, pedirQuarto, useMeuQuarto, type BonecoDados } from "./apoio";
import { JanelaInteracao } from "./JanelaInteracao";

export type Dono = { nome: string; username: string; boneco: BonecoDados };

export function BotaoCurtir({ dono, curtidas: inicial, curtiuInicial, logado, onCurtiu }: { dono: string; curtidas: number; curtiuInicial: boolean; logado: boolean; onCurtiu?: (v: boolean) => void }) {
  const [curtiu, setCurtiu] = useState<boolean | null>(null);
  const [n, setN] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ativo = curtiu ?? curtiuInicial;
  const total = n ?? inicial;
  if (!logado)
    return (
      <Link to={`/login?redirect=/u/${dono}/quarto`} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line text-[0.88rem] font-semibold hover:bg-sunken">
        <Heart className="size-4" aria-hidden /> Entre para curtir · {total}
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
        className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[0.88rem] font-bold transition ${ativo ? "border border-brand/50 bg-brand-soft text-brand dark:text-glow" : "bg-gradient-brand text-white shadow-glow hover:opacity-90"}`}
      >
        {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Heart className={`size-4 ${ativo ? "fill-current" : ""}`} aria-hidden />}
        {ativo ? "Você curtiu" : "Curtir o quarto"} · {total}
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
  const lista = rapido ? INTERACOES.filter((i) => (RAPIDAS as string[]).includes(i.id)) : INTERACOES;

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
      <ul className={`grid gap-2 ${rapido ? "grid-cols-5" : "grid-cols-4"}`}>
        {lista.map((i) => {
          const Icone = iconeInteracao(i.icone);
          return (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => abrir(i.id)}
                title={i.rotulo}
                className="group flex w-full flex-col items-center gap-1 rounded-2xl p-1.5 text-center transition hover:bg-sunken focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
              >
                <span className={`grid size-11 place-items-center rounded-2xl transition group-hover:scale-110 motion-reduce:group-hover:scale-100 ${i.cor}`}>
                  <Icone className="size-5" aria-hidden />
                </span>
                <span className="text-[0.68rem] leading-tight font-semibold">{i.rotulo}</span>
              </button>
            </li>
          );
        })}
        {rapido && (
          <li>
            <button type="button" onClick={() => abrir("oi", false)} title="Mais interações" className="group flex w-full flex-col items-center gap-1 rounded-2xl p-1.5 text-center transition hover:bg-sunken">
              <span className="grid size-11 place-items-center rounded-2xl bg-sunken text-ink-soft transition group-hover:scale-110 motion-reduce:group-hover:scale-100">
                <MoreHorizontal className="size-5" aria-hidden />
              </span>
              <span className="text-[0.68rem] leading-tight font-semibold">Mais</span>
            </button>
          </li>
        )}
      </ul>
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
