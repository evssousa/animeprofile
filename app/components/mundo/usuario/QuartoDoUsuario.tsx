// Tela "Meu quarto" (visual do site público): faixa escura, palco subindo sobre ela e o editor no modo usuário (gaveta
// "Meus itens", pílula de salvar, Guardar). Sem quarto ainda: a primeira visita. A mesma tela serve à prévia do painel e,
// quando o login abrir, a /quarto. docs/plano-quarto-otaku.md, entrega 5, "Tela Meu quarto".
import { EditorLugar, type DadosEditor, type MovelDaLoja } from "~/components/mundo/EditorLugar";
import { CabecalhoMundo } from "./CabecalhoMundo";
import { PrimeiraVisita, type OpcaoInicial } from "./PrimeiraVisita";

export type PropsQuartoDoUsuario = {
  dados: (DadosEditor & { qtd: Record<number, number | null> }) | null;
  opcoes: OpcaoInicial[];
  /** Endereço que recebe o "salvar" e o "criar" (a própria rota). */
  acao: string;
  linkQuarto: string;
  linkAvatar: string;
  /** Boneco nunca salvo: mostra o convite para montar o avatar. */
  bonecoPadrao: boolean;
  emPainel?: boolean;
  /** Aba "Início" (hub do Quarto Otaku); ausente na prévia do painel. */
  linkInicio?: string;
  /** Endereço da foto do quarto (padrão: `<acao>/foto`). */
  fotoAcao?: string;
  /** Loja do quarto (móveis à venda) e o saldo de AP; ausentes na prévia do painel. */
  loja?: MovelDaLoja[];
  saldo?: number;
};

export function QuartoDoUsuario({ dados, opcoes, acao, linkQuarto, linkAvatar, bonecoPadrao, emPainel = false, linkInicio, fotoAcao, loja, saldo }: PropsQuartoDoUsuario) {
  return (
    <div className="flex flex-col">
      <CabecalhoMundo aba="quarto" linkQuarto={linkQuarto} linkAvatar={linkAvatar} linkInicio={linkInicio} emPainel={emPainel} />
      <div className="flex flex-col gap-4 px-0 sm:px-2">
        {dados ? (
          <EditorLugar dados={dados} titulo="Meu quarto" desc="" pilula="Meu quarto" usuario={{ qtd: dados.qtd, acao, avisoBoneco: bonecoPadrao ? linkAvatar : null, fotoAcao: fotoAcao ?? `${acao.replace(/\/$/, "")}/foto`, loja, saldo }} />
        ) : (
          <PrimeiraVisita opcoes={opcoes} />
        )}
      </div>
    </div>
  );
}
