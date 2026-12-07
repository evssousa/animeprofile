import { describe, expect, it } from "vitest";
import { autorExibido, chaveTexto, conferirTexto, contarLinks, montarArvore, normalizarTexto, podeEditar, type ItemBase, type LinhaAutor } from "~/lib/comentarios-regras";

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

describe("conferirTexto e links", () => {
  it("tamanho, linhas, links e repetição", () => {
    expect(conferirTexto("a")).toEqual({ ok: false, erro: "Escreva pelo menos 2 caracteres." });
    expect(conferirTexto("oi")).toEqual({ ok: true, texto: "oi" });
    expect(conferirTexto("a".repeat(1000) + "b".repeat(0)).ok).toBe(false); // 1.000 "a" seguidos é texto repetitivo
    expect(conferirTexto("ab".repeat(500))).toMatchObject({ ok: true });
    expect(conferirTexto("ab".repeat(500) + "c")).toEqual({ ok: false, erro: "Máximo de 1.000 caracteres." });
    expect(conferirTexto(Array(21).fill("x").join("\n"))).toEqual({ ok: false, erro: "Máximo de 20 linhas." });
    expect(conferirTexto("veja https://a.com e www.b.com.br e c.ru")).toEqual({ ok: false, erro: "No máximo 2 links por comentário." });
    expect(conferirTexto("a".repeat(20))).toEqual({ ok: false, erro: "Texto repetitivo." });
  });
  it("contarLinks", () => {
    expect(contarLinks("https://x.com")).toBe(1);
    expect(contarLinks("www.x.com.br")).toBe(1);
    expect(contarLinks("site.ru")).toBe(1);
    expect(contarLinks("e.g. isso e aquilo")).toBe(0);
  });
  it("chaveTexto e podeEditar", () => {
    expect(chaveTexto("  Olá   MUNDO ")).toBe(chaveTexto("ola mundo"));
    const t0 = Date.UTC(2026, 11, 1, 12);
    expect(podeEditar(new Date(t0).toISOString(), t0 + 14 * 60_000 + 59_000)).toBe(true);
    expect(podeEditar(new Date(t0).toISOString(), t0 + 15 * 60_000 + 1000)).toBe(false);
  });
});
