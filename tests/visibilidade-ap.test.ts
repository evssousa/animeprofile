import { describe, expect, it } from "vitest";
import { apVisivel, destinoAp } from "~/lib/economia/visibilidade";
import type { SistemaId } from "~/lib/sistemas";

const com = (...abertos: SistemaId[]) => (id: SistemaId) => abertos.includes(id);

describe("AP Coins visíveis", () => {
  it("aparecem com Check-in, Figurinhas ou Loja; sem nenhum dos três, não", () => {
    expect(apVisivel(com())).toBe(false);
    expect(apVisivel(com("premium", "quiz"))).toBe(false);
    for (const s of ["checkin", "figurinhas", "loja"] as const) expect(apVisivel(com(s))).toBe(true);
    expect(apVisivel(com("checkin", "figurinhas", "loja"))).toBe(true);
  });
  it("o chip leva a Loja, senão Figurinhas, senão Check-in", () => {
    expect(destinoAp(com("loja", "figurinhas", "checkin"))).toBe("/loja");
    expect(destinoAp(com("figurinhas", "checkin"))).toBe("/figurinhas");
    expect(destinoAp(com("checkin"))).toBe("/check-in");
  });
});
