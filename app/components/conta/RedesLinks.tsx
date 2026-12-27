// Redes do perfil: toca no ícone da rede e digita só o usuário (o site monta o link).
import { X } from "lucide-react";
import { IconeRede } from "~/components/perfil/IconeRede";
import { limparUsuario, MAX_REDES, REDES, type LinkRede } from "~/lib/perfil/redes";

export function RedesLinks({ lista, onChange, erro }: { lista: LinkRede[]; onChange: (l: LinkRede[]) => void; erro?: string }) {
  const livres = REDES.filter((r) => !lista.some((l) => l.rede === r.id));
  const cheia = lista.length >= MAX_REDES;
  return (
    <div className="space-y-5">
      {lista.length > 0 && (
        <ul className="grid grid-cols-1 gap-3">
          {lista.map((l, i) => {
            const rede = REDES.find((r) => r.id === l.rede)!;
            const ruim = !!l.usuario && !rede.regex.test(limparUsuario(l.usuario));
            return (
              <li key={l.rede}>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken" title={rede.nome}><IconeRede rede={l.rede} /></span>
                  <div className="flex min-w-0 flex-1 items-center rounded-2xl bg-sunken focus-within:ring-2 focus-within:ring-link/40">
                    {rede.prefixo && <span className="pl-4 text-ink-soft max-sm:hidden">{rede.prefixo}</span>}
                    <input id={`rede-${l.rede}`} aria-label={`Usuário no ${rede.nome}`} aria-invalid={ruim || undefined} value={l.usuario} onChange={(e) => onChange(lista.map((x, j) => (j === i ? { ...x, usuario: e.target.value } : x)))} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={`Seu usuário no ${rede.nome}`} className={`h-12 min-w-0 flex-1 bg-transparent pr-3 text-[1rem] focus:outline-none ${rede.prefixo ? "max-sm:pl-4" : "pl-4"}`} />
                    <button type="button" onClick={() => onChange(lista.filter((_, j) => j !== i))} aria-label={`Tirar ${rede.nome}`} title="Tirar" className="grid size-11 shrink-0 place-items-center text-ink-soft hover:text-ink"><X className="size-4" aria-hidden /></button>
                  </div>
                </div>
                {ruim && <p className="mt-1.5 pl-14 text-sm font-medium text-link">Use {rede.dica}.</p>}
              </li>
            );
          })}
        </ul>
      )}
      {erro && <p className="font-medium text-link">{erro}</p>}
      {cheia ? (
        <p className="text-sm text-ink-soft">Você chegou ao limite de {MAX_REDES} redes.</p>
      ) : (
        <div>
          <h3 className="mb-2.5 font-semibold">{lista.length ? "Adicionar outra" : "Qual você usa?"}</h3>
          <ul className="flex flex-wrap gap-2">
            {livres.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => { onChange([...lista, { rede: r.id, usuario: "" }]); requestAnimationFrame(() => document.getElementById(`rede-${r.id}`)?.focus()); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-sunken px-4 text-[0.95rem] font-semibold hover:text-link">
                  <IconeRede rede={r.id} /> {r.nome}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
