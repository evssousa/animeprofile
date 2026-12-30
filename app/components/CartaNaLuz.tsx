// Uma figurinha solta (home, feed, figurinha do dia) com o mesmo foil dos álbuns: a luz acompanha a rolagem e o mouse.
import type { ComponentProps } from "react";
import { Carta } from "./Carta";
import { useLuzDaLista } from "~/lib/use-inclinar";

export function CartaNaLuz(p: Omit<ComponentProps<typeof Carta>, "foil">) {
  const luz = useLuzDaLista<HTMLSpanElement>(`${p.src}|${p.raridade}`);
  return (
    <span ref={luz} className="block">
      <span data-foil={p.raridade === "comum" ? undefined : ""} className="inclina inclina--lista block">
        <Carta {...p} foil="lista" />
      </span>
    </span>
  );
}
