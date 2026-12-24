// Um comentário. Sem `acoes` é a versão estática (visitante, sistema fechado e HTML do servidor, igual para todos: só mostra o número de
// curtidas). Com `acoes` (quem está logado, desenhado no navegador) entram curtir, responder e o menu Mais (editar e apagar o próprio).
import { useEffect, useRef, useState } from "react";
import { estiloComentario } from "~/components/visual/estilo-comentario";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { Link } from "react-router";
import { Flag, Heart, MessageCircle, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Avatar } from "~/components/sidebar";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { formatDate, timeAgo } from "~/lib/format";
import { Composer } from "./Composer";
import { DialogoReportar } from "./DialogoReportar";
import type { ItemTela } from "./use-comentarios";

export type AcoesItem = {
  curtido: boolean;
  meu: boolean;
  editarAte: string | null;
  onCurtir: () => Promise<string | null>;
  onResponder: () => void;
  onEditar: (texto: string) => Promise<string | null>;
  onApagar: () => Promise<string | null>;
  reportado: boolean;
  onReportar: (motivo: string, nota: string) => Promise<string | null>;
  /** Quem está logado (para o campo de edição). */
  eu: { nome: string; avatar: string | null };
};

const acaoBtn = "inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-link";

function Placeholder({ estado }: { estado: ItemTela["estado"] }) {
  return (
    <div className="flex items-center gap-3">
      <span className="size-10 shrink-0 rounded-full bg-sunken" aria-hidden />
      <p className="text-[0.9rem] text-ink-soft italic">{estado === "oculto" ? "Comentário removido pela moderação" : "Comentário apagado"}</p>
    </div>
  );
}

function MenuMais({ meu, podeEditar, reportado, onEditar, onApagar, onReportar }: { meu: boolean; podeEditar: boolean; reportado: boolean; onEditar: () => void; onApagar: () => void; onReportar: () => void }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  const linha = "flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-[0.88rem] hover:bg-sunken";
  return (
    <span ref={raiz} className="relative">
      <button type="button" aria-label="Mais ações" aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)} className={acaoBtn}>
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-line bg-surface p-1 shadow-card">
          {meu && podeEditar && (
            <button type="button" role="menuitem" className={linha} onClick={() => (setAberto(false), onEditar())}>
              <Pencil className="size-4" aria-hidden /> Editar
            </button>
          )}
          {meu ? (
            <button type="button" role="menuitem" className={`${linha} text-brand`} onClick={() => (setAberto(false), onApagar())}>
              <Trash2 className="size-4" aria-hidden /> Apagar
            </button>
          ) : (
            <button type="button" role="menuitem" disabled={reportado} className={`${linha} disabled:opacity-60 disabled:hover:bg-transparent`} onClick={() => (setAberto(false), onReportar())}>
              <Flag className="size-4" aria-hidden /> {reportado ? "Reportado" : "Reportar"}
            </button>
          )}
        </div>
      )}
    </span>
  );
}

