// Destaques pagos com banco: só o que está ativo aparece, e nunca o mesmo anúncio duas vezes na home.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { criarPedido, pedidoPorId, salvarEnvio, type Envio } from "~/patrocinado/pedidos.server";
import { marcarPago } from "~/patrocinado/publicar.server";
import { clearCache } from "~/server/cache.server";
import { destaquesPagos } from "~/server/content/destaques-pagos.server";
import { getPost } from "~/server/content/posts.server";
import { createPool, exec, query, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
let media: string;
const mediaAntes = process.env.MEDIA_DIR;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  media = await mkdtemp(join(tmpdir(), "destaques-"));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username, MEDIA_DIR: media });
});

afterAll(async () => {
  setPool(undefined);
  await server?.stop();
  if (mediaAntes === undefined) delete process.env.MEDIA_DIR;
  else process.env.MEDIA_DIR = mediaAntes;
  await rm(media, { recursive: true, force: true });
});

const envio = (arquivo: string): Envio => ({
  advertiser: "Loja Teste",
  contactEmail: "cliente@exemplo.com",
  pacote: "pequena",
  duracao: "6m",
  secao: "noticias",
  publishAt: null,
  titulo: "Loja Teste abre pré-venda de mangá",
  texto: `## Novidade\n\n${"A loja abre a pré-venda de um mangá inédito para colecionadores. ".repeat(20)}`,
  links: [{ url: "https://exemplo.com/pre-venda", label: "pré-venda" }],
  game: null,
  videoUrl: null,
  extras: [],
  imagens: [{ file: arquivo, w: 800, h: 450, credit: "Divulgação" }],
  rightsOk: true,
});

async function publicar(titulo: string) {
  const { id } = await criarPedido({ contactEmail: "cliente@exemplo.com" });
  await mkdir(join(media, "_pedidos", String(id)), { recursive: true });
  await writeFile(join(media, "_pedidos", String(id), "abc123.webp"), await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#c2352b" } }).webp().toBuffer());
  await salvarEnvio((await pedidoPorId(id))!, { ...envio("abc123.webp"), titulo });
  await exec("UPDATE sponsored_orders SET status = 'aguardando_pagamento', price_cents = 1990 WHERE id = ?", [id]);
  await marcarPago((await pedidoPorId(id))!, { id: `ORD${id}` } as never, 1990);
  return { id, postId: (await pedidoPorId(id))!.postId! };
}

const destaque = (orderId: number, kind: string, deHoras: number, ateHoras: number, status = "agendado") =>
  exec(
    "INSERT INTO sponsored_boosts (order_id, kind, opcao, price_cents, starts_at, ends_at, status) VALUES (?, ?, '24h', 0, UTC_TIMESTAMP() + INTERVAL ? HOUR, UTC_TIMESTAMP() + INTERVAL ? HOUR, ?)",
    [orderId, kind, deHoras, ateHoras, status],
  );

const ler = () => {
  clearCache();
  return destaquesPagos();
};

describe("destaques pagos", () => {
  it("mostra só o que está ativo, sem repetir na home, e o botão da matéria", async () => {
    const a = await publicar("Primeiro anunciante de mangá");
    const b = await publicar("Segundo anunciante de anime");
    await destaque(a.id, "home_principal", -1, 24);
    await destaque(a.id, "home_log", -1, 24);
    await destaque(b.id, "home_log", -1, 24);
    await destaque(b.id, "capa_lista", 2, 24); // futuro
    await destaque(a.id, "lateral", -48, -1); // vencido
    await destaque(b.id, "lateral", -1, 24, "cancelado");
    let d = await ler();
    expect(d.principal?.id).toBe(a.postId);
    expect(d.home).toBeNull(); // o 1º da fila do card é o mesmo anúncio do destaque principal
    expect([d.capa, d.laterais.length]).toEqual([null, 0]);

    await exec("DELETE FROM sponsored_boosts WHERE order_id = ? AND kind = 'home_log'", [a.id]);
    d = await ler();
    expect(d.home?.id).toBe(b.postId);

    // Matéria vencida não aparece, mesmo com destaque ativo.
    await exec("UPDATE posts SET sponsored_until = UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE WHERE id = ?", [a.postId]);
    expect((await ler()).principal).toBeNull();

    await exec("UPDATE posts SET sponsor_meta = ? WHERE id = ?", [JSON.stringify({ botao: { url: "https://exemplo.com/loja", label: "Comprar" } }), b.postId]);
    const [{ slug }] = await query<{ slug: string }>("SELECT slug FROM posts WHERE id = ?", [b.postId]);
    expect((await getPost(slug))!.patrocinio).toEqual({ nome: "Loja Teste", botao: { url: "https://exemplo.com/loja", label: "Comprar" } });
  });
});
