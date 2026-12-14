// Emblemas especiais (eventos e marcos): até N ao lado do nome. Só aparece para quem tem algum.
import { useState } from "react";
import { BOTAO_SECUNDARIO, CARTAO } from "~/components/base";
import { GlifoEmblema } from "~/components/visual/GlifoEmblema";
import type { EstadoLoja } from "~/server/loja/loja.server";

export function EmblemasEspeciais({ especiais, usando, max, ocupado, aoSalvar }: { especiais: EstadoLoja["especiais"]; usando: string[]; max: number; ocupado: boolean; aoSalvar: (ids: string[]) => void }) {
  const [marcados, setMarcados] = useState<string[]>(usando);
  if (!especiais.length) return null;
  const mudou = marcados.length !== usando.length || marcados.some((m) => !usando.includes(m));
  const alternar = (id: string) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  return (
    <section aria-labelledby="titulo-especiais" className={`${CARTAO} mt-6 p-5`}>
      <h2 id="titulo-especiais" className="font-display text-lg font-bold">
        Seus emblemas especiais
      </h2>
      <p className="text-sm text-ink-soft">Ganhos em eventos e marcos. Use até {max} ao lado do nome.</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {especiais.map((e) => {
          const on = marcados.includes(e.id);
          const bloqueado = !on && marcados.length >= max;
          return (
            <li key={e.id}>
              <label title={bloqueado ? `Máximo de ${max}` : undefined} className={`flex min-h-11 items-center gap-2 rounded-xl bg-sunken px-3 text-sm ${bloqueado ? "opacity-50" : ""}`}>
                <input type="checkbox" checked={on} disabled={bloqueado} onChange={() => alternar(e.id)} className="size-4 accent-[var(--brand)]" />
                <span aria-hidden>
                  <GlifoEmblema imagem={e.imagem} emoji={e.emoji} nome={e.nome} tamanho={28} />
                </span>
                <span className="truncate">{e.nome}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {mudou && (
        <button type="button" onClick={() => aoSalvar(marcados)} disabled={ocupado} className={`${BOTAO_SECUNDARIO} mt-3`}>
          Salvar
        </button>
      )}
    </section>
  );
}
