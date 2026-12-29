// Cartão internacional (Stripe) na página do pedido: o botão da cobrança da matéria e a escolha do meio na prorrogação e nos destaques.
import { useState } from "react";
import { Form, useNavigation } from "react-router";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO } from "~/components/base";
import { REDE } from "~/patrocinado/config";
import type { Meio, Meios } from "~/patrocinado/meios";
import { Opcao, rotulo } from "./form-ui";

const EXPLICA = "Para cartão emitido fora do Brasil. Na página de pagamento, o valor aparece na moeda do seu país ou em real.";
const EXPLICA_UNICO = "Cartão do Brasil ou de fora. Quem está em outro país pode pagar na própria moeda.";

/** Meio escolhido na prorrogação e nos destaques; se ele foi desligado, vale o que sobrou. */
export function useMeio(meios: Meios): [Meio, (m: Meio) => void] {
  const [escolha, setEscolha] = useState<Meio>("mp");
  return [meios[escolha] ? escolha : meios.mp || !meios.stripe ? "mp" : "stripe", setEscolha];
}

/** `unico`: o Mercado Pago está desligado, então este é o botão principal e serve também para cartão do Brasil. */
export function BotaoStripe({ unico }: { unico: boolean }) {
  const ocupado = useNavigation().state !== "idle";
  return (
    <Form method="post" className={`flex flex-col gap-2 ${unico ? "" : "border-t border-line pt-4"}`}>
      <input type="hidden" name="intent" value="stripe" />
      <button disabled={ocupado} className={`${unico ? BOTAO_MARCA_QUADRADO : BOTAO_SECUNDARIO} min-h-14 w-full flex-col !gap-0`}>
        <span>{unico ? "Pagar com cartão" : "Pagar com cartão internacional"}</span>
        <span lang="en" className={`text-xs font-normal ${unico ? "" : "text-ink-soft"}`}>
          {unico ? "Pay by card" : "Pay with an international card"}
        </span>
      </button>
      <p className="text-sm text-ink-soft">{unico ? EXPLICA_UNICO : EXPLICA} Pagamento seguro pela Stripe, e o cartão não passa pelo nosso site. Na fatura, aparece como {REDE}.</p>
    </Form>
  );
}

/** Com um meio só não há o que escolher: vai escondido no formulário. */
export function EscolhaMeio({ nome, meios, valor, onChange }: { nome: string; meios: Meios; valor: Meio; onChange: (m: Meio) => void }) {
  if (!meios.mp || !meios.stripe) return <input type="hidden" name={nome} value={valor} />;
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