export function ItemComentario({ c, acoes, destaque = false }: { c: ItemTela; acoes?: AcoesItem; destaque?: boolean }) {
  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [reportando, setReportando] = useState(false);
  const [agradecido, setAgradecido] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  if (c.estado !== "ok" || !c.autor) return <Placeholder estado={c.estado} />;
  const a = c.autor;
  const avatar = a.visual?.moldura ? <AvatarMoldura src={a.avatar} nome={a.nome} tamanho={40} moldura={a.visual.moldura} /> : <Avatar src={a.avatar} name={a.nome} size="size-10" />;
  const estilo = estiloComentario(a.visual?.comentario);
  const podeEditar = !!acoes?.meu && !!acoes.editarAte && Date.parse(acoes.editarAte) > Date.now();
  return (
    <div className={`flex gap-3 transition-colors duration-500 motion-reduce:transition-none ${estilo?.className ?? "rounded-xl"} ${destaque ? "bg-brand-soft/60" : ""} ${c.pendente ? "opacity-60" : ""}`} style={estilo?.style}>
      {a.link ? (
        <Link to={a.link} className="shrink-0" aria-label={`Perfil de ${a.nome}`}>
          {avatar}
        </Link>
      ) : (
        <span className="shrink-0">{avatar}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[0.9rem]">
          {a.link ? (
            <Link to={a.link} className="font-bold hover:underline">
              <NomeVisual nome={a.nome} visual={a.visual} tamanhoEmblema={14} />
            </Link>
          ) : (
            <span className="font-bold">
              <NomeVisual nome={a.nome} visual={a.visual} tamanhoEmblema={14} />
            </span>
          )}{" "}
          {a.visual?.titulo && <><TituloPerfil {...a.visual.titulo} tamanho="comentario" className="align-middle" />{" "}</>}
          {a.username && <span className="text-ink-soft">@{a.username}</span>}
          {a.nivel !== null && <span className="ml-1 rounded-full bg-sunken px-1.5 py-0.5 text-[0.7rem] font-bold text-ink-soft">Nv. {a.nivel}</span>}
          <span className="text-ink-soft"> · </span>
          <time className="text-ink-soft" dateTime={c.criadoEm} title={formatDate(c.criadoEm)}>
            {c.pendente ? "Enviando…" : (c.ago ?? timeAgo(c.criadoEm))}
          </time>
          {c.editado && <span className="text-ink-soft"> · editado</span>}
        </p>
        {editando && acoes ? (
          <div className="mt-2">
            <Composer
              nome={acoes.eu.nome}
              avatar={acoes.eu.avatar}
              inicial={c.texto}
              rotuloBotao="Salvar"
              compacto
              autoFoco
              onEnviar={async (t) => {
                const e = await acoes.onEditar(t);
                if (!e) setEditando(false);
                return e;
              }}
              onCancelar={() => setEditando(false)}
            />
          </div>
        ) : (
          <p className="mt-1 text-[0.95rem] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{c.texto}</p>
        )}
        {!acoes && c.curtidas > 0 && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-ink-soft tabular-nums">
            <Heart className="size-4" aria-hidden /> {c.curtidas}
            <span className="sr-only">{c.curtidas === 1 ? "curtida" : "curtidas"}</span>
          </p>
        )}
        {acoes && !c.pendente && !editando && (
          <div className="mt-1.5 flex items-center gap-1 text-[0.8rem] font-semibold text-ink-soft">
            <button
              type="button"
              aria-pressed={acoes.curtido}
              disabled={acoes.meu}
              title={acoes.meu ? "Você não pode curtir o seu comentário" : undefined}
              onClick={async () => setErro(await acoes.onCurtir())}
              className={`${acaoBtn} tabular-nums disabled:hover:bg-transparent disabled:hover:text-ink-soft ${acoes.curtido ? "text-brand dark:text-glow" : ""}`}
            >
              <Heart className={`size-4 ${acoes.curtido ? "fill-current" : ""}`} aria-hidden /> {c.curtidas > 0 ? c.curtidas : <span className="sr-only">Curtir</span>}
            </button>
            <button type="button" onClick={acoes.onResponder} className={acaoBtn}>
              <MessageCircle className="size-4" aria-hidden /> Responder
            </button>
            <MenuMais meu={acoes.meu} podeEditar={podeEditar} reportado={acoes.reportado} onEditar={() => setEditando(true)} onApagar={() => setConfirmando(true)} onReportar={() => setReportando(true)} />
          </div>
        )}
        {confirmando && acoes && (
          <p className="mt-1.5 flex flex-wrap items-center gap-3 text-[0.85rem]" role="alert">
            Apagar este comentário?
            <button
              type="button"
              className="font-bold text-brand dark:text-glow"
              onClick={async () => {
                setConfirmando(false);
                setErro(await acoes.onApagar());
              }}
            >
              Apagar
            </button>
            <button type="button" className="font-semibold text-ink-soft" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </p>
        )}
        {agradecido && (
          <p role="status" className="mt-1 text-[0.8rem] text-ink-soft">
            Obrigado. A equipe vai olhar.
          </p>
        )}
        {acoes && !acoes.meu && (
          <DialogoReportar
            aberto={reportando}
            onFechar={() => setReportando(false)}
            onEnviar={async (m, n) => {
              const e = await acoes.onReportar(m, n);
              if (!e) {
                setReportando(false);
                setAgradecido(true);
              }
              return e;
            }}
          />
        )}
        {erro && (
          <p role="alert" className="mt-1 text-[0.8rem] text-brand dark:text-glow">
            {erro}
          </p>
        )}
      </div>
    </div>
  );
}
