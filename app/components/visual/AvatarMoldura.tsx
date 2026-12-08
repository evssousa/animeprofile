// Foto do perfil com a moldura por cima (a arte é um PNG com vão circular no centro) ou com uma forma (hexágono, estrela...).
// Sem nada, é a foto redonda. Com moldura a forma não vale: a arte da moldura é redonda.
import { FORMAS_AVATAR, formaEfetiva } from "~/lib/visual-registro";
import { estiloMoldura, sobraMoldura } from "~/lib/visual";
import type { VisualConta } from "~/server/loja/visual.server";

export function AvatarMoldura({ src, nome, tamanho, moldura, forma, className = "", fotoClassName = "" }: {
  src?: string | null; nome: string; tamanho: number; moldura?: VisualConta["moldura"] | null; forma?: VisualConta["forma"] | null; className?: string; fotoClassName?: string;
}) {
  const sobra = moldura ? sobraMoldura(moldura.encaixe, tamanho) : null;
  const f = formaEfetiva({ forma, moldura });
  if (f) {
    // Com forma, o `ring` redondo não acompanha o recorte: o contorno vira uma camada da mesma forma (4 px; 2 px em foto pequena).
    const recorte = FORMAS_AVATAR[f];
    const borda = tamanho >= 48 ? 4 : 2;
    return (
      <span className={`inline-block shrink-0 bg-surface ${className}`} style={{ width: tamanho, height: tamanho, padding: borda, clipPath: recorte }}>
        {src ? (
          <img src={src} alt={nome} width={tamanho} height={tamanho} className="size-full object-cover" style={{ clipPath: recorte }} />
        ) : (
          <span aria-label={nome} role="img" className="grid size-full place-items-center bg-brand font-extrabold text-brand-ink" style={{ fontSize: tamanho * 0.4, clipPath: recorte }}>
            {nome.trim().charAt(0).toUpperCase() || "?"}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: tamanho, height: tamanho, margin: sobra ? `${sobra.top}px ${sobra.right}px ${sobra.bottom}px ${sobra.left}px` : undefined }}>
      {src ? (
        <img src={src} alt={nome} width={tamanho} height={tamanho} className={`size-full rounded-full object-cover ${fotoClassName}`} />
      ) : (
        <span aria-label={nome} role="img" className={`grid size-full place-items-center rounded-full bg-brand font-extrabold text-brand-ink ${fotoClassName}`} style={{ fontSize: tamanho * 0.4 }}>
          {nome.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      {moldura && <img src={moldura.imagem} alt="" aria-hidden loading="lazy" className="pointer-events-none absolute z-10 max-w-none select-none" style={estiloMoldura(moldura.encaixe)} />}
    </span>
  );
}
