// Estúdio de fotos do kit (só no computador): fotografa cada item no palco do site e manda para o roteiro gravar.
import { createRoot } from "react-dom/client";
import Fotografo3D, { type ItemParaFoto } from "../../../app/components/mundo/3d/Fotografo3D";
import { moveis, roupas } from "../itens";
const q = new URLSearchParams(location.search);
const so = q.get("so")?.split(",").filter(Boolean);
const todos = [...moveis.map((m) => ({ slug: m.slug, modelo: m.model, parede: m.placement === "parede", slot: null as string | null })), ...roupas.map((r) => ({ slug: r.slug, modelo: r.model, parede: false, slot: (r as { slot?: string }).slot ?? null }))].filter((i) => !so || so.some((s) => i.slug.startsWith(s)));
const [parte, partes] = [Number(q.get("parte") ?? 0), Number(q.get("partes") ?? 1)];
const meus = todos.filter((_, i) => i % partes === parte);
const itens: ItemParaFoto[] = meus.map((i, id) => ({ id: id + 1, modelo: i.modelo, parede: i.parede, slot: i.slot }));
createRoot(document.getElementById("r")!).render(
  <Fotografo3D itens={itens} onFoto={async (id, png) => { await fetch(`/gravar/${meus[id - 1].slug}`, { method: "POST", body: await (await fetch(png)).blob() }); }} onFim={() => { document.title = "FIM"; }} />,
);
