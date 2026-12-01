// Provador do boneco: palco com pedestal e animações e a lateral "Vestir" (Base + 10 slots, variantes e cores livres).
// O painel usa com o boneco de teste; o modo usuário ("Meu avatar") usa com as roupas dele, a pílula de salvar e o retrato.
// docs/plano-quarto-otaku.md, Tela 3 e entrega 5 (fatia D).
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useFetcher, useSearchParams } from "react-router";
import { Ban, Backpack, Check, Loader2, Crown, Eraser, Footprints, Glasses, Ribbon, Save, Scissors, Shirt, Shuffle, UserRound, WandSparkles, type LucideIcon } from "lucide-react";
import { Aviso, Botao, Cabecalho, Confirmar, Selo } from "~/components/admin/ui";
import { BotaoPalco, CEU, Palco, Sobreposicao } from "~/components/mundo/Palco";
import { BOCAS, CORES_OLHOS, lookPadrao, OLHOS, ROTULO_BOCA, ROTULO_OLHOS, ROTULO_SOBRANCELHA, SOBRANCELHAS, sortearLook, vestir, type ItemVestivel, type Look, type Peca } from "~/lib/mundo/avatar";
import { ANIMACOES, ROTULO_ANIM, type Anim } from "~/lib/mundo/animacoes";
import { PALETA_CABELO, PALETA_PELE, SLOTS, type Slot, type StatusItem } from "~/lib/mundo/categorias";

const Provador3D = lazy(() => import("~/components/mundo/3d/Provador3D"));
const Retrato3D = lazy(() => import("~/components/mundo/3d/Retrato3D"));

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

type Aba = Slot | "base";

/** Ícone simples desenhado (calça, quimono) onde o lucide não tem. */
function desenho(caminho: string): LucideIcon {
  const Icone = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={caminho} />
    </svg>
  );
  return Icone as unknown as LucideIcon;
}
const Calca = desenho("M7 3h10l1 18h-4l-2-11-2 11H6z M7 7h10");
const Quimono = desenho("M9 3 12 8l3-5 5 3-2 4-2-1v12H8V9L6 10 4 6z M12 8v13");

const ICONES: Record<Aba, LucideIcon> = {
  base: UserRound, cabelo: Scissors, cabeca: Crown, rosto: Glasses, cima: Shirt, baixo: Calca, inteiro: Quimono, calcado: Footprints, pescoco: Ribbon, costas: Backpack, mao: WandSparkles,
};
const ABAS: { id: Aba; rotulo: string }[] = [{ id: "base", rotulo: "Base" }, ...SLOTS.map((s) => ({ id: s.id as Aba, rotulo: s.rotulo }))];

export type Roupa = ItemVestivel & { name: string; thumbUrl: string | null; status: StatusItem };

export type PropsProvador = {
  dados: { roupas: Roupa[]; boneco: { look: Look; version: number }; erro?: boolean };
  /** Modo usuário ("Meu avatar", entrega 5): só as roupas dele, pílula de salvar no palco, retrato do rosto tirado ao salvar
   * e enviado para `acao` (intent "rosto"), sem botões de painel. */
  usuario?: { acao: string; rostoAcao: string; faceUrl: string | null };
};

