// DO SITE: o que a agenda do animeprofile chama (app/server/cron/jobs.server.ts).
import { exec, query } from "./db";
import { enfileirar, tick } from "./server/fila.server";

/** Põe na fila as matérias publicadas desde a última passada (robô, painel, autores e agendadas). Cada uma, uma vez só. */
export async function enfileirarNovas(): Promise<number> {
  const novas = await query<{ id: number }>(
    `SELECT p.id FROM social_materias p LEFT JOIN social_vistas v ON v.post_id = p.id
      WHERE v.post_id IS NULL AND p.status = 'published' AND p.sponsor_order_id IS NULL AND p.published_at <= UTC_TIMESTAMP()
      ORDER BY p.published_at DESC LIMIT 20`,
  );
  let n = 0;
  for (const { id } of novas) {
    const r = await exec("INSERT IGNORE INTO social_vistas (post_id) VALUES (?)", [id]);
    if (r.affected && (await enfileirar(id))) n++;
  }
  return n;
}

export async function rodarInstagram() {
  const naFila = await enfileirarNovas();
  const r = await tick();
  return { entraramNaFila: naFila, acao: r.acao };
}

/** Vídeos: a montagem segue em segundo plano (leva minutos); aqui só se escolhe, limpa e dá a partida. */
export async function rodarVideos() {
  const { escolherDoDia, limparArquivos, processarFilaNoServidor } = await import("~/video/fila.server");
  const escolha = await escolherDoDia();
  await limparArquivos();
  void processarFilaNoServidor();
  void (async () => {
    const longo = await import("~/video/longo/fila-longo.server");
    await longo.limparLongos();
    await (await import("~/video/longo/calendario.server")).rodarCalendarioLongo();
    await longo.processarLongos();
  })().catch((e) => console.error(`[longo] ciclo falhou: ${String((e as Error)?.message ?? e).slice(0, 160)}`));
  return { escolha };
}
