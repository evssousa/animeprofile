// Junta um arquivo TypeScript do site num módulo só, para os roteiros daqui usarem (o Node não lê os imports "~/..." nem sem extensão).
import { rolldown } from "rolldown";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const RAIZ = join(import.meta.dirname, "../..");
export async function carregar(entrada) {
  const b = await rolldown({ input: join(RAIZ, entrada), platform: "node", external: [/^zod/], resolve: { alias: { "~": join(RAIZ, "app") } } });
  const file = join(RAIZ, "node_modules/.cache", `quarto-${entrada.replace(/\W+/g, "_")}.mjs`);
  await b.write({ file, format: "esm", codeSplitting: false });
  return import(pathToFileURL(file).href + `?${Date.now()}`);
}
