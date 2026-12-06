import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { podeEntrar } from "~/server/auth/abertura.server";
import { conferirSenha, estourou, hashPassword } from "~/server/auth/senha.server";

const ativo = { status: "ativo", released_at: null };
const liberado = { status: "ativo", released_at: "2026-12-06 10:00:00.000" };

describe("podeEntrar (abertura do login)", () => {
  it("fechado barra todo mundo, até quem está liberado", () => {
    expect(podeEntrar(liberado, "fechado")).toEqual({ ok: false, motivo: "fechado" });
  });
  it("lista só aceita quem tem released_at", () => {
    expect(podeEntrar(ativo, "lista")).toEqual({ ok: false, motivo: "fora_da_lista" });
    expect(podeEntrar(liberado, "lista")).toEqual({ ok: true });
  });
  it("todos aceita qualquer conta ativa", () => {
    expect(podeEntrar(ativo, "todos")).toEqual({ ok: true });
  });
  it("suspenso não entra, em nenhum modo aberto", () => {
    const s = { status: "suspenso", suspended_until: null, released_at: "2026-12-06 10:00:00.000" };
    expect(podeEntrar(s, "lista")).toEqual({ ok: false, motivo: "suspenso" });
    expect(podeEntrar(s, "todos")).toEqual({ ok: false, motivo: "suspenso" });
  });
  it("suspensão com prazo vencido deixa entrar", () => {
    const s = { status: "suspenso", suspended_until: "2026-01-01 00:00:00.000", released_at: "x" };
    expect(podeEntrar(s, "todos", Date.parse("2026-12-06T00:00:00Z"))).toEqual({ ok: true });
  });
  it("desativado e excluído não entram", () => {
    expect(podeEntrar({ status: "excluido", released_at: "x" }, "todos").ok).toBe(false);
    expect(podeEntrar({ status: "desativado", released_at: "x" }, "todos").ok).toBe(false);
  });
});

describe("senha", () => {
  it("confere o bcrypt do Supabase e o scrypt novo", async () => {
    const b = await bcrypt.hash("minha-senha-123", 4);
    expect(b.startsWith("$2")).toBe(true);
    expect(await conferirSenha(b, "minha-senha-123")).toBe(true);
    expect(await conferirSenha(b, "errada")).toBe(false);
    const s = await hashPassword("outra-senha-456");
    expect(await conferirSenha(s, "outra-senha-456")).toBe(true);
    expect(await conferirSenha(s, "x")).toBe(false);
  });
  it("sem hash nunca confere", async () => {
    expect(await conferirSenha(null, "qualquer")).toBe(false);
  });
  it("limite: 10 por IP ou 8 por identificador", () => {
    expect(estourou(9, 7)).toBe(false);
    expect(estourou(10, 0)).toBe(true);
    expect(estourou(0, 8)).toBe(true);
  });
});
