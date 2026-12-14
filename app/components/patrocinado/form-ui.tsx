// Peças de formulário do link do cliente de matéria patrocinada (docs/plano-anuncie.md, Tela 3).
import type { ReactNode } from "react";
import { CARTAO, Eyebrow } from "~/components/base";

export const rotulo = "text-sm font-semibold";
export const inputCls =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none";

/** Grupo numerado do formulário ("01 Quem anuncia"). */
export function Grupo({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <fieldset className={`${CARTAO} flex min-w-0 flex-col gap-5 p-5 sm:p-6`}>
      <legend className="sr-only">{titulo}</legend>
      <Eyebrow>
        {String(n).padStart(2, "0")} · {titulo}
      </Eyebrow>
      {children}
    </fieldset>
  );
}

/** Cartão de escolha única (rádio). */
export function Opcao({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label
      className={`flex cursor-pointer flex-col gap-1 rounded-2xl border-2 p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/60 ${
        checked ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/40"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

/** Aviso grande de situação do pedido. */
export function Faixa({ tom, titulo, children }: { tom: "ok" | "aviso"; titulo: string; children: ReactNode }) {
  return (
    <section className={`flex max-w-[720px] flex-col gap-3 rounded-2xl border p-5 sm:p-6 ${tom === "ok" ? "border-ok/40 bg-ok-soft" : "border-warn/40 bg-warn-soft"}`}>
      <h2 className={`text-xs font-bold tracking-[0.18em] uppercase ${tom === "ok" ? "text-ok" : "text-warn"}`}>{titulo}</h2>
      {children}
    </section>
  );
}
