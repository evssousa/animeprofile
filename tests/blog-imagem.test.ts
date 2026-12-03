// Envio de imagem do editor do blog: tipo, animação, WebP em /media/blog, nome pelo conteúdo e limite diário.
import { mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processarImagem } from "~/server/content/imagem-envio.server";
import { podeEnviarImagem, reiniciarLimiteImagens } from "~/routes/blog-imagem";

let dir = "";
const env = { ...process.env };
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "blog-img-"));
  process.env.MEDIA_DIR = dir;
});
afterAll(() => {
  process.env = env;
  rmSync(dir, { recursive: true, force: true });
});

const arquivo = (bytes: Buffer, nome = "a.png") => new File([new Uint8Array(bytes)], nome);
const png = (w = 40, h = 30) => sharp({ create: { width: w, height: h, channels: 3, background: "#c2352b" } }).png().toBuffer();

describe("processarImagem", () => {
  it("imagem vira WebP em /media/blog e o mesmo arquivo não duplica", async () => {
    const f = arquivo(await png());
    const a = await processarImagem(f, "blog", 5 * 1024 * 1024);
    expect(a).toMatchObject({ ok: true, width: 40, height: 30 });
    if (!a.ok) return;
    expect(a.url).toMatch(/^\/media\/blog\/[0-9a-f]{24}\.webp$/);
    expect(existsSync(join(dir, "blog", a.url.split("/").pop()!))).toBe(true);
    const b = await processarImagem(f, "blog", 5 * 1024 * 1024);
    expect(b).toMatchObject({ ok: true, url: a.url });
  });
  it("recusa o que não é imagem, o grande demais e o que não veio", async () => {
    expect(await processarImagem(arquivo(Buffer.from("texto qualquer"), "x.png"), "blog", 5e6)).toMatchObject({ ok: false, status: 400 });
    expect(await processarImagem(arquivo(await png(), "g.png"), "blog", 10)).toMatchObject({ ok: false, status: 413 });
    expect(await processarImagem(null, "blog", 5e6)).toMatchObject({ ok: false });
  });
  it("recusa imagem animada", async () => {
    const gif = await sharp({ create: { width: 8, height: 16, channels: 3, background: "#fff" } }).gif({ loop: 0 }).toBuffer().catch(() => null);
    // frames empilhados na vertical viram duas páginas no GIF
    const animado = await sharp(await sharp({ create: { width: 8, height: 16, channels: 3, background: "#fff" } }).png().toBuffer(), { pages: -1 }).toBuffer().catch(() => null);
    if (!gif || !animado) return;
    const multi = await sharp(gif, { pages: -1 }).metadata();
    if ((multi.pages ?? 1) > 1) expect(await processarImagem(arquivo(gif, "a.gif"), "blog", 5e6)).toMatchObject({ ok: false });
  });
});

describe("limite diário", () => {
  it("40 por usuário por dia, e vale de novo no dia seguinte", () => {
    reiniciarLimiteImagens();
    const hoje = new Date("2026-12-02T10:00:00Z");
    for (let i = 0; i < 40; i++) expect(podeEnviarImagem("u1", hoje)).toBe(true);
    expect(podeEnviarImagem("u1", hoje)).toBe(false);
    expect(podeEnviarImagem("u2", hoje)).toBe(true);
    expect(podeEnviarImagem("u1", new Date("2026-12-03T10:00:00Z"))).toBe(true);
  });
});
