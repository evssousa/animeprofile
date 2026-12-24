// Qualquer endereço que não existe. Com uma rota casando, o loader da raiz também roda, e o menu da página 404 mostra só os
// sistemas abertos (sem ela, o menu cairia no padrão do código e mostraria sistema fechado).
import { data } from "react-router";

const naoEncontrada = () => {
  throw data(null, { status: 404 });
};
export const loader = naoEncontrada;
export const action = naoEncontrada;

export default function NaoEncontrada() {
  return null; // nunca aparece: o loader sempre lança o 404, desenhado pelo ErrorBoundary da raiz
}
