// Cartão internacional (Stripe) na página do pedido: o botão da cobrança da matéria e a escolha do meio na prorrogação e nos destaques.
import { Form, useNavigation } from "react-router";
import { BOTAO_SECUNDARIO } from "~/components/base";
import { REDE } from "~/patrocinado/config";
import { Opcao, rotulo } from "./form-ui";

/** Como a pessoa paga prorrogação e destaques. */
export type Meio = "mp" | "stripe";

const EXPLICA = "Para cartão emitido fora do Brasil. Na página de pagamento, o valor aparece na moeda do seu país ou em real.";

export function BotaoStripe() {
  const ocupado = useNavigation().state !== "idle";
  return (
    <Form method="post" className="flex flex-col gap-2 border-t border-line pt-4">
      <input type="hidden" name="intent" value="stripe" />
      <button disabled={ocupado} className={`${BOTAO_SECUNDARIO} min-h-14 w-full flex-col !gap-0`}>
        <span>Pagar com cartão internacional</span>
        <span lang="en" className="text-xs font-normal text-ink-soft">
          Pay with an international card
        </span>
      </button>
      <p className="text-sm text-ink-soft">{EXPLICA} Pagamento seguro pela Stripe. Na fatura, aparece como {REDE}.</p>
    </Form>
  );
}

/** Sem a Stripe não mostra nada: o meio é o Mercado Pago. */
export function EscolhaMeio({ nome, stripe, valor, onChange }: { nome: string; stripe: boolean; valor: Meio; onChange: (m: Meio) => void }) {
  if (!stripe) return null;
  const opcoes: [Meio, string, string][] = [
    ["mp", "Pix ou cartão", "Mercado Pago"],
    ["stripe", "Cartão internacional", "International card, Stripe"],
  ];
  return (
    <div role="radiogroup" aria-label="Forma de pagamento" className="flex flex-col gap-2">
      <span className={rotulo}>Forma de pagamento</span>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {opcoes.map(([m, titulo, dica]) => (
          <Opcao key={m} name={nome} value={m} checked={valor === m} onChange={() => onChange(m)}>
            <span className="text-sm font-semibold">{titulo}</span>
            <span className="text-xs text-ink-soft">{dica}</span>
          </Opcao>
        ))}
      </div>
      {valor === "stripe" && <p className="text-xs text-ink-soft">{EXPLICA}</p>}
    </div>
  );
}
