// Foto redonda do perfil com a moldura por cima (a arte é um PNG com vão no centro). Sem moldura, é só a foto.
import type { ReactNode } from "react";
import { estiloMoldura, sobraMoldura } from "~/lib/visual";
import type { VisualConta } from "~/server/loja/visual.server";

export function AvatarMoldura({ src, nome, tamanho, moldura, className = "", fotoClassName = "", selo, adiar }: { src?: string | null; nome: string; tamanho: number; moldura?: VisualConta["moldura"] | null; className?: string; fotoClassName?: string; selo?: ReactNode; /** Só baixa a foto quando ela chega perto da tela. */ adiar?: boolean }) {
  const sobra = moldura ? sobraMoldura(moldura.encaixe, tamanho) : null;
  return (
    <span data-moldura={moldura ? "" : undefined} className={`relative inline-block shrink-0 ${className}`} style={{ width: tamanho, height: tamanho, margin: sobra ? `${sobra.top}px ${sobra.right}px ${sobra.bottom}px ${sobra.left}px` : undefined }}>
      {src ? (
        <img data-foto loading={adiar ? "lazy" : undefined} src={src} alt={nome} width={tamanho} height={tamanho} className={`size-full rounded-full object-cover ${fotoClassName}`} />
      ) : (
        <span data-foto aria-label={nome} role="img" className={`grid size-full place-items-center rounded-full bg-brand font-extrabold text-brand-ink ${fotoClassName}`} style={{ fontSize: tamanho * 0.4 }}>
          {nome.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      {moldura && <img src={moldura.imagem} alt="" aria-hidden loading="lazy" className="pointer-events-none absolute z-10 max-w-none select-none" style={estiloMoldura(moldura.encaixe)} />}
      {selo}
    </span>
  );
}
