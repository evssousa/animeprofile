// Envio de imagem de cosmético: grava os bytes como vieram e recusa o que não serve.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const pasta = vi.hoisted(() => ({ dir: "" }));
vi.mock("../server-paths.mjs", async (original) => ({ ...(await original<object>()), mediaDir: () => pasta.dir }));
const { salvarImagemCosmetico } = await import("~/server/loja/imagem-cosmetico.server");

beforeAll(async () => {
  pasta.dir = await mkdtemp(join(tmpdir(), "cosm-"));
});
afterAll(() => rm(pasta.dir, { recursive: true, force: true }));

const imagem = (largura: number, altura: number, formato: "png" | "jpeg" = "png") =>
  sharp({ create: { width: largura, height: altura, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 0.5 } } })[formato]().toBuffer();
const arquivo = (b: Buffer) => new File([new Uint8Array(b)], "x");

describe("salvarImagemCosmetico", () => {
  it("grava o PNG idêntico e repete o endereço para a mesma imagem", async () => {
    const png = await imagem(300, 300);
    const r = await salvarImagemCosmetico(arquivo(png), "frames");
    if (!r.ok) throw new Error(r.erro);
    expect(r.url).toMatch(/^\/media\/cosmeticos\/frames\/[0-9a-f]{24}\.png$/);
    expect(await readFile(join(pasta.dir, r.url.replace("/media/", "")))).toEqual(png);
    expect(await salvarImagemCosmetico(arquivo(png), "frames")).toEqual(r);
  });

  it("recusa JPG, não quadrada, lado fora da faixa e arquivo grande", async () => {
    for (const b of [await imagem(300, 300, "jpeg"), await imagem(400, 300), await imagem(100, 100), Buffer.alloc(3 * 1024 * 1024)]) {
      expect((await salvarImagemCosmetico(arquivo(b), "frames")).ok).toBe(false);
    }
    expect((await salvarImagemCosmetico(null, "frames")).ok).toBe(false);
  });
});
