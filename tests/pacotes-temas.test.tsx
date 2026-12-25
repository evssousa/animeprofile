// Pacotinho temático de cada álbum: os álbuns do site têm tema próprio, e um álbum novo ganha um automático, sempre o mesmo.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MiniPacote } from "../app/components/pacotes/PelePacote";
import { PACOTES } from "../app/lib/economia/pacotes";
import { ALBUNS_COM_TEMA, temaDaRaridade, temaDoAlbum } from "../app/components/pacotes/temas";

describe("temas dos pacotes", () => {
  it("cada álbum com tema tem cores e frase só dele", () => {
    const temas = ALBUNS_COM_TEMA.map(temaDoAlbum);
    expect(temas.length).toBeGreaterThanOrEqual(9);
    expect(new Set(temas.map((t) => t.cores.join())).size).toBe(temas.length);
    expect(new Set(temas.map((t) => t.frase)).size).toBe(temas.length);
  });
  it("álbum sem tema ganha um automático e estável", () => {
    for (const s of ["frieren", "constructor", ""]) {
      expect(temaDoAlbum(s).frase).toBe("Edição do álbum");
      expect(temaDoAlbum(s).cores).toBe(temaDoAlbum(s).cores);
    }
  });
  it("o pacote mostra nome e frase, com ou sem capa", () => {
    const html = renderToStaticMarkup(<MiniPacote album={{ slug: "bleach", nome: "Bleach", capa: null }} largura={84} />);
    expect(html).toContain("Bleach");
    expect(html).toContain("Além do véu");
    expect(html).toContain("/logo-192.png");
  });
  it("cada pacote geral por raridade tem papel, emblema e nome próprios; o Clássico segue com a marca", () => {
    const tipos = ["geral5_comum", "geral5_raro", "geral5_epico", "geral5_lendario"] as const;
    expect(new Set(tipos.map((t) => temaDaRaridade(t)!.cores.join())).size).toBe(4);
    for (const t of tipos) {
      const html = renderToStaticMarkup(<MiniPacote tipo={t} largura={84} />);
      expect(html).toContain(PACOTES[t].nome);
      expect(html).not.toContain("/logo-192.png");
    }
    expect(renderToStaticMarkup(<MiniPacote tipo="ap10" largura={84} />)).toContain("/logo-192.png");
  });
});
