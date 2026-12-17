// Link curto dos grupos de WhatsApp do site antigo (/w/:code): código de uma página ou os 8 primeiros caracteres do id da matéria.
import { redirect } from "react-router";
import type { Route } from "./+types/w";
import { hasDatabase, query } from "~/server/db.server";

const PAGINAS: Record<string, string> = { cal: "/animes/calendario", checkin: "/check-in", missoes: "/missoes", fig: "/figurinhas", rank: "/", battle: "/", com: "/" };
const UTM = "utm_source=whatsapp&utm_medium=grupo&utm_campaign=link-curto";

export async function loader({ params }: Route.LoaderArgs) {
  const code = (params.code ?? "").toLowerCase();
  let destino = Object.hasOwn(PAGINAS, code) ? PAGINAS[code] : null;
  if (!destino && /^[0-9a-f]{8}$/.test(code) && hasDatabase()) {
    const [p] = await query<{ post_type: string; slug: string }>("SELECT post_type, slug FROM posts WHERE id LIKE ? AND status = 'published' LIMIT 1", [`${code}%`]);
    if (p) destino = `/${p.post_type === "news" ? "noticias" : "artigos"}/${p.slug}`;
  }
  return redirect(destino ? `${destino}?${UTM}` : "/", { status: 302, headers: { "Cache-Control": "public, max-age=300" } });
}
