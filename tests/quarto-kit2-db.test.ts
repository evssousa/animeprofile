// Quarto Otaku 2 (docs/plano-quarto-otaku-2.md): o kit novo entra sozinho, item de época só é vendido na época e as roupas se compram provando.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { migrate } from "../db/migrate.mjs";
import { problemaDaRoupa } from "~/lib/mundo/avatar";
import { epocasAbertas, janelaAberta, pascoa } from "~/lib/mundo/epocas";
import { MOVEIS_NOVOS, ROUPAS_NOVAS } from "~/lib/mundo/kit";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
import { foraDoTamanho, lerModelo } from "~/lib/mundo/modelo";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { itensParaUsuario, sincronizarKit } from "~/server/mundo/catalogo.server";
import { comprarMovel, comprarRoupas, moveisDoTrilho, roupasDaLoja, vitrineDaLoja } from "~/server/mundo/loja-quarto.server";

const em = (dia: string) => new Date(`${dia}T15:00:00Z`);

describe("épocas", () => {
  it("Natal e Ano Novo viram o ano; Páscoa e Carnaval seguem o calendário", () => {
    expect(janelaAberta("natal", em("2026-12-25"))).toEqual({ inicio: "2026-12-01", fim: "2027-01-06" });
    expect(janelaAberta("natal", em("2027-01-06"))?.fim).toBe("2027-01-06");
    expect(janelaAberta("natal", em("2027-01-07"))).toBeNull();
    expect(epocasAbertas(em("2026-12-25"))).toEqual(["natal", "ano-novo"]);
    expect(pascoa(2027)).toBe("2027-03-28");
    expect(janelaAberta("carnaval", em("2027-02-09"))).not.toBeNull();
    expect(janelaAberta("junina", em("2027-06-24"))).not.toBeNull();
    expect(epocasAbertas(em("2027-08-10"))).toEqual([]);
  });
});

describe("kit novo", () => {
  it("todo item é válido, cabe no tamanho e tem miniatura; nenhum repete endereço", () => {
    const antigos = new Set([...KIT_MOVEIS, ...KIT_VESTIVEIS].map((k) => k.slug));
    const vistos = new Set<string>();
    for (const k of [...MOVEIS_NOVOS, ...ROUPAS_NOVAS]) {
      expect(antigos.has(k.slug) || vistos.has(k.slug), k.slug).toBe(false);
      vistos.add(k.slug);
      const m = lerModelo(k.model);
      expect(m.ok, k.slug).toBe(true);
      expect(existsSync(`public/mundo/itens/${k.slug}.webp`), `falta a miniatura de ${k.slug}: node scripts/quarto/fotos.mjs --so=${k.slug}`).toBe(true);
      if ("placement" in k) expect(foraDoTamanho(k.model, { w: k.w, d: k.d, h: k.h, placement: k.placement }), k.slug).toBeNull();
      else expect(problemaDaRoupa(k.model), k.slug).toBeNull();
      expect(k.starter ? k.price === 0 : k.price > 0, k.slug).toBe(true);
    }
  });
});

describe("com banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const eu = randomUUID();
  const idDe = async (slug: string) => Number((await query<{ id: number }>("SELECT id FROM world_items WHERE slug = ?", [slug]))[0].id);
  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    setPool(createPool({ ...config, connectionLimit: 4 }));
    clearCache();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'k@example.com', 'ativo', 'novo')", [eu]);
    await exec("INSERT INTO wallets (user_id, ap_coins) VALUES (?, 2000)", [eu]);
  }, 120_000);
  afterAll(async () => {
    vi.useRealTimers();
    setPool(undefined);
    await server?.stop();
  });

  it("entra uma vez só, com miniatura, cor livre e os cabelos de graça", async () => {
    expect(await sincronizarKit()).toBe(MOVEIS_NOVOS.length + ROUPAS_NOVAS.length);
    expect(await sincronizarKit()).toBe(0);
    const [a] = await query<{ thumb_url: string; season: string; free_colors: number; status: string }>("SELECT thumb_url, season, free_colors, status FROM world_items WHERE slug = 'arvore-natal'");
    expect(a).toMatchObject({ thumb_url: "/mundo/itens/arvore-natal.webp", season: "natal", free_colors: 1, status: "active" });
    expect((await itensParaUsuario("vestivel", eu)).every((i) => i.slot === "cabelo" && i.qtd === null)).toBe(true);
  });

  it("de época só vende na época", async () => {
    const arvore = await idDe("arvore-natal");
    vi.useFakeTimers({ now: em("2026-12-25"), toFake: ["Date"] });
    const natal = await vitrineDaLoja();
    expect(natal[0].epoca).toMatchObject({ ate: expect.stringMatching(/^até /) });
    expect(natal.some((m) => m.id === arvore)).toBe(true);
    expect((await moveisDoTrilho()).filter((m) => m.aviso?.startsWith("até")).length).toBe(4);
    expect(await comprarMovel(eu, arvore, "pedido-natal-1", 450)).toMatchObject({ ok: true, saldo: 1550 });
    vi.setSystemTime(em("2027-08-10"));
    expect((await vitrineDaLoja()).some((m) => m.epoca)).toBe(false);
    expect(await comprarMovel(eu, arvore, "pedido-agosto-1", 450)).toMatchObject({ ok: false, msg: expect.stringContaining("Natal") });
    expect((await itensParaUsuario("movel", eu)).map((i) => i.id)).toContain(arvore); // quem comprou continua com ele
    vi.useRealTimers();
  });

  it("compra as peças que está provando, sem cobrar de novo", async () => {
    const [a, b] = [await idDe("coroa"), await idDe("bone")];
    const loja = await roupasDaLoja();
    const [pa, pb] = [a, b].map((id) => loja.find((r) => r.id === id)!.preco);
    expect(await comprarRoupas(eu, [a, b], "pedido-roupa-1", pa + pb + 1)).toMatchObject({ ok: false, msg: expect.stringContaining("mudou") });
    expect(await comprarRoupas(eu, [a], "pedido-roupa-2", pa)).toMatchObject({ ok: true, comprados: [a], saldo: 1550 - pa });
    expect(await comprarRoupas(eu, [a], "pedido-roupa-2", pa)).toMatchObject({ ok: true, saldo: 1550 - pa }); // repetir o pedido não cobra
    expect(await comprarRoupas(eu, [a, b], "pedido-roupa-3", pb)).toMatchObject({ ok: true, comprados: [b], saldo: 1550 - pa - pb });
    expect(await comprarRoupas(eu, [await idDe("cabelo-moicano")], "pedido-roupa-4", 0)).toMatchObject({ ok: false });
    const movel = await idDe("arvore-natal");
    expect(await comprarRoupas(eu, [movel], "pedido-roupa-5", 450)).toMatchObject({ ok: false });
  });
});
