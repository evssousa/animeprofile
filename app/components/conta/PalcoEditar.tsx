// Topo do Editar perfil: o mesmo topo da página pública, ao vivo, com a troca de foto, capa, boneco e visual no próprio lugar.
import { useState } from "react";
import { Link } from "react-router";
import { Camera, Eye, ImagePlus, Loader2, Palette, Shirt, Trash2 } from "lucide-react";
import { ACAO, ACAO_REDONDA, CabecalhoPerfil, type DadosTopo } from "~/components/perfil/CabecalhoPerfil";
import type { VisualConta } from "~/server/loja/visual.server";
import { EncaixarImagem } from "./EncaixarImagem";
import type { useEnviarFoto } from "./useEnviarFoto";

type Envio = ReturnType<typeof useEnviarFoto>;
const TIPOS = "image/jpeg,image/png,image/webp";
const SOBRE = "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-black/60 text-[0.85rem] font-semibold text-white hover:bg-black/75 disabled:opacity-60";
const giro = <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />;

export function PalcoEditar({ p, visual, boneco, foto, capa, comBoneco, comLoja, link }: { /** Endereço da página pública (null: ainda sem @). */ link: string | null; p: DadosTopo; visual: VisualConta | null; boneco: string | null; foto: Envio; capa: Envio; comBoneco: boolean; comLoja: boolean }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const campo = (e: Envio) => (
    <>
      <input ref={e.input} type="file" accept={TIPOS} hidden onChange={(ev) => { setAviso(e.escolhida(ev.target.files?.[0] ?? null)); ev.target.value = ""; }} />
      {e.encaixando && <EncaixarImagem arquivo={e.encaixando} tipo={e.tipo} onFechar={e.desistir} onUsar={e.usar} />}
    </>
  );
  const erro = aviso ?? foto.erro ?? capa.erro;
  return (
    <section aria-label="Seu perfil, ao vivo">
      {campo(foto)}
      {campo(capa)}
      <CabecalhoPerfil
        previa
        p={p}
        totalPosts={0}
        visual={visual}
        boneco={boneco}
        sobreCapa={
          <div className="absolute top-3 left-3 z-[3] flex gap-2 lg:top-5 lg:left-5">
            <button type="button" disabled={capa.enviando} onClick={capa.escolher} className={`${SOBRE} px-4`}>
              {capa.enviando ? giro : <ImagePlus className="size-4" aria-hidden />} {capa.url ? "Trocar capa" : "Escolher capa"}
            </button>
            {capa.url && <button type="button" disabled={capa.enviando} onClick={() => (setAviso(null), capa.remover())} aria-label="Remover capa" title="Remover capa" className={`${SOBRE} w-10`}><Trash2 className="size-4" aria-hidden /></button>}
          </div>
        }
        naFoto={
          <button type="button" disabled={foto.enviando} onClick={foto.escolher} aria-label={foto.url ? "Trocar foto de perfil" : "Escolher foto de perfil"} title="Trocar foto" className="absolute -top-1 -right-2 z-20 grid size-11 place-items-center rounded-full border-[3px] border-paper bg-gradient-brand disabled:opacity-80 lg:top-2 lg:right-0 lg:size-12">
            {foto.enviando ? giro : <Camera className="size-[18px]" aria-hidden />}
          </button>
        }
        acoes={
          <>
            {comBoneco && <Link to="/quarto/avatar" className={`${ACAO} max-lg:flex-1 max-lg:!px-3`}><Shirt className="size-[18px] max-[359px]:hidden" aria-hidden /> Boneco</Link>}
            {comLoja && <Link to="/loja?ver=meus" className={`${ACAO} max-lg:flex-1 max-lg:!px-3`}><Palette className="size-[18px] max-[359px]:hidden" aria-hidden /> Moldura e cor</Link>}
            {link && <Link to={link} aria-label="Ver meu perfil" title="Ver meu perfil" className={ACAO_REDONDA}><Eye className="size-[18px]" aria-hidden /></Link>}
          </>
        }
      />
      {erro && <p role="alert" className="mt-3 font-medium text-link">{erro}</p>}
    </section>
  );
}
