import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { corteDe, emPixels, lerCorte, MEIO, prender, PROPORCAO, textoDoCorte } from "~/lib/encaixe";

vi.mock("~/server/db.server", async (original) => ({ ...(await original<object>()), exec: vi.fn(async () => ({ affected: 1, insertId: 0 })), query: vi.fn(async () => []) }));
const { salvarFoto } = await import("~/server/perfil/perfil.server");

describe("encaixe da foto e da capa", () => {
  it("sem zoom mostra o máximo da imagem, no meio, e nunca sai da borda", () => {
    expect(corteDe(MEIO, 2, 1)).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
    expect(corteDe(MEIO, 1, 2)).toEqual({ x: 0, y: 0.25, w: 1, h: 0.5 });
    const c = corteDe({ zoom: 2, cx: 9, cy: -9 }, 2, 1);
    expect(c).toEqual({ x: 0.75, y: 0, w: 0.25, h: 0.5 });
    expect(prender({ zoom: 99, cx: 0, cy: 1 }, 1, 1)).toEqual({ zoom: 4, cx: 0.125, cy: 0.875 });
    // O pedaço da capa tem sempre a proporção da moldura.
    for (const forma of [0.5, 1, 4]) {
      const k = corteDe({ zoom: 1.7, cx: 0.3, cy: 0.8 }, forma, PROPORCAO.capa);
      expect((k.w * forma) / k.h).toBeCloseTo(PROPORCAO.capa);
    }
  });

  it("recusa corte inválido vindo do navegador", () => {
    expect(lerCorte(textoDoCorte({ x: 0.1, y: 0.2, w: 0.5, h: 0.5 }))).toEqual({ x: 0.1, y: 0.2, w: 0.5, h: 0.5 });
    for (const b of [null, "", "1,2,3", "0,0,0,1", "-0.1,0,1,1", "0.6,0,0.5,1", "a,b,c,d", "0,0,,1", "0,0,Infinity,1"]) expect(lerCorte(b)).toBeNull();
    expect(emPixels({ x: 0.999, y: 0, w: 0.001, h: 1 }, 10, 10)).toEqual({ left: 9, top: 0, width: 1, height: 10 });
  });

  describe("no servidor", () => {
    let pasta: string;
    const antes = process.env.MEDIA_DIR;
    beforeAll(() => void (process.env.MEDIA_DIR = pasta = mkdtempSync(join(tmpdir(), "encaixe-"))));
    afterAll(() => {
      if (antes === undefined) delete process.env.MEDIA_DIR;
      else process.env.MEDIA_DIR = antes;
      rmSync(pasta, { recursive: true, force: true });
    });
    // Metade esquerda vermelha, metade direita azul.
    const meio = async (orientacao?: number) => {
      const azul = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#0000ff" } }).png().toBuffer();
      const img = sharp({ create: { width: 400, height: 200, channels: 3, background: "#ff0000" } }).composite([{ input: azul, left: 200, top: 0 }]);
      const b = await (orientacao ? img.withMetadata({ orientation: orientacao }) : img).jpeg({ quality: 95 }).toBuffer();
      return new File([new Uint8Array(b)], "x.jpg", { type: "image/jpeg" });
    };
    const cor = async (url: string | null) => {
      const arq = join(pasta, url!.replace(/^\/media\//, ""));
      const { data, info } = await sharp(readFileSync(arq)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const i = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels;
      return { cor: data[i]! > data[i + 2]! ? "vermelho" : "azul", tamanho: [info.width, info.height] };
    };
    const salvar = async (f: File, tipo: "avatar" | "capa", c: Parameters<typeof salvarFoto>[3]) => {
      const r = await salvarFoto("00000000-0000-0000-0000-000000000001", tipo, f, c);
      if (!r.ok) throw new Error(r.erro);
      return r.url;
    };
    it("recorta o pedaço escolhido, e outro pedaço da mesma imagem ganha outro endereço", async () => {
      const f = await meio();
      const esq = await salvar(f, "avatar", { x: 0, y: 0, w: 0.5, h: 1 });
      const dir = await salvar(f, "avatar", { x: 0.5, y: 0, w: 0.5, h: 1 });
      expect(esq).not.toBe(dir);
      expect(await cor(esq)).toEqual({ cor: "vermelho", tamanho: [512, 512] });
      expect(await cor(dir)).toEqual({ cor: "azul", tamanho: [512, 512] });
      expect((await cor(await salvar(f, "capa", { x: 0.5, y: 0.2, w: 0.5, h: 0.3 }))).tamanho).toEqual([200, 60]);
    });
    it("foto de celular deitada: o corte vale para ela já em pé", async () => {
      // Orientação 6: em pé, a metade esquerda (vermelha) fica em cima.
      const f = await meio(6);
      expect(await cor(await salvar(f, "avatar", { x: 0, y: 0, w: 1, h: 0.5 }))).toEqual({ cor: "vermelho", tamanho: [512, 512] });
      expect((await cor(await salvar(f, "avatar", { x: 0, y: 0.5, w: 1, h: 0.5 }))).cor).toBe("azul");
    });
  });
});
