// Estilos do quarto (docs/plano-quarto-otaku-2.md): pisos, papéis, clima, tamanho e conjuntos, com preço, época e posse.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { CONJUNTOS, contaDoConjunto } from "~/lib/mundo/conjuntos";
import { CLIMAS, codigosUsados, LADO, PAPEIS, PISOS, pintarEstilo, produtoEstilo, type EstiloDoQuarto } from "~/lib/mundo/estilos";
import { MOVEIS_NOVOS } from "~/lib/mundo/kit";
import { ESTILO_PADRAO, estiloSchema, MAX_PECAS } from "~/lib/mundo/lugar";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { sincronizarKit } from "~/server/mundo/catalogo.server";
import { comprarConjunto, comprarEstilo, estilosDoUsuario, lojaDeEstilos } from "~/server/mundo/estilos.server";
import { criarQuartoDoUsuario, obterQuartoDoUsuario, salvarQuartoDoUsuario } from "~/server/mundo/usuario.server";

const em = (dia: string) => new Date(`${dia}T15:00:00Z`);
const TODOS: EstiloDoQuarto[] = [...PISOS, ...PAPEIS, ...CLIMAS];

describe("catálogo de estilos", () => {
  it("todo desenho pinta os 400 pixels com cor válida e nenhum código repete", () => {
    for (const e of TODOS) {
      const cores: string[] = [];
      pintarEstilo({ set fillStyle(c: string) { cores.push(c); }, fillRect() {} } as unknown as CanvasRenderingContext2D, e, "#efe6d6");
      expect(cores.length).toBe(LADO * LADO);
      expect(cores.every((c) => /^#[0-9a-f]{6}$/i.test(c)), e.nome).toBe(true);
    }
    for (const l of [PISOS, PAPEIS, CLIMAS]) expect(new Set(l.map((e) => e.id)).size).toBe(l.length);
  });
  it("o quarto antigo continua válido e sem nada a pagar", () => {
    expect(estiloSchema.parse(ESTILO_PADRAO)).toEqual(ESTILO_PADRAO);
    for (const lado of [8, 10, 12]) expect(codigosUsados(ESTILO_PADRAO, lado)).toEqual([]);
    expect(codigosUsados({ piso: "tatami", papel: "liso", clima: "neve" }, 14)).toEqual(["piso:tatami", "clima:neve", "tamanho:14"]);
    expect(produtoEstilo("piso:nada")).toBeNull();
    expect(produtoEstilo("tamanho:99")).toBeNull();
  });
  it("todo conjunto usa móveis do kit, da mesma época, e sai mais barato", () => {
    const kit = new Map(MOVEIS_NOVOS.map((m) => [m.slug, m]));
    for (const c of CONJUNTOS) {
      for (const s of c.itens) expect(kit.get(s)?.season ?? undefined, `${c.id}: ${s}`).toBe(kit.get(s) ? (kit.get(s)!.season ? c.epoca : undefined) : "falta no kit");
      for (const k of [`piso:${c.piso}`, `papel:${c.papel}`]) expect([undefined, c.epoca], `${c.id}: ${k}`).toContain(produtoEstilo(k)!.epoca);
      const conta = contaDoConjunto(c, (s) => kit.get(s)!.price, () => false);
      expect(conta.total).toBeLessThan(conta.cheio * 0.77);
    }
  });
});

describe("com banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const eu = randomUUID(), rica = randomUUID();
  const saldo = async (id: string) => Number((await query<{ ap_coins: number }>("SELECT ap_coins FROM wallets WHERE user_id = ?", [id]))[0].ap_coins);
  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    setPool(createPool({ ...config, connectionLimit: 4 }));
    clearCache();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'e1@example.com', 'ativo', 'novo'), (?, 'e2@example.com', 'ativo', 'novo')", [eu, rica]);
    await exec("INSERT INTO wallets (user_id, ap_coins) VALUES (?, 1100), (?, 5000)", [eu, rica]);
    await sincronizarKit();
    await criarQuartoDoUsuario(eu, null);
  }, 120_000);
  afterAll(async () => {
    vi.useRealTimers();
    setPool(undefined);
    await server?.stop();
  });

  it("só salva piso e tamanho que comprou", async () => {
    const q = (await obterQuartoDoUsuario(eu))!;
    const lay = { w: 14, d: 14, estilo: { ...ESTILO_PADRAO, piso: "tatami" }, pecas: [] };
    expect(await salvarQuartoDoUsuario(eu, lay, q.version)).toMatchObject({ ok: false, erro: expect.stringContaining("Tatame") });
    expect(await comprarEstilo(eu, "piso:tatami", "pedido-e1", 1)).toMatchObject({ ok: false, msg: expect.stringContaining("mudou") });
    expect(await comprarEstilo(eu, "piso:tatami", "pedido-e2", 200)).toMatchObject({ ok: true, saldo: 900 });
    expect(await comprarEstilo(eu, "piso:tatami", "pedido-e3", 200)).toMatchObject({ ok: true, saldo: 900 }); // já é dela: não cobra
    expect(await salvarQuartoDoUsuario(eu, lay, q.version)).toMatchObject({ ok: false, erro: expect.stringContaining("Quarto enorme") });
    expect(await comprarEstilo(eu, "tamanho:14", "pedido-e4", 800)).toMatchObject({ ok: true, saldo: 100 });
    expect(await salvarQuartoDoUsuario(eu, lay, q.version)).toMatchObject({ ok: true });
    expect((await obterQuartoDoUsuario(eu))).toMatchObject({ w: 14, estilo: { piso: "tatami" } });
    expect(await comprarEstilo(eu, "clima:neve", "pedido-e5", 380)).toMatchObject({ ok: false, msg: expect.stringContaining("Faltam") });
    expect(await estilosDoUsuario(eu)).toHaveLength(2);
  });

  it("o que já está salvo continua valendo mesmo sem a compra", async () => {
    await exec("DELETE FROM world_unlocks WHERE user_id = ?", [eu]);
    const q = (await obterQuartoDoUsuario(eu))!;
    expect(await salvarQuartoDoUsuario(eu, { w: q.w, d: q.d, estilo: { ...q.estilo, luz: "noite" }, pecas: [] }, q.version)).toMatchObject({ ok: true });
  });

  it("grava 200 peças de uma vez, na ordem, e recusa mais", async () => {
    const q = (await obterQuartoDoUsuario(eu))!;
    const [t] = await query<{ id: number }>("SELECT id FROM world_items WHERE kind = 'movel' AND slug = 'cacto-florido'");
    await exec("INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, 300, 'painel')", [eu, t.id]);
    const pecas = Array.from({ length: MAX_PECAS + 1 }, (_, i) => ({ item: Number(t.id), surface: "chao", x: i % 14, y: Math.floor(i / 14), rot: 0, variant: 0, ...(i ? {} : { colors: ["#112233"] }) }));
    const lay = (n: number) => ({ w: 14, d: 14, estilo: q.estilo, pecas: pecas.slice(0, n) });
    expect(await salvarQuartoDoUsuario(eu, lay(MAX_PECAS + 1), q.version)).toMatchObject({ ok: false });
    expect(await salvarQuartoDoUsuario(eu, lay(190), q.version)).toMatchObject({ ok: true });
    expect((await obterQuartoDoUsuario(eu))!.pecas).toEqual(pecas.slice(0, 190));
  });

  it("conjunto: cobra só o que falta, com desconto, e o de época fecha com ela", async () => {
    vi.useFakeTimers({ now: em("2026-12-25"), toFake: ["Date"] });
    const loja = await lojaDeEstilos();
    expect(loja.conjuntos.slice(0, 2).map((c) => c.id)).toEqual(["natal-em-casa", "virada"]);
    expect(loja.epocas.natal).toBe("até 06/01");
    const c = loja.conjuntos.find((x) => x.id === "natal-em-casa")!;
    await comprarEstilo(rica, "piso:neve", "pedido-c0", 280);
    const conta = contaDoConjunto({ ...c, itens: c.itens.map((i) => i.slug) }, (s) => c.itens.find((i) => i.slug === s)!.preco, (k) => k === "piso:neve");
    expect(await comprarConjunto(rica, c.id, "pedido-c1", conta.total + 10)).toMatchObject({ ok: false });
    const antes = await saldo(rica);
    const r = await comprarConjunto(rica, c.id, "pedido-c1", conta.total);
    expect(r).toMatchObject({ ok: true, saldo: antes - conta.total, estilos: ["piso:neve", "papel:natalino"] });
    expect(r.ok && Object.keys(r.qtds!)).toHaveLength(c.itens.length);
    expect(await comprarConjunto(rica, c.id, "pedido-c2", 0)).toMatchObject({ ok: true, saldo: antes - conta.total });
    vi.setSystemTime(em("2027-08-10"));
    expect((await lojaDeEstilos()).conjuntos.some((x) => x.ate)).toBe(false);
    expect(await comprarConjunto(rica, "virada", "pedido-c3", 100)).toMatchObject({ ok: false, msg: expect.stringContaining("Ano Novo") });
    expect(await comprarEstilo(rica, "papel:fogos", "pedido-c4", 280)).toMatchObject({ ok: false, msg: expect.stringContaining("Ano Novo") });
    vi.useRealTimers();
  });
});
