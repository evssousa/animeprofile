// Cartão "Mundo otaku" da ficha do usuário no painel: retrato, quarto e avatar (com a prévia "ver como"), inventário (tirar
// 1) e "dar item". docs/plano-quarto-otaku.md, entrega 5, "Cartão Mundo otaku".
import { useFetcher } from "react-router";
import { Gift, Home, Minus, Shirt, Sofa, UserRound } from "lucide-react";
import { Aviso, Botao, Cartao, Selo } from "~/components/admin/ui";
import { CEU } from "~/components/mundo/Palco";

type Inv = { id: number; name: string; kind: "movel" | "vestivel"; thumbUrl: string | null; qty: number; source: string };
export type DadosCartaoMundo = {
  quarto: { w: number; d: number; pecas: number; updatedAt: string } | null;
  boneco: { faceUrl: string | null; updatedAt: string } | null;
  inventario: Inv[];
  kit: { moveis: number; roupas: number };
};
type Resp = { ok: boolean; msg: string };

const ORIGEM: Record<string, { rotulo: string; tom: "neutro" | "info" | "ok" | "aviso" }> = {
  painel: { rotulo: "Painel", tom: "neutro" },
  loja: { rotulo: "Loja", tom: "info" },
  evento: { rotulo: "Evento", tom: "ok" },
  compensacao: { rotulo: "Compensação", tom: "aviso" },
};

const dia = (s: string) => {
  const t = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) || s.includes("GMT") ? s : `${s.replace(" ", "T")}Z`);
  return Number.isNaN(t.getTime()) ? "" : t.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
};

export function CartaoMundo({ userId, nome, m, paraDar }: { userId: string; nome: string; m: DadosCartaoMundo; paraDar: { id: number; name: string; kind: "movel" | "vestivel" }[] }) {
  const dar = useFetcher<Resp>();
  const tirar = useFetcher<Resp>();
  const primeiro = nome.split(/\s+/)[0] || nome;
  const base = `/admin/users/${userId}`;
  const resp = dar.data ?? tirar.data;
  return (
    <Cartao titulo="Mundo otaku" icone={Sofa}>
      <div className="flex items-center gap-3">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full" style={{ background: CEU }}>
          {m.boneco?.faceUrl ? <img src={m.boneco.faceUrl} alt="Retrato do boneco" className="size-full object-cover" /> : <UserRound className="size-7 text-white" aria-hidden />}
        </span>
        <dl className="min-w-0 flex-1 text-[0.85rem]">
          <div className="flex gap-2">
            <dt className="text-ink-soft">Quarto</dt>
            <dd>{m.quarto ? `${m.quarto.w} × ${m.quarto.d} · ${m.quarto.pecas} ${m.quarto.pecas === 1 ? "peça" : "peças"} · salvo em ${dia(m.quarto.updatedAt)}` : "Ainda não criado"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-soft">Avatar</dt>
            <dd>{m.boneco ? `salvo em ${dia(m.boneco.updatedAt)}` : "visual padrão"}</dd>
          </div>
        </dl>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao icone={Home} href={`${base}/quarto`}>Ver quarto como {primeiro}</Botao>
        <Botao icone={Shirt} href={`${base}/avatar`}>Ver avatar como {primeiro}</Botao>
      </div>

      <p className="mt-4 text-[0.7rem] font-bold tracking-[0.08em] text-ink-soft uppercase">Inventário</p>
      <p className="text-[0.8rem] text-ink-soft">Kit inicial: {m.kit.moveis} móveis e {m.kit.roupas} roupas, sempre disponíveis.</p>
      {m.inventario.length ? (
        <ul className="mt-1 divide-y divide-line">
          {m.inventario.map((i) => (
            <li key={i.id} className="flex items-center gap-2 py-1.5">
              <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-sunken">{i.thumbUrl && <img src={i.thumbUrl} alt="" className="size-full object-contain" />}</span>
              <span className="min-w-0 flex-1 text-[0.85rem] [overflow-wrap:anywhere]">{i.name}</span>
              <span className="text-[0.85rem] tabular-nums">× {i.qty}</span>
              <Selo tom={ORIGEM[i.source]?.tom ?? "neutro"}>{ORIGEM[i.source]?.rotulo ?? i.source}</Selo>
              <Botao icone={Minus} className="!h-8" ocupado={tirar.state !== "idle" && tirar.formData?.get("item") === String(i.id)} onClick={() => tirar.submit({ intent: "tirar-item", item: String(i.id) }, { method: "post" })}>
                Tirar 1
              </Botao>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[0.85rem] text-ink-soft">Nenhum item além do kit inicial.</p>
      )}

      <dar.Form method="post" className="mt-3 flex flex-wrap gap-2">
        <input type="hidden" name="intent" value="dar-item" />
        <select name="item" required aria-label="Item para dar" className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-[0.85rem]">
          <option value="">Escolha um item…</option>
          <optgroup label="Móveis">{paraDar.filter((i) => i.kind === "movel").map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
          <optgroup label="Roupas">{paraDar.filter((i) => i.kind === "vestivel").map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
        </select>
        <input type="number" name="qtd" min={1} max={20} defaultValue={1} aria-label="Quantidade" className="h-9 w-20 rounded-lg border border-line bg-surface px-2 text-[0.85rem]" />
        <Botao variante="primario" icone={Gift} type="submit" ocupado={dar.state !== "idle"}>Dar</Botao>
      </dar.Form>
      {resp && <div className="mt-2"><Aviso tom={resp.ok ? "ok" : "erro"}>{resp.msg}</Aviso></div>}
      <p className="mt-2 text-[0.75rem] text-ink-soft">Tirar do inventário não tira do quarto: o item fica até a pessoa guardá-lo.</p>
    </Cartao>
  );
}
