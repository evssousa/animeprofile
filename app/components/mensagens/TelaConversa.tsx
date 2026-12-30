// A conversa aberta: cabeçalho, mensagens e o campo de escrever. No celular ocupa a tela toda; no computador, a coluna da direita.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { ArrowDown, ArrowLeft, CircleAlert, Copy, Flag, Reply, Send, Trash2, X } from "lucide-react";
import { Cena } from "./Cena";
import { DialogoDenunciar } from "./DialogoDenunciar";
import { MenuConversa } from "./MenuConversa";
import type { ContextoMensagens } from "./tipos";
import { useAreaVisivel } from "./usar-area-visivel";
import { useConversa, type Junto, type Pendente } from "./usar-conversa";
import { AnexoDaMensagem } from "./Anexo";
import { Juntar } from "./Juntar";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import { BOTAO_MARCA } from "~/components/base";
import { FaltaNaConta } from "~/components/feed/CaixaPublicar";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { agrupar, horaDe, NAO_DA_AGORA, partesDoTexto, REGRAS_MENSAGENS, rotuloAnexo, type Citacao, type Comeco, type Conversa, type Mensagem } from "~/lib/mensagens";

// O que ficou escrito em cada conversa, só na memória da aba (aparelho dividido não guarda nada).
const rascunhos = new Map<string, string>();

const FALTA = {
  sem_arroba: "Escolha seu @ para mandar mensagens.",
  termos: "Aceite os termos para mandar mensagens.",
  email: "Confirme seu e-mail para mandar mensagens.",
  suspenso: "Sua conta não pode mandar mensagens agora.",
};

type Props = { inicial: Conversa | null; comeco: Extract<Comeco, { pessoa: unknown }> | null; contexto: ContextoMensagens; agoraInicial: number };

