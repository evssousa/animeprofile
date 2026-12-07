import { describe, expect, it } from "vitest";
import { diaEMes, rotuloGenero, validarDetalhes } from "~/lib/perfil/validar";

const base = { sobre: "", local: "", genero: "", aniversario: "", mostrarAniversario: false };
const hoje = new Date("2026-12-07T12:00:00Z");

describe("validarDetalhes", () => {
  it("aceita vazio e normaliza", () => {
    expect(validarDetalhes({ ...base, sobre: "  oi \r\n", local: "  Recife   PE " }, hoje)).toMatchObject({ ok: true, valor: { sobre: "oi", local: "Recife PE" } });
  });
  it("limites", () => {
    expect(validarDetalhes({ ...base, sobre: "a".repeat(3001) }, hoje)).toMatchObject({ ok: false, campo: "sobre" });
    expect(validarDetalhes({ ...base, local: "a".repeat(61) }, hoje)).toMatchObject({ ok: false, campo: "local" });
    expect(validarDetalhes({ ...base, genero: "xyz" }, hoje)).toMatchObject({ ok: false, campo: "genero" });
  });
  it("aniversário: formato, 1900 e idade mínima de 16", () => {
    expect(validarDetalhes({ ...base, aniversario: "2001-02-30" }, hoje)).toMatchObject({ ok: false, campo: "aniversario" });
    expect(validarDetalhes({ ...base, aniversario: "1899-01-01" }, hoje)).toMatchObject({ ok: false, campo: "aniversario" });
    expect(validarDetalhes({ ...base, aniversario: "2011-01-01" }, hoje)).toMatchObject({ ok: false, campo: "aniversario" });
    expect(validarDetalhes({ ...base, aniversario: "2010-12-07" }, hoje)).toMatchObject({ ok: true });
  });
  it("sem data, 'mostrar' fica desligado", () => {
    expect(validarDetalhes({ ...base, mostrarAniversario: true }, hoje)).toMatchObject({ ok: true, valor: { mostrarAniversario: false } });
  });
});

describe("diaEMes e gênero público", () => {
  it("nunca mostra o ano", () => {
    expect(diaEMes("2001-03-12")).toBe("12 de março");
    expect(diaEMes("2001-03-02 00:00:00")).toBe("2 de março");
    expect(diaEMes(null)).toBeNull();
  });
  it("só mostra gêneros escolhidos", () => {
    expect(rotuloGenero("female")).toBe("Feminino");
    expect(rotuloGenero("prefer_not_say")).toBeNull();
    expect(rotuloGenero("")).toBeNull();
  });
});
