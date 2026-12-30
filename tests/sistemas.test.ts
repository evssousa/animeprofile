// Catálogo dos sistemas (docs/plano-sistemas-interruptores.md): ids, rotas, dependências e menus coerentes.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { RECURSOS } from "~/lib/loja/recursos";
import { BOTTOM_NAV, FOOTER_LINKS, HEADER_ACOES, MENU_ATALHOS, NAV, USER_MENU_ITENS } from "~/lib/nav";
import {
  SISTEMAS,
  SISTEMA_IDS,
  avisosDependencia,
  efetivo,
  padroes,
  padroesPublicos,
  sistemaDaRota,
  type EstadoSistema,
  type SistemaId,
} from "~/lib/sistemas";

describe("catálogo", () => {
  it("40 sistemas (21 do site + 19 de personalização) com ids únicos, na ordem de SISTEMA_IDS", () => {
    expect(SISTEMAS).toHaveLength(40);
    expect(SISTEMAS.map((s) => s.id)).toEqual([...SISTEMA_IDS]);
    expect(new Set(SISTEMAS.map((s) => s.id)).size).toBe(40);
  });

  it("personalização: todo `p-*` tem recurso igual ao id, os novos exigem a Loja, sem rotas; só molduras, cores e emblemas nascem ligados", () => {
    const pers = SISTEMAS.filter((s) => s.id.startsWith("p-"));
    expect(pers.map((s) => s.recurso)).toEqual([...RECURSOS]);
    for (const s of pers) {
      expect([s.id, s.id]).toEqual([s.id, `p-${s.recurso}`]);
      expect(s.grupo).toBe("Personalização");
      const ligado0 = ["moldura", "cor", "emblema"].includes(s.recurso!);
      if (ligado0) expect(s.requer).toBeUndefined();
      else expect(s.requer).toContain("loja");
      expect(s.rotas).toEqual([]);
      expect(s.arquivos).toEqual([]);
      const ligado = ["moldura", "cor", "emblema"].includes(s.recurso!);
      expect([s.id, s.padrao]).toEqual([s.id, ligado ? { admin: true, todos: true } : { admin: false, todos: false }]);
    }
  });

  it("rotas sem sobreposição entre sistemas", () => {
    const todas = SISTEMAS.flatMap((s) => s.rotas.map((r) => [r, s.id] as const));
    expect(new Set(todas.map(([r]) => r)).size).toBe(todas.length);
    for (const [r, id] of todas) expect(sistemaDaRota(r)).toBe(id);
  });

  it("sistemaDaRota", () => {
    const casos: [string, SistemaId | null][] = [
      ["/quiz/x", "quiz"], ["/quiz.data", "quiz"], ["/quiz/x.data", "quiz"], ["/quartos", "quarto"], ["/u/ana/quarto", "perfil"], ["/api/eu/quarto", "quarto"], ["/blog/u/ana", "blog"],
      ["/admin/blog", null], ["/admin", null], ["/contato", null], ["/u/ana", "perfil"], ["/conquistas", "missoes"],
      ["/", null], ["/noticias", null], ["/quarto/avatar", "quarto"], ["/api/eu/colecao", "figurinhas"], ["/api/eu", null],
      ["/api/salvar", "salvos"], ["/pessoas", "amigos"], ["/api/eu/pessoas", "amigos"], ["/api/blog/leitor", "blog"], ["/check-in/", "checkin"], ["/configuracoes?aba=privacidade", null],
      ["/api/public/payments/webhook", null], ["/loja", "loja"], ["/loja/x", "loja"], ["/pagamentos", "premium"], ["/rubi", "premium"], ["/notificacoes", null], ["/api/comentarios", "comentarios"], ["/noticias/x", null],
      ["/anuncie/pedir", "anuncie"], ["/midia-kit", "anuncie"], ["/pedido-patrocinado/abc", null], ["/api/patrocinado/mp", null], ["/api/patrocinado/stripe", null],
    ];
    for (const [p, id] of casos) expect([p, sistemaDaRota(p)]).toEqual([p, id]);
  });

  it("requer: ids válidos e sem ciclo", () => {
    const ids = new Set<string>(SISTEMA_IDS);
    const visita = (id: SistemaId, pilha: SistemaId[]) => {
      expect(pilha).not.toContain(id);
      for (const r of SISTEMAS.find((s) => s.id === id)!.requer ?? []) {
        expect(ids.has(r)).toBe(true);
        visita(r, [...pilha, id]);
      }
    };
    for (const s of SISTEMAS) visita(s.id, []);
  });

  it("cada arquivo de rota listado existe", () => {
    for (const s of SISTEMAS) for (const a of s.arquivos) expect([a, existsSync(resolve(__dirname, "../app", a))]).toEqual([a, true]);
  });

  it("todo arquivo de rota do sistema chama o portão (páginas) ou exigirSistemaApi (APIs) na primeira linha das funções", () => {
    for (const s of SISTEMAS) {
      for (const a of s.arquivos) {
        const txt = readFileSync(resolve(__dirname, "../app", a), "utf8");
        const chama = txt.includes(`portaoSistema(request, "${s.id}")`) || txt.includes(`exigirSistemaApi(request, "${s.id}")`);
        const ok = a.endsWith("contas-em-breve.tsx") ? txt.includes("portaoSistema(request, sid)") : chama;
        expect([a, ok]).toEqual([a, true]);
        // cada loader/action começa pelo portão (antes de sessão e banco)
        const linhas = txt.split("\n");
        linhas.forEach((l, i) => {
          if (!a.endsWith("contas-em-breve.tsx") && /^export async function (loader|action)/.test(l)) expect([a, l, /portaoSistema|exigirSistemaApi/.test(linhas[i + 1] ?? "")]).toEqual([a, l, true]);
        });
      }
    }
  });

  it("padrões: o que está no ar fica ligado; o que não existe, desligado", () => {
    const p = padroes();
    for (const s of SISTEMAS) if (!s.telaExiste) expect(p[s.id].todos).toBe(false);
    expect(p.comentarios).toEqual({ admin: false, todos: false }); // nasce desligado até o dono abrir
    expect(padroesPublicos()).not.toContain("feed");
    expect(padroesPublicos()).toContain("blog");
  });

  it("efetivo: 'para todos' inclui o admin", () => {
    expect(efetivo({ admin: false, todos: false })).toEqual({ paraAdmin: false, paraTodos: false });
    expect(efetivo({ admin: true, todos: false })).toEqual({ paraAdmin: true, paraTodos: false });
    expect(efetivo({ admin: false, todos: true })).toEqual({ paraAdmin: true, paraTodos: true });
  });

  it("avisos de dependência", () => {
    const e = padroes();
    expect(avisosDependencia(e)).toEqual({});
    const x = { ...e, premium: { admin: true, todos: true } as EstadoSistema };
    expect(avisosDependencia(x).premium).toEqual(["Precisa de Loja ligado para todos."]);
    const y = { ...e, ranking: { admin: true, todos: false } as EstadoSistema, checkin: { admin: false, todos: false } as EstadoSistema };
    expect(avisosDependencia(y).ranking).toEqual(["Precisa de Check-in ligado para você."]);
  });
});

describe("menus × catálogo", () => {
  const itens = [
    ...NAV.flatMap((g) => g.items),
    ...BOTTOM_NAV,
    ...MENU_ATALHOS,
    ...FOOTER_LINKS.flatMap((g) => g.items),
    ...USER_MENU_ITENS,
    ...HEADER_ACOES.filter((a) => a.to),
  ] as { label: string; to: string; sistema?: SistemaId }[];

  it("todo item de menu tem o campo `sistema` igual ao dono da rota (exceção: Reportar um problema)", () => {
    for (const i of itens) {
      const esperado = i.label === "Reportar um problema" ? "reportar" : sistemaDaRota(i.to);
      expect([i.label, i.sistema ?? null]).toEqual([i.label, esperado]);
    }
  });
});
