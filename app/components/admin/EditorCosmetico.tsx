// Janela de um item de cosmetic_items (hoje, o emblema de nick): ícone, cor, venda e período, com prévia nos 2 temas.
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Bloco, CAMPO, Campo } from "~/components/admin/campos";
import { Botao, Janela } from "~/components/admin/ui";
import { EmblemaNick } from "~/components/visual/EmblemaNick";
import { CATEGORIAS, MOEDAS, paraCampo } from "~/lib/loja/admin-regras";
import { ICONES_EMBLEMA } from "~/lib/visual";
import type { EmblemaNickAdmin } from "~/server/admin/loja-admin.server";

const CATEGORIA = { comum: "Comum", especial: "Especial", animada: "Animado", evento: "Evento" } as const;

export function EditorCosmetico({ item: m, onFechar }: { item: EmblemaNickAdmin; onFechar: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string; erros?: Record<string, string> }>();
  const erros = f.data?.erros ?? {};
  const [icone, setIcone] = useState(m.icone);
  const [tom, setTom] = useState(m.tom ?? "#f1f5f9");
  const [nome, setNome] = useState(m.nome);
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) onFechar();
  }, [f.state, f.data, onFechar]);
  return (
    <Janela
      aberta
      titulo={`Editar “${m.nome}”`}
      onFechar={onFechar}
      rodape={
        <>
          <Botao onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit" form="editor-cosmetico" variante="primario" ocupado={f.state !== "idle"}>
            Salvar
          </Botao>
        </>
      }
    >
      <f.Form id="editor-cosmetico" method="post" className="space-y-5">
        <input type="hidden" name="intent" value="salvar-loja" />
        <input type="hidden" name="id" value={m.id} />
        <input type="hidden" name="value" value={icone} />
        {f.data && !f.data.ok && (
          <p role="alert" className="text-[0.85rem] text-brand dark:text-glow">
            {f.data.erro ?? "Confira os campos marcados."}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {["bg-white text-[#1a1314]", "bg-[#121014] text-white"].map((tema) => (
            <div key={tema} className={`flex items-center justify-center gap-1.5 rounded-xl border border-line p-4 font-bold ${tema}`}>
              Seu nome <EmblemaNick icone={icone} tom={tom} nome={nome} />
            </div>
          ))}
        </div>
        <Bloco titulo="Emblema">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo rotulo="Nome" erro={erros.label}>
              <input name="label" value={nome} onChange={(e) => setNome(e.target.value)} required className={CAMPO} />
            </Campo>
            <Campo rotulo="Cor do ícone" erro={erros.tint}>
              <span className="flex gap-2">
                <input type="color" value={/^#[0-9a-f]{6}$/i.test(tom) ? tom : "#f1f5f9"} onChange={(e) => setTom(e.target.value)} aria-label="Escolher cor" className="h-10 w-14 shrink-0 rounded-lg border border-line bg-surface" />
                <input name="tint" value={tom} onChange={(e) => setTom(e.target.value)} className={CAMPO} />
              </span>
            </Campo>
          </div>
          <div role="radiogroup" aria-label="Ícone" className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
            {Object.entries(ICONES_EMBLEMA).map(([chave, Icone]) => (
              <button key={chave} type="button" role="radio" aria-checked={chave === icone} aria-label={chave} onClick={() => setIcone(chave)} className={`grid aspect-square place-items-center rounded-lg border ${chave === icone ? "border-brand bg-brand-soft" : "border-line hover:bg-sunken"}`}>
                <Icone className="size-5" aria-hidden />
              </button>
            ))}
          </div>
          {erros.value && <p className="text-[0.8rem] text-brand dark:text-glow">{erros.value}</p>}
        </Bloco>
        <Bloco titulo="Venda">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Campo rotulo="Categoria" erro={erros.category}>
              <select name="category" defaultValue={m.categoria} className={CAMPO}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>{CATEGORIA[c]}</option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Preço" erro={erros.price}>
              <input name="price" type="number" min={0} defaultValue={m.preco} required className={CAMPO} />
            </Campo>
            <Campo rotulo="Moeda" erro={erros.currency}>
              <select name="currency" defaultValue={m.moeda} className={CAMPO}>
                {MOEDAS.map((c) => (
                  <option key={c} value={c}>{c === "coins" ? "AP Coins" : "Rubis"}</option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Prêmio do nível" erro={erros.level_required}>
              <input name="level_required" type="number" min={1} max={100} defaultValue={m.nivel ?? ""} placeholder="não" className={CAMPO} />
            </Campo>
            <Campo rotulo="Ordem" erro={erros.sort_order}>
              <input name="sort_order" type="number" defaultValue={m.ordem} required className={CAMPO} />
            </Campo>
          </div>
        </Bloco>
        <Bloco titulo="Período e promoção (horário de Brasília)">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo rotulo="À venda a partir de" erro={erros.available_from}>
              <input name="available_from" type="datetime-local" defaultValue={paraCampo(m.de)} className={CAMPO} />
            </Campo>
            <Campo rotulo="À venda até" erro={erros.available_until}>
              <input name="available_until" type="datetime-local" defaultValue={paraCampo(m.ate)} className={CAMPO} />
            </Campo>
            <Campo rotulo="Preço na promoção" erro={erros.promo_price}>
              <input name="promo_price" type="number" min={0} defaultValue={m.promo ?? ""} placeholder="sem promoção" className={CAMPO} />
            </Campo>
            <Campo rotulo="Promoção até" erro={erros.promo_until}>
              <input name="promo_until" type="datetime-local" defaultValue={paraCampo(m.promoAte)} className={CAMPO} />
            </Campo>
          </div>
        </Bloco>
      </f.Form>
    </Janela>
  );
}
