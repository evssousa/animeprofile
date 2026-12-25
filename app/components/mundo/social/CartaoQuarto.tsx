// Cartão de um quarto (início, visitar, visita e perfil): a foto sobre o palco creme, o rosto do dono, o nome e as curtidas.
import { Link } from "react-router";
import { Heart, Sofa } from "lucide-react";
import type { CartaoQuarto as Cartao } from "~/server/mundo/social.server";
import { Rosto } from "./apoio";

const curto = new Intl.NumberFormat("pt-BR", { notation: "compact" });

export function CartaoQuarto({ q, grande = false }: { q: Cartao; grande?: boolean }) {
  return (
    <li className={grande ? "col-span-2 lg:row-span-2 lg:grid" : "min-w-0"}>
      <Link to={`/u/${q.username}/quarto`} className={`group block min-w-0 ${grande ? "lg:flex lg:flex-col" : ""}`}>
        <span className={`palco-creme grid place-items-center overflow-hidden rounded-[20px] lg:rounded-3xl ${grande ? "aspect-[16/11] p-[3%] lg:aspect-auto lg:min-h-0 lg:flex-1" : "aspect-[1/.9] p-[5%]"}`}>
          {q.fotoUrl ? (
            <img src={q.fotoUrl} alt="" loading="lazy" width={1200} height={900} className={`palco-foto h-auto w-full object-contain scale-[1.3] transition-transform duration-300 group-hover:scale-[1.37] motion-reduce:transition-none ${grande ? "max-w-[440px]" : ""}`} />
          ) : (
            <Sofa className="size-10 text-[#6b5a50]/50" aria-hidden />
          )}
        </span>
        <span className="mt-2.5 flex items-center gap-2">
          <Rosto url={q.retrato} nome={q.nome} tamanho="size-8 sm:size-9" />
          <span className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold group-hover:underline">
            <span className="sr-only">Quarto de </span>
            {q.nome}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm text-ink-soft tabular-nums">
            <Heart className="size-4" aria-hidden />
            {curto.format(q.curtidas)}
            <span className="sr-only"> curtidas</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Grade de quartos. `destaque`: o primeiro aparece grande (só quando as linhas fecham certinho). */
export function GradeQuartos({ quartos, destaque = false }: { quartos: Cartao[]; destaque?: boolean }) {
  const grande = destaque && (quartos.length === 3 || quartos.length >= 5);
  const lista = grande && quartos.length > 5 ? quartos.slice(0, 5) : quartos;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-6">
      {lista.map((q, i) => (
        <CartaoQuarto key={q.username} q={q} grande={grande && i === 0} />
      ))}
    </ul>
  );
}
