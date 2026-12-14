// Janela de edição dos campos de uma moldura. A imagem e o encaixe entram na fatia 2; aqui a imagem é só prévia.
import { useEffect, type ReactNode } from "react";
import { useFetcher } from "react-router";
import { Botao, Janela } from "~/components/admin/ui";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { CATEGORIAS, MOEDAS, RARIDADES, paraCampo } from "~/lib/loja/admin-regras";
import type { MolduraAdmin } from "~/server/admin/loja-admin.server";

export const NOME_CATEGORIA = { comum: "Comum", especial: "Especial", animada: "Animada", evento: "Evento" } as const;
export const NOME_RARIDADE = { raro: "Raro", epico: "Épico", lendario: "Lendário" } as const;
const NOME_MOEDA = { coins: "AP Coins", rubis: "Rubis" } as const;
const campo = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[0.9rem] text-ink max-sm:text-base";

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-[0.75rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function Campo({ rotulo, erro, children }: { rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1 text-[0.75rem] font-semibold text-ink-soft">
      {rotulo}
      {children}
      {erro && <span className="text-[0.8rem] font-normal text-brand dark:text-glow">{erro}</span>}
    </label>
  );
}

export function EditorMoldura({ moldura: m, onFechar }: { moldura: MolduraAdmin; onFechar: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string; erros?: Record<string, string> }>();
  const erros = f.data?.erros ?? {};
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) onFechar();
  }, [f.state, f.data, onFechar]);
  const visual = { imagem: m.imagem, encaixe: m.encaixe };
  return (
    <Janela
      aberta
      titulo={`Editar “${m.nome}”`}
      onFechar={onFechar}
      rodape={
        <>
          <Botao onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit" form="editor-moldura" variante="primario" ocupado={f.state !== "idle"}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-[1fr_14rem]">
        <f.Form id="editor-moldura" method="post" className="space-y-5">
          <input type="hidden" name="intent" value="salvar" />
          <input type="hidden" name="id" value={m.id} />
          {f.data && !f.data.ok && (
            <p role="alert" className="text-[0.85rem] text-brand dark:text-glow">
              {f.data.erro ?? "Confira os campos marcados."}
            </p>
          )}
          <Bloco titulo="Identidade">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Nome" erro={erros.label}>
                <input name="label" defaultValue={m.nome} required className={campo} />
              </Campo>
              <Campo rotulo="Anime" erro={erros.anime}>
                <input name="anime" defaultValue={m.anime} className={campo} />
              </Campo>
            </div>
            <Campo rotulo="Descrição" erro={erros.description}>
              <textarea name="description" defaultValue={m.descricao} rows={2} className={`${campo} h-auto py-2`} />
            </Campo>
          </Bloco>
          <Bloco titulo="Venda">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Campo rotulo="Categoria" erro={erros.category}>
                <select name="category" defaultValue={m.categoria} className={campo}>
                  {CATEGORIAS.map((c) => (
                    <option key={c} value={c}>{NOME_CATEGORIA[c]}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Raridade" erro={erros.tier}>
                <select name="tier" defaultValue={m.raridade} className={campo}>
                  {RARIDADES.map((r) => (
                    <option key={r} value={r}>{NOME_RARIDADE[r]}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Preço" erro={erros.price}>
                <input name="price" type="number" min={0} defaultValue={m.preco} required className={campo} />
              </Campo>
              <Campo rotulo="Moeda" erro={erros.currency}>
                <select name="currency" defaultValue={m.moeda} className={campo}>
                  {MOEDAS.map((c) => (
                    <option key={c} value={c}>{NOME_MOEDA[c]}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Prêmio do nível" erro={erros.level_required}>
                <input name="level_required" type="number" min={1} max={100} defaultValue={m.nivel ?? ""} placeholder="não" className={campo} />
              </Campo>
              <Campo rotulo="Ordem" erro={erros.sort_order}>
                <input name="sort_order" type="number" defaultValue={m.ordem} required className={campo} />
              </Campo>
            </div>
          </Bloco>
          <Bloco titulo="Período e promoção (horário de Brasília)">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="À venda a partir de" erro={erros.available_from}>
                <input name="available_from" type="datetime-local" defaultValue={paraCampo(m.de)} className={campo} />
              </Campo>
              <Campo rotulo="À venda até" erro={erros.available_until}>
                <input name="available_until" type="datetime-local" defaultValue={paraCampo(m.ate)} className={campo} />
              </Campo>
              <Campo rotulo="Preço na promoção" erro={erros.promo_price}>
                <input name="promo_price" type="number" min={0} defaultValue={m.promo ?? ""} placeholder="sem promoção" className={campo} />
              </Campo>
              <Campo rotulo="Promoção até" erro={erros.promo_until}>
                <input name="promo_until" type="datetime-local" defaultValue={paraCampo(m.promoAte)} className={campo} />
              </Campo>
            </div>
          </Bloco>
        </f.Form>
        <div className="order-first flex items-center justify-around gap-4 self-start rounded-xl bg-sunken p-4 md:sticky md:top-0 md:order-none md:flex-col">
          {[128, 104, 40].map((t) => (
            <span key={t} className="p-2">
              <AvatarMoldura src="/logo-192.png" nome={`Prévia em ${t} px`} tamanho={t} moldura={visual} />
            </span>
          ))}
        </div>
      </div>
    </Janela>
  );
}
