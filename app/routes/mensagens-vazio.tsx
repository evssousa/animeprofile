// /mensagens sem conversa aberta: no computador, a cena à direita (no celular só a lista aparece).
import { useOutletContext } from "react-router";
import type { Route } from "./+types/mensagens-vazio";
import { Cena } from "~/components/mensagens/Cena";
import type { ContextoMensagens } from "~/components/mensagens/tipos";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "mensagens");
  return null;
}

export default function NadaAberto() {
  const { boneco } = useOutletContext<ContextoMensagens>();
  return (
    <div className="grid flex-1 place-items-center p-8">
      <Cena bonecos={[boneco, null]} titulo="Suas conversas" texto="Escolha uma conversa ao lado. Para começar outra, abra o perfil de um amigo e toque em Mensagem." />
    </div>
  );
}
