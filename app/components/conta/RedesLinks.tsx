// Redes do perfil: escolhe a rede e digita só o usuário (o site monta o link).
import { Plus, X } from "lucide-react";
import { limparUsuario, MAX_REDES, REDES, type LinkRede, type RedeId } from "~/lib/perfil/redes";

const campo = "rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none";

export function RedesLinks({ lista, onChange, erro }: { lista: LinkRede[]; onChange: (l: LinkRede[]) => void; erro?: string }) {
  const livres = REDES.filter((r) => !lista.some((l) => l.rede === r.id));
  const mudar = (i: number, p: Partial<LinkRede>) => onChange(lista.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <div className="space-y-3">
      {lista.length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">Nenhuma rede adicionada.</p>}
      {lista.map((l, i) => {
        const rede = REDES.find((r) => r.id === l.rede)!;
        const ruim = !!l.usuario && !rede.regex.test(limparUsuario(l.usuario));
        return (
          <div key={l.rede} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
            <select aria-label={`Rede ${i + 1}`} value={l.rede} onChange={(e) => mudar(i, { rede: e.target.value as RedeId })} className={`${campo} max-sm:col-span-2`}>
              {REDES.filter((r) => r.id === l.rede || livres.includes(r)).map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
            </select>
            <div className="min-w-0">
              <div className="flex items-center rounded-xl border border-line bg-surface focus-within:ring-2 focus-within:ring-link/40" aria-invalid={ruim || undefined}>
                {rede.prefixo && <span className="pl-3.5 text-sm text-ink-soft max-sm:hidden">{rede.prefixo}</span>}
                <input aria-label={`Usuário no ${rede.nome}`} value={l.usuario} onChange={(e) => mudar(i, { usuario: e.target.value })} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="usuário" className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-[1rem] focus:outline-none" />
              </div>
              {ruim && <p className="mt-1 text-[0.85rem] font-medium text-brand dark:text-glow">Use {rede.dica}.</p>}
            </div>
            <button type="button" onClick={() => onChange(lista.filter((_, j) => j !== i))} aria-label={`Tirar ${rede.nome}`} className="grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-sunken hover:text-ink"><X className="size-4" aria-hidden /></button>
          </div>
        );
      })}
      {erro && <p className="text-[0.9rem] font-medium text-brand dark:text-glow">{erro}</p>}
      {lista.length < MAX_REDES && livres.length > 0 && (
        <button type="button" onClick={() => onChange([...lista, { rede: livres[0].id, usuario: "" }])} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold hover:bg-sunken">
          <Plus className="size-4" aria-hidden /> Adicionar rede
        </button>
      )}
    </div>
  );
}
