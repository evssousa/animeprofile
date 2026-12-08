// Quais recursos de personalização quem pede enxerga: Loja aberta E o sistema `p-<recurso>` aberto para essa pessoa.
// Lê os interruptores uma vez (cache de 30 s) e a sessão do admin só quando algum deles está "só para mim"; a página pública
// continua sem ler sessão de usuário.
import { RECURSOS, sistemaDoRecurso, type Recurso } from "~/lib/loja/recursos";
import { isAdmin, temCookieAdmin } from "../admin/auth.server";
import { lerSistemas } from "../sistemas/sistemas.server";

/** Não lança. Loja fechada para quem pede → conjunto vazio. */
export async function recursosAbertos(request: Request): Promise<Set<Recurso>> {
  try {
    const e = await lerSistemas();
    const precisaAdmin = e.loja.admin && !e.loja.todos ? true : RECURSOS.some((r) => e[sistemaDoRecurso(r)].admin && !e[sistemaDoRecurso(r)].todos);
    const admin = precisaAdmin && temCookieAdmin(request) && (await isAdmin(request));
    const aberto = (id: "loja" | ReturnType<typeof sistemaDoRecurso>) => e[id].todos || (admin && e[id].admin);
    if (!aberto("loja")) return new Set();
    return new Set(RECURSOS.filter((r) => aberto(sistemaDoRecurso(r))));
  } catch {
    return new Set();
  }
}
