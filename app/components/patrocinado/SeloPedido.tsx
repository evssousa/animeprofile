// Selo da situação de um pedido de matéria patrocinada (painel).
import { Selo } from "~/components/admin/ui";
import type { Status } from "~/patrocinado/tipos";

const SELOS: Record<Status, [Parameters<typeof Selo>[0]["tom"], string]> = {
  aguardando_envio: ["neutro", "Esperando envio"],
  em_analise: ["aviso", "Para analisar"],
  ajuste: ["info", "Em ajuste"],
  aguardando_pagamento: ["info", "Esperando pagamento"],
  pago: ["ok", "Pago"],
  no_ar: ["ok", "No ar"],
  encerrado: ["neutro", "Encerrado"],
  recusado: ["neutro", "Recusado"],
  expirado: ["neutro", "Expirado"],
  cancelado: ["neutro", "Cancelado"],
};

export function SeloPedido({ status }: { status: Status }) {
  const [tom, texto] = SELOS[status];
  return <Selo tom={tom}>{texto}</Selo>;
}
