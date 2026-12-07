import { describe, expect, it } from "vitest";
import { autorExibido, montarArvore, normalizarTexto, type ItemBase, type LinhaAutor } from "~/lib/comentarios-regras";

const it_ = (id: string, parentId: string | null, hora: number, estado: ItemBase["estado"] = "ok"): ItemBase => ({ id, parentId, criadoEm: new Date(Date.UTC(2026, 11, 1, hora)).toISOString(), estado });

describe("normalizarTexto", () => {
  it("CRLF, invisíveis, controles, espaço no fim e linhas vazias", () => {
    expect(normalizarTexto("  oi\r\n\r\n\r\n\r\nvocê \u200B\n\u0007fim  ")).toBe("oi\n\nvocê\nfim");
    expect(normalizarTexto("e\u0301")).toBe("é"); // NFC
  });
});

describe("montarArvore", () => {
  it("raízes novas primeiro, respostas antigas primeiro, resposta de resposta sob a raiz, pai inexistente vira raiz", () => {
    const t = montarArvore([it_("a", null, 1), it_("b", null, 5), it_("a1", "a", 3), it_("a2", "a1", 2), it_("x", "sumiu", 4)]);
    expect(t.map((r) => r.id)).toEqual(["b", "x", "a"]);
    expect(t.find((r) => r.id === "a")!.respostas.map((r) => r.id)).toEqual(["a2", "a1"]);
  });
  it("apagado ou oculto sem resposta some; com resposta visível fica como aviso", () => {
    const t = montarArvore([it_("a", null, 1, "apagado"), it_("a1", "a", 2), it_("b", null, 3, "oculto"), it_("c", null, 4), it_("c1", "c", 5, "apagado")]);
    expect(t.map((r) => [r.id, r.estado, r.respostas.map((x) => x.id)])).toEqual([["c", "ok", []], ["a", "apagado", ["a1"]]]);
  });
});

describe("autorExibido", () => {
  const base: LinhaAutor = { status: "ativo", username: "ana", display_name: "Ana", avatar_url: "u.png", level: 7, a_name: "Copia", a_slug: "copia", a_avatar: null };
  it("conta viva usa o perfil atual, com link só se o perfil é público", () => {
    expect(autorExibido(base, () => true)).toEqual({ nome: "Ana", username: "ana", avatar: "u.png", nivel: 7, link: "/u/ana" });
    expect(autorExibido(base, () => false).link).toBeNull();
  });
  it("conta excluída, só cópia antiga e ninguém", () => {
    expect(autorExibido({ ...base, status: "excluido" }, () => true)).toEqual({ nome: "Conta excluída", username: null, avatar: null, nivel: null, link: null });
    expect(autorExibido({ ...base, status: null, username: null, display_name: null, avatar_url: null, level: null }, () => true)).toMatchObject({ nome: "Copia", username: "copia", nivel: null, link: null });
    expect(autorExibido({ status: null, username: null, display_name: null, avatar_url: null, level: null, a_name: null, a_slug: null, a_avatar: null }, () => true).nome).toBe("Conta removida");
  });
});
