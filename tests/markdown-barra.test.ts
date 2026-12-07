import { describe, expect, it } from "vitest";
import { aplicar } from "~/lib/perfil/markdown-barra";

const e = (texto: string, inicio: number, fim = inicio) => ({ texto, inicio, fim });

describe("barra de markdown", () => {
  it("negrito com seleção, sem seleção e para tirar", () => {
    expect(aplicar(e("oi mundo", 3, 8), "negrito")).toEqual(e("oi **mundo**", 5, 10));
    expect(aplicar(e("oi ", 3), "negrito")).toEqual(e("oi ****", 5, 5));
    expect(aplicar(e("oi **mundo**", 5, 10), "negrito")).toEqual(e("oi mundo", 3, 8));
    expect(aplicar(e("oi **mundo**", 3, 12), "negrito")).toEqual(e("oi mundo", 3, 8));
  });
  it("itálico e tachado", () => {
    expect(aplicar(e("a", 0, 1), "italico").texto).toBe("_a_");
    expect(aplicar(e("a", 0, 1), "tachado").texto).toBe("~~a~~");
  });
  it("prefixo em várias linhas e para tirar", () => {
    expect(aplicar(e("a\nb\nc", 0, 5), "lista").texto).toBe("- a\n- b\n- c");
    expect(aplicar(e("- a\n- b", 0, 7), "lista").texto).toBe("a\nb");
    expect(aplicar(e("a\nb", 0, 3), "numerada").texto).toBe("1. a\n2. b");
    expect(aplicar(e("a", 0), "citacao").texto).toBe("> a");
    expect(aplicar(e("um\ndois", 4), "titulo").texto).toBe("um\n## dois");
  });
  it("só as linhas tocadas", () => {
    expect(aplicar(e("a\nb\nc", 2, 3), "lista").texto).toBe("a\n- b\nc");
  });
  it("link com e sem seleção", () => {
    const com = aplicar(e("veja aqui", 5, 9), "link");
    expect(com.texto).toBe("veja [aqui](https://)");
    expect(com.texto.slice(com.inicio, com.fim)).toBe("https://");
    const sem = aplicar(e("x ", 2), "link");
    expect(sem.texto).toBe("x [texto do link](https://)");
    expect(sem.texto.slice(sem.inicio, sem.fim)).toBe("texto do link");
  });
  it("divisor", () => {
    expect(aplicar(e("a", 1), "divisor").texto).toBe("a\n\n---\n\n");
  });
});
