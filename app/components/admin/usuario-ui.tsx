// Peças da tela Usuários do painel (lista e ficha).

export function Avatar({ url, nome, tamanho = 40 }: { url: string | null; nome: string; tamanho?: number }) {
  const estilo = { width: tamanho, height: tamanho };
  return url ? (
    <img src={url} alt="" width={tamanho} height={tamanho} loading="lazy" className="shrink-0 rounded-full object-cover" style={estilo} />
  ) : (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand dark:text-glow" style={estilo}>
      {(nome.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

export const entraCom = (u: { senha: boolean; google: boolean }) => (u.senha && u.google ? "senha e Google" : u.senha ? "senha" : u.google ? "Google" : "sem forma de entrar");
