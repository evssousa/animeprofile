// Tela "Meu avatar" (visual do site público): o provador no modo usuário (só as roupas dele, pílula de
// salvar, retrato do rosto). A mesma tela serve à prévia do painel e, quando o login abrir, a /quarto/avatar.
// docs/plano-quarto-otaku.md, entrega 5, "Tela Meu avatar".
import { Provador, type Roupa, type RoupaDaLoja } from "~/components/mundo/Provador";
import type { Look } from "~/lib/mundo/avatar";
import { CabecalhoMundo } from "./CabecalhoMundo";

export type PropsAvatarDoUsuario = {
  roupas: Roupa[];
  boneco: { look: Look; version: number; faceUrl: string | null };
  acao: string;
  /** Rota só de recurso que recebe o PNG do retrato e devolve { faceUrl }. */
  rostoAcao: string;
  linkQuarto: string;
  linkAvatar: string;
  emPainel?: boolean;
  loja?: RoupaDaLoja[];
  saldo?: number;
};

export function AvatarDoUsuario({ roupas, boneco, acao, rostoAcao, linkQuarto, linkAvatar, emPainel = false, loja, saldo }: PropsAvatarDoUsuario) {
  return (
    <div className="flex flex-col">
      {emPainel && <CabecalhoMundo aba="avatar" linkQuarto={linkQuarto} linkAvatar={linkAvatar} />}
      <Provador dados={{ roupas, boneco: { look: boneco.look, version: boneco.version } }} usuario={{ acao, rostoAcao, faceUrl: boneco.faceUrl, loja, saldo }} />
    </div>
  );
}
