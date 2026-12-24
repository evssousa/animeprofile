// Peças do painel que o módulo de redes e vídeos usa, com o visual do kit do painel (~/components/admin/ui). Os nomes são os do
// núcleo do módulo (app/social e app/video), para as telas continuarem quase iguais às do respawnou.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Aviso, Botao, Cabecalho, Cartao, Numero, Selo } from "~/components/admin/ui";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const adminMeta = (titulo: string) => [{ title: `${titulo} · Painel Anime Profile` }, { name: "robots", content: "noindex, nofollow" }];

export const PageTitle = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => <Cabecalho titulo={children as string} acoes={aside} />;

export const Card = ({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) => (
  <Cartao titulo={title as string | undefined} className={className}>
    {children}
  </Cartao>
);

export const Stat = ({ label, value, tone }: { label: string; value: ReactNode; tone?: "warn" }) => <Numero rotulo={label} valor={tone === "warn" ? <span className="text-warn">{value}</span> : value} />;

const ESTADOS: Record<string, [tom: "ok" | "aviso" | "info" | "erro" | "neutro", rotulo: string]> = {
  ok: ["ok", "ok"],
  published: ["ok", "publicado"],
  new: ["info", "na fila"],
  pending: ["info", "na fila"],
  sending: ["info", "enviando"],
  draft: ["neutro", "rascunho"],
  preview: ["neutro", "prévia"],
  skipped: ["neutro", "pulado"],
  expired: ["neutro", "expirou"],
  error: ["erro", "erro"],
  failed: ["erro", "falhou"],
};

export function Pill({ status }: { status: string }) {
  const [tom, rotulo] = ESTADOS[status] ?? ["neutro", status];
  return <Selo tom={tom}>{rotulo}</Selo>;
}

/** Botão de formulário: aqui o padrão é enviar (as telas do módulo contam com isso). */
export function Button({ tone = "default", type = "submit", children, ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "default" | "danger" }) {
  return (
    <Botao {...resto} className="max-w-full max-sm:h-auto max-sm:min-h-11 max-sm:py-1.5 max-sm:!whitespace-normal" type={type} variante={tone === "primary" ? "primario" : tone === "danger" ? "perigo" : "secundario"}>
      {children}
    </Botao>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.8rem] font-bold">{label}</span>
      {children}
      {hint && <span className="text-[0.75rem] text-ink-soft">{hint}</span>}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink placeholder:text-ink-soft focus:border-brand focus:outline-none";

export const Notice = ({ tone = "ok", children }: { tone?: "ok" | "warn"; children: ReactNode }) => <Aviso tom={tone === "ok" ? "ok" : "aviso"}>{children}</Aviso>;

/** Data/hora curta no fuso de Brasília. */
export function when(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
