import { describe, expect, it } from "vitest";
import { lerRedes, redesPublicas, validarRedes } from "~/lib/perfil/redes";

describe("redes do perfil", () => {
  it("aceita usuário com @ e monta o link pelo site", () => {
    const r = validarRedes([{ rede: "instagram", usuario: " @fulano.ap " }]);
    expect(r).toEqual({ ok: true, valor: [{ rede: "instagram", usuario: "fulano.ap" }] });
    expect(redesPublicas([{ rede: "instagram", usuario: "fulano.ap" }])[0].url).toBe("https://instagram.com/fulano.ap");
  });
  it("recusa URL livre, rede repetida, rede desconhecida e mais de 5", () => {
    expect(validarRedes([{ rede: "instagram", usuario: "https://evil.com/x" }]).ok).toBe(false);
    expect(validarRedes([{ rede: "x", usuario: "a" }, { rede: "x", usuario: "b" }]).ok).toBe(false);
    expect(validarRedes([{ rede: "orkut", usuario: "a" }]).ok).toBe(false);
    const seis = ["instagram", "x", "tiktok", "youtube", "twitch", "anilist"].map((rede) => ({ rede, usuario: "abcdef" }));
    expect(validarRedes(seis).ok).toBe(false);
  });
  it("linha vazia some; Discord não tem link; texto ruim do banco vira lista vazia", () => {
    expect(validarRedes([{ rede: "x", usuario: "" }])).toEqual({ ok: true, valor: [] });
    expect(redesPublicas([{ rede: "discord", usuario: "fulano" }])[0].url).toBeNull();
    expect(lerRedes("{ruim")).toEqual([]);
    expect(lerRedes(null)).toEqual([]);
  });
});