export function TelaConversa({ inicial, comeco, contexto, agoraInicial }: Props) {
  const c = useConversa(inicial, comeco, contexto);
  const pessoa = c.conversa?.pessoa ?? comeco!.pessoa;
  const primeiroNome = pessoa.nome.split(" ")[0]!;
  const chave = inicial?.id ?? `@${pessoa.username}`;
  const [texto, setTexto] = useState(() => rascunhos.get(chave) ?? "");
  const [resposta, setResposta] = useState<Citacao | null>(null);
  const [junto, setJunto] = useState<Junto | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [nova, setNova] = useState(false);
  const [agora, setAgora] = useState(agoraInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [agindo, setAgindo] = useState(false);
  const [denunciando, setDenunciando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const tela = useRef<HTMLDivElement>(null);
  const rolagem = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const noFim = useRef(true);
  const alturaAntes = useRef<number | null>(null);
  const mensagens = c.conversa?.mensagens ?? [];
  const ultima = mensagens.at(-1);

  const descer = useCallback(() => {
    const r = rolagem.current;
    if (r && noFim.current) r.scrollTop = r.scrollHeight;
  }, []);
  useAreaVisivel(tela, descer);

  useEffect(() => setAgora(Date.now()), [ultima?.id]);
  useEffect(() => void rascunhos.set(chave, texto), [chave, texto]);

  // Ao carregar as anteriores, a tela fica no mesmo lugar.
  useLayoutEffect(() => {
    const r = rolagem.current;
    if (r && alturaAntes.current !== null) r.scrollTop += r.scrollHeight - alturaAntes.current;
    alturaAntes.current = null;
  }, [mensagens[0]?.id]);
  // Mensagem nova: desce se eu estava no fim ou se é minha; senão avisa.
  useLayoutEffect(() => {
    if (noFim.current || ultima?.minha) {
      noFim.current = true;
      descer();
    } else setNova(true);
  }, [ultima?.id, c.pendentes.length, descer]);

  // O campo cresce com o texto, até cerca de cinco linhas.
  useLayoutEffect(() => {
    const t = campo.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight + 2, 132)}px`;
  }, [texto]);

  const podeEscrever = c.conversa ? c.conversa.podeEscrever : comeco!.pode !== "nao";
  const recebido = c.conversa?.situacao === "recebido";
  const fazer = async (acao: () => Promise<string | null>) => {
    setAgindo(true);
    setErro(null);
    setErro(await acao());
    setAgindo(false);
  };
  // Denunciar pelos três pontinhos vale para a última mensagem que a outra pessoa mandou.
  const ultimaDaPessoa = [...mensagens].reverse().find((m) => !m.minha && !m.apagada);
  // Figurinha e anime só em conversa que já vale (um pedido vai só com texto).
  const podeJuntar = c.conversa ? c.conversa.situacao === "aceita" : comeco!.pode === "direto";
  const bloquear = () => window.confirm(`Bloquear ${pessoa.nome}? Vocês deixam de se seguir e não trocam mais mensagens.`) && void fazer(() => c.bloquear(true));
  const max = comeco?.pode === "pedido" ? REGRAS_MENSAGENS.maxPedido : REGRAS_MENSAGENS.max;
  const mandar = () => {
    const t = texto.trim();
    if ((!t && !junto) || [...t].length > max) return;
    noFim.current = true;
    c.enviar(t, resposta, junto);
    setJunto(null);
    setTexto("");
    setResposta(null);
    campo.current?.focus();
  };
  const tecla = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // No toque, Enter pula linha e só o botão envia.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    mandar();
  };
  const irPara = (id: string) => {
    const el = document.getElementById(`m-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.focus({ preventScroll: true });
  };
  const verAntes = () => {
    alturaAntes.current = rolagem.current?.scrollHeight ?? null;
    noFim.current = false;
    void c.verAntes();
  };

  return (
    <div ref={tela} className="group/tela flex min-h-0 flex-col bg-paper max-lg:fixed max-lg:inset-x-0 max-lg:top-[var(--topo-visivel,0px)] max-lg:z-40 max-lg:h-[var(--alt-visivel,100dvh)] lg:flex-1">
      <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-surface px-2 lg:px-4">
        <Link to="/mensagens" aria-label="Voltar para as conversas" className="grid size-11 shrink-0 place-items-center rounded-full hover-soft lg:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Perfil username={pessoa.username} className="flex min-w-0 flex-1 items-center gap-2.5">
          <AvatarMoldura src={pessoa.avatar} nome={pessoa.nome} tamanho={40} moldura={pessoa.visual?.moldura} />
          <span className="min-w-0">
            <h2 className="flex min-w-0 text-base leading-tight"><NomeVisual nome={pessoa.nome} visual={pessoa.visual} className="font-bold" tamanhoEmblema={14} /></h2>
            {pessoa.username && <span className="block truncate text-xs text-ink-soft">@{pessoa.username}</span>}
          </span>
        </Perfil>
        {c.conversa && (
          <MenuConversa
            username={pessoa.username}
            recebido={recebido}
            silenciada={c.conversa.silenciada}
            bloqueada={c.conversa.bloqueada}
            aoSilenciar={() => void fazer(() => c.silenciar(!c.conversa!.silenciada))}
            aoApagar={() => window.confirm("Apagar esta conversa? Ela some só para você: a outra pessoa continua vendo.") && void fazer(c.limpar)}
            aoBloquear={() => (c.conversa!.bloqueada ? void fazer(() => c.bloquear(false)) : bloquear())}
            aoDenunciar={ultimaDaPessoa ? () => setDenunciando(ultimaDaPessoa.id) : null}
          />
        )}
      </header>
      {c.semRede && <p role="status" className="shrink-0 bg-warn-soft px-4 py-1.5 text-center text-sm font-semibold text-warn">Sem conexão. Tentando de novo.</p>}

      <div className="relative min-h-0 flex-1">
        <div
          ref={rolagem}
          onScroll={(e) => {
            const r = e.currentTarget;
            noFim.current = r.scrollHeight - r.scrollTop - r.clientHeight < 120;
            if (noFim.current) setNova(false);
          }}
          className="h-full overflow-y-auto overscroll-contain px-3 py-4 lg:px-6"
        >
          <div className="mx-auto flex min-h-full max-w-[720px] flex-col justify-end">
            {!c.conversa?.temAntes && (
              <p className="mx-auto mb-4 max-w-md text-center text-xs text-ink-soft text-pretty">Só vocês dois veem esta conversa. Não passe senha, endereço nem telefone. Algo estranho? Denuncie nos três pontinhos: a equipe lê só o trecho denunciado.</p>
            )}
            {c.conversa?.temAntes && (
              <button type="button" onClick={verAntes} disabled={c.carregandoAntes} className="mx-auto mb-4 min-h-11 rounded-full bg-sunken px-5 text-sm font-semibold hover:text-link">
                {c.carregandoAntes ? "Carregando…" : "Ver mensagens anteriores"}
              </button>
            )}
            {!c.conversa && c.pendentes.length === 0 && (
              <div className="my-auto py-6">
                <Cena bonecos={[contexto.boneco, comeco!.boneco]} titulo={`Você e ${primeiroNome}`} texto={comeco!.motivo ?? (comeco!.pode === "pedido" ? `Sua primeira mensagem vai como pedido: ${primeiroNome} escolhe se quer conversar.` : `Você e ${primeiroNome} ainda não conversaram.`)}>
                  {comeco!.seguir && pessoa.username && <Seguir username={pessoa.username} nome={pessoa.nome} />}
                </Cena>
              </div>
            )}
            <div role="log" aria-live="polite" aria-label={`Mensagens com ${pessoa.nome}`}>
              {agrupar(mensagens, agora).map(({ m, dia, primeiro, ultimo }) => (
                <div key={m.id}>
                  {dia && <p className="mx-auto my-4 w-fit rounded-full bg-sunken px-3 py-1 text-xs font-semibold text-ink-soft" suppressHydrationWarning>{dia}</p>}
                  <Balao m={m} nome={primeiroNome} comLink={c.conversa?.situacao === "aceita"}
                    aoApagar={m.minha ? () => window.confirm("Apagar esta mensagem para vocês dois?") && void fazer(() => c.apagar(m.id)) : null}
                    aoDenunciar={m.minha ? null : () => setDenunciando(m.id)} primeiro={primeiro} ultimo={ultimo} aberta={aberta === m.id} aoTocar={() => setAberta((a) => (a === m.id ? null : m.id))} aoIr={irPara}
                    aoResponder={c.conversa?.podeEscrever ? () => (setResposta({ id: m.id, minha: m.minha, texto: m.texto || rotuloAnexo(m.anexo?.tipo, m.anexo?.tipo === "gif" ? m.anexo.url : null) }), setAberta(null), campo.current?.focus()) : null} />
                </div>
              ))}
              {c.pendentes.map((p) => <Envio key={p.envio} p={p} aoTentar={() => c.tentarDeNovo(p)} aoDescartar={() => (setTexto((t) => t || p.texto), setJunto(p.junto), c.descartar(p.envio))} />)}
            </div>
          </div>
        </div>
        {nova && (
          <button type="button" onClick={() => ((noFim.current = true), descer(), setNova(false))} className="absolute bottom-3 left-1/2 inline-flex min-h-10 -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold shadow-card">
            <ArrowDown className="size-4" aria-hidden /> Mensagem nova
          </button>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-surface px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] group-data-[teclado=1]/tela:pb-2.5 lg:px-6 lg:pb-3">
        <div className="mx-auto max-w-[720px]">
          {erro && <p role="alert" className="pb-2 text-center text-sm font-semibold text-link">{erro}</p>}
          {aviso && <p role="status" className="pb-2 text-center text-sm font-semibold text-ink-soft">{aviso}</p>}
          {recebido ? (
            <div className="grid gap-2 py-1 text-center">
              <p className="text-sm text-ink-soft text-pretty">{primeiroNome} quer conversar com você e só vai saber se você aceitar.</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" disabled={agindo} onClick={() => void fazer(c.aceitar)} className={BOTAO_MARCA}>Aceitar</button>
                <button type="button" disabled={agindo} onClick={() => void fazer(c.recusar)} className="min-h-11 rounded-full border border-line px-5 font-semibold hover:bg-sunken">Recusar</button>
                <button type="button" disabled={agindo} onClick={bloquear} className="min-h-11 rounded-full px-3 font-semibold text-brand dark:text-glow">Bloquear</button>
              </div>
            </div>
          ) : c.falta ? (
            <FaltaNaConta motivo={c.falta} textos={FALTA} />
          ) : c.conversa?.situacao === "enviado" ? (
            <p className="py-2 text-center text-sm text-ink-soft">Pedido enviado. Você pode escrever de novo quando {primeiroNome} aceitar.</p>
          ) : !podeEscrever ? (
            // No começo, o motivo já está na cena do meio.
            <p className="py-2 text-center text-sm text-ink-soft">{comeco ? "Ainda não dá para escrever aqui." : NAO_DA_AGORA}</p>
          ) : (
            <>
              {resposta && (
                <div className="mb-2 flex items-center gap-2 border-l-[3px] border-brand pl-2.5">
                  <p className="min-w-0 flex-1 text-sm"><b className="block">{resposta.minha ? "Você" : primeiroNome}</b><span className="block truncate text-ink-soft">{resposta.texto}</span></p>
                  <button type="button" onClick={() => setResposta(null)} aria-label="Não responder a essa mensagem" className="grid size-10 place-items-center rounded-full hover-soft"><X className="size-4" aria-hidden /></button>
                </div>
              )}
              {junto && (
                <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-sunken p-2">
                  {junto.imagem && <img src={junto.imagem} alt="" className="h-14 w-10 shrink-0 rounded-md object-cover" />}
                  <p className="min-w-0 flex-1 text-sm"><b className="block">{junto.tipo === "figurinha" ? "Figurinha" : "Anime"}</b><span className="block truncate text-ink-soft">{junto.rotulo}</span></p>
                  <button type="button" onClick={() => setJunto(null)} aria-label="Não mandar isso" className="grid size-10 place-items-center rounded-full hover-soft"><X className="size-4" aria-hidden /></button>
                </div>
              )}
              <form className="flex items-end gap-2" onSubmit={(e) => (e.preventDefault(), mandar())}>
                {podeJuntar && <Juntar aoEscolher={(j) => (setJunto(j), setErro(null), campo.current?.focus())} />}
                <textarea
                  ref={campo}
                  value={texto}
                  rows={1}
                  maxLength={max * 2}
                  enterKeyHint="enter"
                  aria-label={`Escreva para ${primeiroNome}`}
                  placeholder={`Escreva para ${primeiroNome}`}
                  onChange={(e) => (setTexto(e.target.value), c.digitando())}
                  onKeyDown={tecla}
                  onFocus={descer}
                  className="max-h-[132px] min-h-11 min-w-0 flex-1 resize-none rounded-[22px] border border-line bg-paper px-4 py-2.5 text-base leading-snug outline-none focus:border-brand"
                />
                <button type="submit" aria-label="Enviar" disabled={(!texto.trim() && !junto) || [...texto.trim()].length > max} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40">
                  <Send className="size-5" aria-hidden />
                </button>
              </form>
              {[...texto].length > max - 100 && <p className={`pt-1 text-right text-xs ${[...texto.trim()].length > max ? "font-bold text-link" : "text-ink-soft"}`}>{[...texto].length}/{max}</p>}
            </>
          )}
        </div>
      </div>
      {denunciando && (
        <DialogoDenunciar
          nome={primeiroNome}
          podeBloquear={!c.conversa?.bloqueada}
          onFechar={() => setDenunciando(null)}
          onEnviar={async (d) => {
            const e = await c.denunciar(denunciando, d);
            if (!e) setAviso("Denúncia enviada. A equipe vai olhar.");
            return e;
          }}
        />
      )}
    </div>
  );
}

const Perfil = ({ username, className, children }: { username: string | null; className: string; children: React.ReactNode }) =>
  username ? <Link to={`/u/${username}`} className={className}>{children}</Link> : <span className={className}>{children}</span>;

function Seguir({ username, nome }: { username: string; nome: string }) {
  const v = useRelacao(username);
  return <BotaoSeguir v={v} username={username} nome={nome} />;
}

// Link só vira link em conversa aceita.
const Texto = ({ t, comLink }: { t: string; comLink: boolean }) => (
  <>
    {partesDoTexto(t).map((p, i) => (p.link && comLink ? <a key={i} href={p.texto} target="_blank" rel="nofollow ugc noopener noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>{p.texto}</a> : p.texto))}
  </>
);

const bolha = "max-w-[78%] rounded-[20px] px-3.5 py-2.5 text-left text-base leading-[1.45] break-words whitespace-pre-wrap lg:max-w-[520px]";
const corDe = (minha: boolean, ultimo: boolean) => (minha ? `bg-brand text-white ${ultimo ? "rounded-br-md" : ""}` : `bg-sunken text-ink ${ultimo ? "rounded-bl-md" : ""}`);
const acao = "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-sunken px-3.5 text-sm font-semibold hover:text-link";

function Balao({ m, nome, comLink, primeiro, ultimo, aberta, aoTocar, aoResponder, aoApagar, aoDenunciar, aoIr }: { m: Mensagem; nome: string; comLink: boolean; aoApagar: (() => void) | null; aoDenunciar: (() => void) | null; primeiro: boolean; ultimo: boolean; aberta: boolean; aoTocar: () => void; aoResponder: (() => void) | null; aoIr: (id: string) => void }) {
  const lado = m.minha ? "items-end" : "items-start";
  const abrirPorTecla = (e: KeyboardEvent<HTMLDivElement>) => (e.key === "Enter" || e.key === " ") && e.target === e.currentTarget && (e.preventDefault(), aoTocar());
  return (
    <div id={`m-${m.id}`} tabIndex={-1} className={`flex flex-col rounded-2xl focus:bg-brand-soft focus:outline-none ${lado} ${primeiro ? "mt-3.5" : "mt-[3px]"}`}>
      <span className="sr-only">{m.minha ? "Você" : nome}:</span>
      {!m.apagada && m.anexo && (
        <div role="button" tabIndex={0} aria-expanded={aberta} onClick={aoTocar} onKeyDown={abrirPorTecla} className="mb-1 cursor-pointer rounded-2xl">
          <AnexoDaMensagem a={m.anexo} />
        </div>
      )}
      {m.apagada ? (
        <p className={`${bolha} border border-line text-ink-soft italic`}>Mensagem apagada</p>
      ) : (m.texto || m.resposta || !m.anexo) && (
        <div
          role="button"
          tabIndex={0}
          aria-expanded={aberta}
          onClick={() => !window.getSelection()?.toString() && aoTocar()}
          onKeyDown={abrirPorTecla}
          className={`${bolha} ${corDe(m.minha, ultimo)} cursor-pointer`}
        >
          {m.resposta && (
            <button type="button" onClick={(e) => (e.stopPropagation(), aoIr(m.resposta!.id))} className="mb-1.5 block w-full min-w-24 border-l-[3px] border-current pl-2 text-left text-sm opacity-85">
              <b className="block">{m.resposta.minha ? "Você" : nome}</b>
              <span className="line-clamp-1">{m.resposta.texto ?? "Mensagem apagada"}</span>
            </button>
          )}
          <Texto t={m.texto ?? ""} comLink={comLink} />
        </div>
      )}
      {aberta && !m.apagada && (
        <div className={`mt-1.5 flex flex-wrap gap-1.5 ${m.minha ? "justify-end" : ""}`}>
          {m.anexo?.tipo === "figurinha" && m.anexo.url && <Link to={m.anexo.url} className={acao}>Ver álbum</Link>}
          {aoResponder && <button type="button" onClick={aoResponder} className={acao}><Reply className="size-4" aria-hidden /> Responder</button>}
          {m.texto && <button type="button" onClick={() => (void navigator.clipboard?.writeText(m.texto ?? ""), aoTocar())} className={acao}><Copy className="size-4" aria-hidden /> Copiar</button>}
          {aoApagar && <button type="button" onClick={aoApagar} className={acao}><Trash2 className="size-4" aria-hidden /> Apagar</button>}
          {aoDenunciar && <button type="button" onClick={aoDenunciar} className={acao}><Flag className="size-4" aria-hidden /> Denunciar</button>}
        </div>
      )}
      {(ultimo || aberta) && <p className="mt-1 px-1 text-xs text-ink-soft" suppressHydrationWarning>{horaDe(m.em)}</p>}
    </div>
  );
}

function Envio({ p, aoTentar, aoDescartar }: { p: Pendente; aoTentar: () => void; aoDescartar: () => void }) {
  return (
    <div className="mt-[3px] flex flex-col items-end">
      <p className={`${bolha} ${corDe(true, true)} ${p.falhou ? "" : "opacity-60"}`}>{p.junto && <b className="block">{p.junto.tipo === "figurinha" ? "Figurinha" : "Anime"}: {p.junto.rotulo}</b>}{p.texto}</p>
      {p.falhou ? (
        <div role="alert" className="mt-1 flex flex-wrap items-center justify-end gap-x-3 text-sm">
          <span className="inline-flex items-center gap-1 font-semibold"><CircleAlert className="size-4 text-link" aria-hidden /> Não enviou. {p.falhou}</span>
          <button type="button" onClick={aoTentar} className="min-h-10 font-semibold text-link underline">Tentar de novo</button>
          <button type="button" onClick={aoDescartar} className="min-h-10 font-semibold text-ink-soft underline">Voltar ao campo</button>
        </div>
      ) : (
        <p className="mt-1 px-1 text-xs text-ink-soft">Enviando</p>
      )}
    </div>
  );
}