export function Provador({ dados: d, usuario }: PropsProvador) {
  const [sp] = useSearchParams();
  const [look, setLook] = useState<Look>(d.boneco.look);
  const [salvouAgora, setSalvouAgora] = useState(false);
  const [rosto, setRosto] = useState<{ url: string | null; estado: "ok" | "gerando" | "falhou" }>({ url: usuario?.faceUrl ?? null, estado: "ok" });
  const [fotografar, setFotografar] = useState<Look | null>(null);
  const [version, setVersion] = useState(d.boneco.version);
  const [anim, setAnim] = useState<Anim>("acenar");
  const [visao, setVisao] = useState<"corpo" | "rosto">("corpo");
  const [aba, setAba] = useState<Aba>("base");
  const [sujo, setSujo] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);
  const salvar = useFetcher<Resp>();
  const depoisDoAceno = useRef<Anim>("parado");

  const itens = useMemo(() => new Map<number, ItemVestivel>(d.roupas.map((r) => [r.id, r])), [d.roupas]);
  const porSlot = useMemo(() => {
    const m = new Map<string, Roupa[]>();
    for (const r of d.roupas) m.set(r.slot ?? "", [...(m.get(r.slot ?? "") ?? []), r]);
    return m;
  }, [d.roupas]);

  const mudar = (l: Look) => {
    setLook(l);
    setSujo(true);
  };
  const acenar = () => {
    if (anim === "acenar") return;
    depoisDoAceno.current = anim === "andar" || anim === "sentar" || anim === "deitar" ? anim : "parado";
    setAnim("acenar");
  };
  const vestirPeca = (slot: Slot, peca: Peca | null) => {
    mudar(vestir(look, slot, peca));
    if (peca && anim === "parado") acenar();
  };

  // ?item=ID (vindo do catálogo ou do montador): veste e abre a aba do slot
  useEffect(() => {
    if (usuario) return;
    const id = Number(sp.get("item"));
    const r = d.roupas.find((x) => x.id === id);
    if (!r?.slot) return;
    setLook((l) => vestir(l, r.slot as Slot, { item: r.id, variante: 0 }));
    setAba(r.slot as Slot);
    setSujo(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const r = salvar.data;
    if (salvar.state !== "idle" || !r?.ok || r.version === undefined) return;
    setVersion(r.version);
    setSujo(false);
    setSalvoEm(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    if (usuario) {
      setSalvouAgora(true);
      setRosto((x) => ({ ...x, estado: "gerando" }));
      setFotografar(look);
      const t = setTimeout(() => setSalvouAgora(false), 2000);
      return () => clearTimeout(t);
    }
  }, [salvar.state, salvar.data]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Retrato tirado depois de salvar: envia para a rota (intent "rosto") e mostra o novo. */
  const enviarRosto = async (png: string) => {
    setFotografar(null);
    if (!usuario) return;
    try {
      const blob = await (await fetch(png)).blob();
      const fd = new FormData();
      fd.set("arquivo", blob, "rosto.png");
      const r = await fetch(usuario.rostoAcao, { method: "POST", body: fd });
      const j = (await r.json().catch(() => null)) as { faceUrl?: string } | null;
      setRosto(j?.faceUrl ? { url: j.faceUrl, estado: "ok" } : (x) => ({ ...x, estado: "falhou" }));
    } catch {
      setRosto((x) => ({ ...x, estado: "falhou" }));
    }
  };

  const enviar = () => {
    if (salvar.state !== "idle") return;
    salvar.submit({ intent: "salvar", look: JSON.stringify(look), version: String(version) }, { method: "post", ...(usuario ? { action: usuario.acao } : {}) });
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        enviar();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });
  useEffect(() => {
    if (!sujo) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sujo]);
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => sujo && currentLocation.pathname !== nextLocation.pathname);

  const pecaDaAba = aba !== "base" ? look.slots[aba] : undefined;
  const itemDaAba = pecaDaAba ? itens.get(pecaDaAba.item) : undefined;

  return (
    <div className="flex flex-col gap-4">
      {!usuario && <><Cabecalho
        titulo="Provador"
        desc="O boneco que representa o usuário. Aqui você testa o corpo, as roupas e as animações."
        acoes={
          <>
            <Botao variante="primario" icone={Save} ocupado={salvar.state !== "idle"} onClick={enviar}>
              Salvar boneco de teste
            </Botao>
            <Botao icone={Shuffle} onClick={() => { mudar(sortearLook(d.roupas, { pele: PALETA_PELE, cabelo: PALETA_CABELO })); acenar(); }}>
              Sortear visual
            </Botao>
            <Botao icone={Eraser} onClick={() => mudar({ ...look, slots: {} })} disabled={!Object.keys(look.slots).length}>
              Tirar tudo
            </Botao>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2 text-[0.8rem] text-ink-soft">
        <Link to="/admin/quarto?tipo=vestivel" className="font-semibold hover:text-ink">← Catálogo de roupas</Link>
        <span aria-hidden>·</span>
        {sujo ? <Selo tom="aviso">Alterações não salvas</Selo> : salvoEm ? <span>Salvo às {salvoEm}</span> : <span>Ctrl+S salva</span>}
      </div>
      {d.erro && <Aviso tom="erro">Não consegui ler o catálogo e o boneco agora. Tente recarregar.</Aviso>}
      {!d.erro && d.roupas.length === 0 && (
        <Aviso tom="info">
          Ainda não há roupas no catálogo. <Link to="/admin/quarto?tipo=vestivel" className="font-semibold underline">Importe o kit de roupas</Link> para vestir o boneco.
        </Aviso>
      )}
      </>}
      {salvar.data && !salvar.data.ok && (
        <Aviso tom="erro">
          {salvar.data.msg}{" "}
          {salvar.data.conflito && (
            <button type="button" onClick={() => location.reload()} className="font-semibold underline">
              Recarregar
            </button>
          )}
        </Aviso>
      )}

      <div className={`grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] ${usuario ? "relative z-[1] -mt-12" : ""}`}>
        <Palco
          className={usuario ? "h-[55dvh] min-h-[340px] lg:h-[calc(100dvh-260px)] lg:min-h-[560px]" : "h-[55dvh] min-h-[340px] lg:h-[calc(100dvh-220px)] lg:min-h-[520px]"}
          sobre={
            <>
              <Sobreposicao className="top-3 right-3">
                {(["corpo", "rosto"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={visao === v} onClick={() => setVisao(v)} className={`h-8 rounded-full px-3 text-[0.78rem] font-semibold transition-colors ${visao === v ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10"}`}>
                    {v === "corpo" ? "Corpo" : "Rosto"}
                  </button>
                ))}
              </Sobreposicao>
              <Sobreposicao className="bottom-3 left-3 max-w-[calc(100%-5rem)] flex-wrap">
                {ANIMACOES.map((a) => (
                  <button key={a} type="button" aria-pressed={anim === a} onClick={() => (a === "acenar" ? acenar() : setAnim(a))} className={`h-8 rounded-full px-3 text-[0.78rem] font-semibold transition-colors ${anim === a ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10"}`}>
                    {ROTULO_ANIM[a]}
                  </button>
                ))}
              </Sobreposicao>
              {usuario && (
                <Sobreposicao className="bottom-14 left-1/2 -translate-x-1/2 sm:bottom-3 sm:left-auto sm:right-14 sm:translate-x-0">
                  {sujo && <span className="px-1 text-[0.78rem] whitespace-nowrap">Mudanças não salvas</span>}
                  {salvouAgora && !sujo ? (
                    <span className="inline-flex h-8 items-center gap-1 px-3 text-[0.8rem] font-bold text-[#8ff0bf]"><Check className="size-4" aria-hidden /> Salvo</span>
                  ) : (
                    <button type="button" onClick={enviar} disabled={!sujo || salvar.state !== "idle"} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-[0.8rem] font-bold text-white disabled:opacity-50">
                      {salvar.state !== "idle" && <Loader2 className="size-3.5 animate-spin" aria-hidden />} Salvar
                    </button>
                  )}
                </Sobreposicao>
              )}
            </>
          }
        >
          <Provador3D look={look} itens={itens} anim={anim} visao={visao} onFimAceno={() => setAnim(depoisDoAceno.current)} />
        </Palco>

        <section aria-label="Vestir" className={`flex min-w-0 flex-col gap-3 border border-line bg-surface lg:overflow-y-auto ${usuario ? "rounded-2xl p-4 lg:mt-12 lg:max-h-[calc(100dvh-260px)] lg:min-h-[500px]" : "rounded-[14px] p-3.5 lg:max-h-[calc(100dvh-220px)] lg:min-h-[520px]"}`}>
          {usuario && <SeuRetrato url={rosto.url} estado={rosto.estado} />}
          <div className="flex items-center gap-2">
            <h2 className="text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">Vestir</h2>
            {usuario && (
              <span className="ml-auto flex gap-1.5">
                <button type="button" onClick={() => { mudar(sortearLook(d.roupas, { pele: PALETA_PELE, cabelo: PALETA_CABELO })); acenar(); }} className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-line px-2.5 text-[0.8rem] font-semibold hover:bg-sunken"><Shuffle className="size-3.5" aria-hidden /> Sortear</button>
                <button type="button" onClick={() => mudar({ ...look, slots: {} })} disabled={!Object.keys(look.slots).length} className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-line px-2.5 text-[0.8rem] font-semibold hover:bg-sunken disabled:opacity-50"><Eraser className="size-3.5" aria-hidden /> Tirar tudo</button>
              </span>
            )}
          </div>
          <div role="tablist" aria-label="Partes" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible">
            {ABAS.map((a) => {
              const Icone = ICONES[a.id];
              const vestido = a.id !== "base" && Boolean(look.slots[a.id]);
              return (
                <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} title={a.rotulo} aria-label={a.rotulo} onClick={() => setAba(a.id)} className={`relative grid size-10 shrink-0 place-items-center rounded-full border transition-colors ${aba === a.id ? "border-brand bg-brand text-white" : "border-line text-ink-soft hover:text-ink"}`}>
                  <Icone className="size-[18px]" />
                  {vestido && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-[#4cc98f]" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="text-[0.85rem] font-bold">{ABAS.find((a) => a.id === aba)?.rotulo}</p>

          {aba === "base" ? (
            <Base look={look} onChange={mudar} />
          ) : (
            <>
              <ul className="grid grid-cols-3 gap-2">
                <li>
                  <button type="button" aria-pressed={!pecaDaAba} onClick={() => vestirPeca(aba, null)} className={`flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 text-[0.75rem] font-semibold text-ink-soft ${!pecaDaAba ? "border-brand" : "border-line hover:border-brand/40"}`}>
                    <Ban className="size-6" aria-hidden />
                    Nada
                  </button>
                </li>
                {(porSlot.get(aba) ?? []).map((r) => {
                  const ativo = pecaDaAba?.item === r.id;
                  return (
                    <li key={r.id}>
                      <button type="button" aria-pressed={ativo} title={r.name} onClick={() => vestirPeca(aba, { item: r.id, variante: 0 })} className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 bg-sunken ${ativo ? "border-brand" : "border-line hover:border-brand/40"}`} style={{ backgroundImage: "radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)" }}>
                        {r.thumbUrl ? <img src={r.thumbUrl} alt={r.name} loading="lazy" className="size-full object-contain" /> : <span className="px-1 text-center text-[0.7rem] font-semibold">{r.name}</span>}
                        {ativo && <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-brand text-white"><Check className="size-3.5" aria-hidden /></span>}
                        {!usuario && r.status === "draft" && <span className="absolute bottom-1 left-1 rounded-full bg-ink/70 px-1.5 text-[0.6rem] font-semibold text-surface">Rascunho</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!(porSlot.get(aba) ?? []).length && (
                <p className="text-[0.8rem] text-ink-soft">{usuario ? `Você ainda não tem itens de ${ABAS.find((a) => a.id === aba)?.rotulo.toLowerCase()}. Novos itens chegam com a loja.` : "Nenhum item neste slot ainda."}</p>
              )}
              {pecaDaAba && itemDaAba && <Ajustes peca={pecaDaAba} item={itemDaAba} nome={d.roupas.find((r) => r.id === pecaDaAba.item)?.name ?? ""} onChange={(p) => vestirPeca(aba, p)} />}
            </>
          )}
        </section>
      </div>

      {usuario && salvar.data && !salvar.data.ok && (
        <Aviso tom="erro">
          {salvar.data.msg}{" "}
          {salvar.data.conflito && (
            <button type="button" onClick={() => location.reload()} className="font-semibold underline">
              Recarregar
            </button>
          )}
        </Aviso>
      )}
      {fotografar && (
        <Suspense fallback={null}>
          <Retrato3D look={fotografar} itens={itens} onFoto={(png) => void enviarRosto(png)} />
        </Suspense>
      )}
      <Confirmar aberto={bloqueio.state === "blocked"} titulo="Sair sem salvar?" texto="As mudanças do boneco se perdem." botao="Sair" onConfirmar={() => bloqueio.proceed?.()} onCancelar={() => bloqueio.reset?.()} />
    </div>
  );
}

function Linha({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.75rem] font-semibold text-ink-soft">{titulo}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Bolinha({ cor, ativa, rotulo, onClick, tam = 22 }: { cor: string; ativa: boolean; rotulo: string; onClick: () => void; tam?: number }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} aria-pressed={ativa} onClick={onClick} className={`shrink-0 rounded-full border-2 ${ativa ? "border-ink ring-2 ring-brand/50" : "border-line"}`} style={{ width: tam, height: tam, background: cor }} />
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={`h-8 rounded-full border px-2.5 text-[0.78rem] font-semibold ${ativo ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft hover:text-ink"}`}>
      {children}
    </button>
  );
}

function CorLivre({ valor, onChange, rotulo }: { valor: string; onChange: (c: string) => void; rotulo: string }) {
  return (
    <label className="flex h-[22px] items-center gap-1 rounded-full border border-line pr-2 pl-0.5 text-[0.7rem] font-semibold text-ink-soft" title={rotulo}>
      <input type="color" value={valor} onChange={(e) => onChange(e.target.value)} aria-label={rotulo} className="size-[18px] cursor-pointer rounded-full border-0 bg-transparent p-0" />
      Livre
    </label>
  );
}

/** Aba Base: pele, olhos, sobrancelha, boca, bochecha e cor do cabelo (grátis, sempre trocáveis). */
function Base({ look, onChange }: { look: Look; onChange: (l: Look) => void }) {
  const b = look.base;
  const muda = (p: Partial<Look["base"]>) => onChange({ ...look, base: { ...b, ...p } });
  return (
    <div className="flex flex-col gap-4">
      <Linha titulo="Tom de pele">
        {PALETA_PELE.map((c) => <Bolinha key={c} cor={c} ativa={b.pele === c} rotulo={`Pele ${c}`} onClick={() => muda({ pele: c })} tam={28} />)}
      </Linha>
      <Linha titulo="Olhos">
        {OLHOS.map((o) => <Chip key={o} ativo={b.olhos === o} onClick={() => muda({ olhos: o })}>{ROTULO_OLHOS[o]}</Chip>)}
      </Linha>
      <Linha titulo="Cor dos olhos">
        {CORES_OLHOS.map((c) => <Bolinha key={c} cor={c} ativa={b.corOlhos === c} rotulo={`Olhos ${c}`} onClick={() => muda({ corOlhos: c })} />)}
        <CorLivre valor={b.corOlhos} rotulo="Outra cor dos olhos" onChange={(c) => muda({ corOlhos: c })} />
      </Linha>
      <Linha titulo="Sobrancelha">
        {SOBRANCELHAS.map((o) => <Chip key={o} ativo={b.sobrancelha === o} onClick={() => muda({ sobrancelha: o })}>{ROTULO_SOBRANCELHA[o]}</Chip>)}
      </Linha>
      <Linha titulo="Boca">
        {BOCAS.map((o) => <Chip key={o} ativo={b.boca === o} onClick={() => muda({ boca: o })}>{ROTULO_BOCA[o]}</Chip>)}
      </Linha>
      <Linha titulo="Bochecha rosada">
        <Chip ativo={b.bochecha} onClick={() => muda({ bochecha: true })}>Com</Chip>
        <Chip ativo={!b.bochecha} onClick={() => muda({ bochecha: false })}>Sem</Chip>
      </Linha>
      <Linha titulo="Cor do cabelo">
        {PALETA_CABELO.map((c) => <Bolinha key={c} cor={c} ativa={b.corCabelo === c} rotulo={`Cabelo ${c}`} onClick={() => muda({ corCabelo: c })} />)}
        <CorLivre valor={b.corCabelo} rotulo="Outra cor de cabelo" onChange={(c) => muda({ corCabelo: c })} />
      </Linha>
    </div>
  );
}

/** Variantes do item vestido e, se ele aceita, as cores livres (cor 1 a 3). */
function Ajustes({ peca, item, nome, onChange }: { peca: Peca; item: ItemVestivel; nome: string; onChange: (p: Peca) => void }) {
  const [qual, setQual] = useState(0);
  const v = item.model.variantes[peca.variante] ?? item.model.variantes[0];
  const atuais = [peca.cores?.[0] ?? v.cor1, peca.cores?.[1] ?? v.cor2 ?? v.cor1, peca.cores?.[2] ?? v.cor3 ?? v.cor2 ?? v.cor1];
  const pintar = (c: string) => onChange({ ...peca, cores: atuais.map((x, i) => (i === qual ? c : x)) });
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      <p className="text-[0.85rem] font-semibold">{nome}</p>
      {item.model.variantes.length > 1 && (
        <Linha titulo="Variante">
          {item.model.variantes.map((vv, i) => (
            <Bolinha key={i} cor={vv.cor2 ? `linear-gradient(135deg, ${vv.cor1} 50%, ${vv.cor2} 50%)` : vv.cor1} ativa={peca.variante === i && !peca.cores} rotulo={vv.nome} onClick={() => onChange({ item: peca.item, variante: i })} tam={28} />
          ))}
        </Linha>
      )}
      {item.freeColors && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <button key={i} type="button" aria-pressed={qual === i} onClick={() => setQual(i)} className={`flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[0.75rem] font-semibold ${qual === i ? "border-brand text-ink" : "border-line text-ink-soft"}`}>
                <span className="size-3.5 rounded-full border border-line" style={{ background: atuais[i] }} />
                Cor {i + 1}
              </button>
            ))}
            {peca.cores && (
              <button type="button" onClick={() => onChange({ item: peca.item, variante: peca.variante })} className="ml-auto text-[0.75rem] text-ink-soft underline">
                Voltar à variante
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PALETA_CABELO.map((c) => <Bolinha key={c} cor={c} ativa={atuais[qual] === c && Boolean(peca.cores)} rotulo={`Cor ${qual + 1}: ${c}`} onClick={() => pintar(c)} />)}
            <CorLivre valor={atuais[qual]} rotulo={`Cor ${qual + 1} livre`} onChange={pintar} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Bloco "Seu retrato" (modo usuário): o rosto do boneco que vai para o perfil. */
function SeuRetrato({ url, estado }: { url: string | null; estado: "ok" | "gerando" | "falhou" }) {
  return (
    <div className="flex items-center gap-3 border-b border-line pb-3">
      <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full ring-4 ring-paper" style={{ background: CEU }}>
        {url ? <img src={url} alt="Seu retrato" className="size-full object-cover" /> : <UserRound className="size-6 text-white" aria-hidden />}
        {estado === "gerando" && <span className="absolute inset-0 grid place-items-center bg-black/35"><Loader2 className="size-5 animate-spin text-white" aria-label="Gerando o retrato" /></span>}
      </span>
      <div className="min-w-0">
        <p className="font-bold">Seu retrato</p>
        {estado === "falhou" ? (
          <p className="text-[0.8rem] text-brand dark:text-glow">O retrato não foi atualizado. Salve de novo para tentar.</p>
        ) : (
          <p className="text-[0.8rem] text-ink-soft">{url ? "Aparece no seu perfil. Muda quando você salva o avatar." : "Salve o avatar para gerar o seu retrato."}</p>
        )}
      </div>
    </div>
  );
}
