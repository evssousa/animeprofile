// Vitrine do perfil: até 6 figurinhas (as fixadas pelo dono primeiro), com a mesma frente do álbum. Cartões estáticos, sem coleção de quem olha.
import { Link } from "react-router";
import { Sparkles } from "lucide-react";
import { FaceFigurinha, moldura } from "~/components/stickers";
import { Cartao } from "~/components/perfil/SecoesPerfil";
import { RARITY_LABEL, RARITY_STYLE, type Rarity } from "~/lib/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

export function VitrineFigurinhas({ itens, verTudo }: { itens: PerfilPublico["vitrine"]; verTudo?: () => void }) {
  if (itens.length === 0) return null;
  return (
    <Cartao id="vitrine" titulo="Figurinhas em destaque" icone={Sparkles} verTudo={verTudo}>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {itens.map((f) => {
          const r = (f.raridade in RARITY_STYLE ? f.raridade : "comum") as Rarity;
          const classe = `${moldura(r)} flex aspect-[3/4] w-full flex-col`;
          const titulo = `${f.nome} · ${RARITY_LABEL[r]}`;
          const face = <FaceFigurinha raridade={r} numero={f.numero} nome={f.nome} thumb={f.thumb} estrelas={f.estrelas} fixada={f.fixada} compacta />;
          return (
            <li key={f.id}>
              {f.albumSlug ? (
                <Link to={`/figurinhas/${f.albumSlug}`} title={titulo} className={`${classe} transition hover:-translate-y-0.5 hover:shadow-glow motion-reduce:transition-none`}>{face}</Link>
              ) : (
                <div title={titulo} className={classe}>{face}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}
