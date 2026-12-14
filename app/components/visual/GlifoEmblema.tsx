// Emblema personalizado: a imagem, ou o emoji quando não há imagem.
export function GlifoEmblema({ imagem, emoji, nome, tamanho = 18 }: { imagem: string | null; emoji?: string | null; nome: string; tamanho?: number }) {
  if (imagem) return <img src={imagem} alt={nome} title={nome} loading="lazy" style={{ width: tamanho, height: tamanho }} className="shrink-0 rounded object-contain" />;
  if (!emoji) return null;
  return (
    <span role="img" aria-label={nome} title={nome} className="grid shrink-0 place-items-center leading-none" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.85 }}>
      {emoji}
    </span>
  );
}
