// Cartão para compartilhar: o desenho escreve nome, @ e endereço; nome longo é cortado; os 4 modelos e os 2 formatos desenham sem erro.
import { describe, expect, it } from "vitest";
import { FORMATOS, cortar, desenharCartao, paradasDoDegrade, type DadosCartao, type FormatoCartao } from "~/lib/cartao-canvas";
import { MODELOS_CARTAO, type ChaveCartao } from "~/lib/visual-registro";

/** Contexto de mentira: guarda o que foi escrito e mede cada caractere como 10 px. */
function falso() {
  const textos: string[] = [];
  const gradientes: string[][] = [];
  let tamanho = 0;
  const alvo: Record<string, unknown> = {
    measureText: (t: string) => ({ width: t.length * 10 }),
    fillText: (t: string) => void textos.push(t),
    createLinearGradient: () => {
      const paradas: string[] = [];
      gradientes.push(paradas);
      return { addColorStop: (_: number, c: string) => void paradas.push(c) };
    },
    drawImage: () => void (tamanho += 1),
  };
  const ctx = new Proxy(alvo, {
    get: (t, k: string) => (k in t ? t[k] : () => undefined),
    set: (t, k: string, v) => ((t[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, textos, gradientes, imagens: () => tamanho };
}

const img = { width: 400, height: 300 };
const dados = (o: Partial<DadosCartao> = {}): DadosCartao => ({
  nome: "Maria Otaku", username: "maria", nivel: 12, url: "animeprofile.com.br/u/maria",
  avatar: img, capa: img, moldura: { img, encaixe: { scale: 138, x: 0, y: 0, rot: 10 } }, cor: null, ...o,
});

describe("desenharCartao", () => {
  it("escreve nome, @, nível e o endereço", () => {
    const f = falso();
    desenharCartao(f.ctx, dados(), "simples", "feed");
    expect(f.textos).toContain("Maria Otaku");
    expect(f.textos).toContain("@maria");
    expect(f.textos).toContain("Nível 12");
    expect(f.textos).toContain("animeprofile.com.br/u/maria");
  });
  it("nome longo é cortado com reticências", () => {
    const f = falso();
    desenharCartao(f.ctx, dados({ nome: "N".repeat(200) }), "simples", "feed");
    const nome = f.textos.find((t) => t.startsWith("N"))!;
    expect(nome.endsWith("…")).toBe(true);
    expect(nome.length * 10).toBeLessThanOrEqual(920 + 10);
  });
  it("todo modelo desenha nos dois formatos, com e sem imagens", () => {
    for (const m of Object.keys(MODELOS_CARTAO) as ChaveCartao[])
      for (const fmt of Object.keys(FORMATOS) as FormatoCartao[]) {
        const a = falso();
        desenharCartao(a.ctx, dados(), m, fmt);
        expect([m, fmt, a.textos.includes("@maria")]).toEqual([m, fmt, true]);
        const b = falso();
        desenharCartao(b.ctx, dados({ avatar: null, capa: null, moldura: null }), m, fmt);
        expect([m, fmt, b.textos.includes("@maria")]).toEqual([m, fmt, true]);
      }
  });
  it("com imagens, desenha foto, capa e moldura; sem elas, não desenha imagem", () => {
    const a = falso();
    desenharCartao(a.ctx, dados(), "simples", "feed");
    expect(a.imagens()).toBeGreaterThanOrEqual(3);
    const b = falso();
    desenharCartao(b.ctx, dados({ avatar: null, capa: null, moldura: null }), "simples", "feed");
    expect(b.imagens()).toBe(0);
  });
  it("cor em degradê vira createLinearGradient com as cores do catálogo", () => {
    const f = falso();
    desenharCartao(f.ctx, dados({ cor: { cor: "linear-gradient(90deg, #ff0000, #0000ff)", corClara: null } }), "simples", "feed");
    expect(f.gradientes.some((g) => g.join() === "#ff0000,#0000ff")).toBe(true);
  });
});

describe("auxiliares", () => {
  it("cortar não mexe no que cabe", () => {
    expect(cortar(falso().ctx, "curto", 100)).toBe("curto");
  });
  it("paradasDoDegrade lê só #hex", () => {
    expect(paradasDoDegrade("linear-gradient(135deg, #AA00bb 0%, #112233 100%)")).toEqual(["#AA00bb", "#112233"]);
    expect(paradasDoDegrade("#fff")).toEqual([]);
  });
});
