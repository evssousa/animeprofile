// Tabela dos pacotes de matéria patrocinada (usada no /anuncie e, depois, no mídia kit). Preços em centavos, do loader.
import { Cartao, Eyebrow } from "~/components/base";
import { DURACOES, PACOTES, PACOTES_A_VENDA } from "~/patrocinado/config";
import { formatarReais, type TabelaPrecos } from "~/patrocinado/precos";
import type { Duracao } from "~/patrocinado/tipos";

const faixa = (min: number, max: number) => `${min.toLocaleString("pt-BR")} a ${max.toLocaleString("pt-BR")}`;

export function PacotesPatrocinado({ precos, variante = "tela" }: { precos: TabelaPrecos; variante?: "tela" | "kit" }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PACOTES_A_VENDA.map((codigo) => {
          const p = PACOTES[codigo];
          const [inteiro, centavos] = formatarReais(precos.pacotes[codigo]).replace("R$ ", "").split(",");
          const itens = [
            `${faixa(p.minPalavras, p.maxPalavras)} palavras`,
            p.maxImagens === 1 ? "1 imagem" : `${p.minImagens} a ${p.maxImagens} imagens`,
            p.maxLinks === 1 ? "1 link" : `Até ${p.maxLinks} links`,
            "Vídeo do YouTube (opcional)",
          ];
          return (
            <Cartao key={codigo} className="flex flex-col gap-4">
              <Eyebrow>{p.nome}</Eyebrow>
              <p className="font-display leading-none font-bold whitespace-nowrap tabular-nums">
                <span className="mr-1 align-top text-xl text-ink-soft">R$</span>
                <span className={variante === "kit" ? "text-[2.75rem]" : "text-[3.5rem]"}>{inteiro}</span>
                <span className="text-2xl">,{centavos}</span>
              </p>
              <p className="text-sm text-ink-soft">6 meses no ar incluídos</p>
              <ul className="flex flex-col gap-1.5 text-sm font-semibold">
                {itens.map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand" />
                    {i}
                  </li>
                ))}
              </ul>
            </Cartao>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-line bg-sunken px-4 py-3 text-sm text-ink-soft">
        <span>Tempo no ar:</span>
        {(Object.keys(DURACOES) as Duracao[]).map((d) => (
          <span key={d}>
            {DURACOES[d].nome} · <strong className="text-ink">{precos.duracoes[d] ? `+ ${formatarReais(precos.duracoes[d])}` : "incluído"}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}
