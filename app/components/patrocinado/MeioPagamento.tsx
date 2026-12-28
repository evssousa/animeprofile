// PayPal na página do pedido: botões da cobrança da matéria e a escolha do meio na prorrogação e nos destaques.
import { Form, useNavigation } from "react-router";
import { BOTAO_SECUNDARIO } from "~/components/base";
import { emDolar, formatarMoeda, type ConfigPaypal, type Meio, type Moeda } from "~/patrocinado/paypal";
import { Opcao, rotulo } from "./form-ui";

const CONTA: Record<Moeda, string> = { BRL: "Conta PayPal do Brasil", USD: "Conta PayPal de outro país" };

export function BotoesPaypal({ centavos, cfg }: { centavos: number; cfg: ConfigPaypal }) {
  const ocupado = useNavigation().state !== "idle";
  const usd = emDolar(centavos, cfg);
  const opcoes: [Moeda, number][] = [["BRL", centavos], ...(usd ? ([["USD", usd]] as [Moeda, number][]) : [])];
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <h3 className="font-display text-lg font-bold">Pagar com PayPal</h3>
      <div className={`grid grid-cols-1 gap-2 ${opcoes.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {opcoes.map(([m, v]) => (
          <Form key={m} method="post">
            <input type="hidden" name="intent" value="paypal" />
            <input type="hidden" name="moeda" value={m} />
            <button disabled={ocupado} className={`${BOTAO_SECUNDARIO} min-h-16 w-full flex-col !gap-0`}>
              <span className="font-display text-2xl tabular-nums">{formatarMoeda(v, m)}</span>
              <span className="text-xs text-ink-soft">{CONTA[m]}</span>
            </button>
          </Form>
        ))}
      </div>
    </div>
  );
}

/** Sem PayPal não mostra nada: o meio é o Mercado Pago. */
export function EscolhaMeio({ nome, cfg, valor, onChange }: { nome: string; cfg: ConfigPaypal | null; valor: Meio; onChange: (m: Meio) => void }) {
  if (!cfg) return null;
  const opcoes: [Meio, string, string][] = [
    ["mp", "Pix ou cartão", "Mercado Pago"],
    ["BRL", "PayPal em real", CONTA.BRL],
    ...(cfg.cotacao ? ([["USD", "PayPal em dólar", CONTA.USD]] as [Meio, string, string][]) : []),
  ];
  return (
    <div role="radiogroup" aria-label="Forma de pagamento" className="flex flex-col gap-2">
      <span className={rotulo}>Forma de pagamento</span>
      <div className={`grid grid-cols-1 gap-2 ${opcoes.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {opcoes.map(([m, titulo, dica]) => (
          <Opcao key={m} name={nome} value={m} checked={valor === m} onChange={() => onChange(m)}>
            <span className="text-sm font-semibold">{titulo}</span>
            <span className="text-xs text-ink-soft">{dica}</span>
          </Opcao>
        ))}
      </div>
    </div>
  );
}
