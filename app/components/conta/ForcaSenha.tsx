import { forcaSenha } from "~/lib/cadastro";

const ROTULO = ["", "Senha fraca", "Senha razoável", "Senha boa", "Senha forte"];
const COR = ["", "bg-brand", "bg-warn", "bg-ok", "bg-ok"];

/** Só informa; quem barra a senha é o servidor. */
export function ForcaSenha({ senha }: { senha: string }) {
  const f = forcaSenha(senha);
  if (!f) return null;
  return (
    <div className="-mt-2">
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= f ? COR[f] : "bg-sunken"}`} />
        ))}
      </div>
      <p className="mt-1 text-[0.78rem] text-ink-soft" aria-live="polite">
        {ROTULO[f]}
      </p>
    </div>
  );
}
