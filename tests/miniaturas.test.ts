// Versões menores das capas (miniaturas.mjs + `mini()`): o endereço montado na página é o que o servidor entende, o arquivo é criado
// uma vez, e nada fora do permitido sai (pasta privada, largura inventada, caminho com "..").
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mini } from "../app/lib/images";
import { lerEndereco, miniaturas } from "../miniaturas.mjs";

let raiz: string, srv: Server, base: string;

beforeAll(async () => {
  raiz = await mkdtemp(join(tmpdir(), "mini-"));
  await mkdir(join(raiz, "robo"));
  await mkdir(join(raiz, "_pedidos"));
  const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#a33" } }).png().toBuffer();
  await writeFile(join(raiz, "robo/capa grande.png"), png);
  await writeFile(join(raiz, "_pedidos/segredo.png"), png);
  await writeFile(join(raiz, "robo/ruim.png"), "não é imagem");
  const app = express();
  app.use("/media/_mini", miniaturas(raiz));
  srv = app.listen(0);
  await new Promise((ok) => srv.once("listening", ok));
  base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise((ok) => srv.close(ok));
  await rm(raiz, { recursive: true, force: true });
});
const pede = (u: string) => fetch(base + u, { redirect: "manual" });

describe("miniaturas", () => {
  it("cria a versão menor, guarda e deixa em cache", async () => {
    const url = mini("/media/robo/capa%20grande.png", 960);
    const rs = await Promise.all([pede(url), pede(url), pede(url)]);
    for (const r of rs) {
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toBe("image/webp");
      expect(r.headers.get("cache-control")).toContain("immutable");
      expect((await sharp(Buffer.from(await r.arrayBuffer())).metadata()).width).toBe(960);
    }
    expect((await readFile(join(raiz, "_mini/960/robo/capa grande.png.webp"))).length).toBeGreaterThan(0);
  });

  it("imagem que não abre leva ao original", async () => {
    const r = await pede(mini("/media/robo/ruim.png", 320));
    expect([r.status, r.headers.get("location"), r.headers.get("cache-control")]).toEqual([302, "/media/robo/ruim.png", "no-store"]);
  });

  it("recusa o que não é permitido", async () => {
    for (const u of ["/960/_pedidos/segredo.png.webp", "/961/robo/capa%20grande.png.webp", "/960/robo/..%2F_pedidos/segredo.png.webp", "/960/nao-existe.png.webp", "/960/%5Fpedidos/segredo.png.webp"])
      expect((await pede("/media/_mini" + u)).status, u).toBe(404);
    expect(lerEndereco("/320/..%5C..%5Cx.png.webp")).toBeNull();
    expect(lerEndereco("/320/%E0%A4%A.png.webp")).toBeNull();
  });

  it("só troca o endereço das imagens nossas", () => {
    expect(mini("/media/robo/a.webp", 640)).toBe("/media/_mini/640/robo/a.webp.webp");
    for (const u of ["https://s4.anilist.co/x.jpg", "/media/social/a.gif", "/og.png", "/media/_mini/640/robo/a.webp.webp"]) expect(mini(u, 640)).toBe(u);
  });
});
