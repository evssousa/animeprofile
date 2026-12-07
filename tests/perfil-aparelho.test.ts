import { describe, expect, it } from "vitest";
import { haQuanto, resumoAparelho } from "~/lib/perfil/aparelho";

describe("aparelho", () => {
  it("reconhece navegador e sistema", () => {
    expect(resumoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36")).toMatchObject({ navegador: "Chrome", sistema: "Windows", celular: false });
    expect(resumoAparelho("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36 Edg/120.0")).toMatchObject({ navegador: "Edge" });
    expect(resumoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).toMatchObject({ navegador: "Safari", sistema: "iOS", celular: true });
    expect(resumoAparelho("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36")).toMatchObject({ navegador: "Chrome", sistema: "Android", celular: true });
    expect(resumoAparelho(null)).toMatchObject({ navegador: "Navegador", sistema: "outro sistema" });
  });
  it("há quanto tempo", () => {
    const agora = Date.parse("2026-12-07T12:00:00Z");
    expect(haQuanto("2026-12-07 11:59:30.000", agora)).toBe("agora");
    expect(haQuanto("2026-12-07 11:30:00.000", agora)).toBe("há 30 min");
    expect(haQuanto("2026-12-07 10:00:00.000", agora)).toBe("há 2 h");
    expect(haQuanto("2026-12-04 12:00:00.000", agora)).toBe("há 3 dias");
  });
});
