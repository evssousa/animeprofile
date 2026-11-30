// Tela Quizzes do painel: regras (puras), conversão do quiz da IA, salvar/publicar/travas, Testar sem contar partida e a fila da IA.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { faltaParaPublicar, normalizeQuizData, type QuizData } from "~/lib/quiz-regras";
import { assuntoQuiz, chaveAssunto, montarIdeiasQuiz } from "~/lib/quiz-ideias";
import { apagarQuiz, carregarQuiz, finalizarTeste, listarQuizzes, quizParaTestar, responderTeste, salvarQuiz } from "~/server/admin/quizzes.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { cancelarPedidoQuiz, criarPedidoQuiz, ideiasDeQuiz, listarPedidosQuiz, processarFilaQuiz } from "~/server/robot/quizzes/pedidos-quiz.server";
import { buildQuizUserPrompt, cleanAniText, montarContextoQuiz, toQuizData, type QuizBruto } from "~/server/robot/quizzes/quiz-ia";

const conhecimento = (): QuizData => ({
  results: [
    { id: "r1", title: "Iniciante", description: "x", minScore: 0 },
    { id: "r2", title: "Mestre", description: "y", minScore: 2 },
  ],
  questions: [1, 2, 3].map((n) => ({
    id: `q${n}`,
    text: `Pergunta ${n}?`,
    options: [
      { id: `q${n}o1`, text: "Certa", correct: true },
      { id: `q${n}o2`, text: "Errada" },
    ],
  })),
});

describe("regras (puras)", () => {
  it("aceita imagens nossas (/media/...) e https; recusa o resto", () => {
    const d = normalizeQuizData({ results: [{ id: "r1", title: "a", description: "", image: "/media/painel/a.webp" }, { id: "r2", title: "b", description: "", image: "javascript:x" }], questions: [] });
    expect(d.results[0].image).toBe("/media/painel/a.webp");
    expect(d.results[1].image).toBeUndefined();
    expect(normalizeQuizData({ results: [{ id: "r1", title: "a", description: "", image: "/media/../x" }], questions: [] }).results[0].image).toBeUndefined();
  });
  it("falta para publicar inclui a capa", () => {
    expect(faltaParaPublicar({ titulo: "Quanto você sabe?", slug: "quanto", tipo: "conhecimento", capa: "", data: conhecimento() })).toEqual(["Imagem de capa."]);
    expect(faltaParaPublicar({ titulo: "Quanto você sabe?", slug: "quanto", tipo: "conhecimento", capa: "/media/x.webp", data: conhecimento() })).toEqual([]);
  });
});

describe("ideias de quizzes para hoje (puro)", () => {
  const c = (anilistId: number, titulo: string, sinal = 100) => ({ anilistId, titulo, motivo: "em alta", sinal });
  const fontes = { visitas: [c(1, "Frieren", 900), c(2, "One Piece", 500)], temporada: [c(3, "Dandadan", 800), c(1, "Frieren", 700)], emalta: [c(4, "Jujutsu Kaisen", 50)], catalogo: [c(5, "Naruto", 9000)] };
  const base = { fontes, feitos: new Set<string>(), assuntosFeitos: new Set<string>(), recentes: new Set<number>(), semente: "2026-10-25:0", mes: 10 };

  it("um quiz por anime, com o tipo que mais rende na fonte, temas da época e uma recomendada", () => {
    const ideias = montarIdeiasQuiz(base);
    const animes = ideias.filter((i) => i.animeId);
    expect(new Set(animes.map((i) => i.animeId)).size).toBe(animes.length);
    expect(ideias.find((i) => i.animeId === 1)).toMatchObject({ tipo: "conhecimento", assunto: "Quanto você sabe de Frieren?", fonte: "visitas" });
    expect(ideias.find((i) => i.animeId === 3)).toMatchObject({ tipo: "personalidade", assunto: "Qual personagem de Dandadan você seria?" });
    expect(ideias.filter((i) => i.fonte === "tema").map((i) => i.assunto)).toEqual(expect.arrayContaining(["Qual monstro de anime você seria?", "Quanto você sabe de animes de terror?"]));
    expect(ideias.filter((i) => i.recomendada)).toHaveLength(1);
    expect(ideias.find((i) => i.recomendada)!.porque).toBeTruthy();
  });

  it("some o que já foi pedido ou publicado; se só um tipo existe, sugere o outro; recente descansa", () => {
    const ideias = montarIdeiasQuiz({ ...base, feitos: new Set(["1:conhecimento"]), assuntosFeitos: new Set([chaveAssunto("Qual monstro de anime você seria?")]) });
    expect(ideias.find((i) => i.animeId === 1)).toMatchObject({ tipo: "personalidade", assunto: assuntoQuiz("personalidade", "Frieren") });
    expect(ideias.some((i) => i.assunto === "Qual monstro de anime você seria?")).toBe(false);
    expect(montarIdeiasQuiz({ ...base, feitos: new Set(["1:conhecimento", "1:personalidade"]) }).some((i) => i.animeId === 1)).toBe(false);
    expect(montarIdeiasQuiz({ ...base, recentes: new Set([3]) }).some((i) => i.animeId === 3)).toBe(false);
  });
});

describe("quiz da IA (puro)", () => {
  const ctx = montarContextoQuiz({
    id: 1,
    title: { english: "Frieren" },
    characters: { edges: [{ role: "MAIN", node: { id: 10, name: { full: "Frieren" }, image: { large: "https://img/f.jpg" }, description: "Elfa ~!segredo!~ maga" } }] },
  });
  it("contexto com personagens e sem spoiler", () => {
    expect(ctx.texto).toContain("[id 10] Frieren (principal)");
    expect(ctx.texto).not.toContain("segredo");
    expect(cleanAniText("a ~!b!~ c")).toBe("a c");
    expect(buildQuizUserPrompt({ kind: "personalidade", topic: "Frieren", notes: "12 perguntas", recentTitles: [] }, ctx)).toContain("OBSERVAÇÕES DE QUEM PEDIU: 12 perguntas");
  });
  it("personalidade: resultados com imagem do personagem e opções ligadas pela chave", () => {
    const raw: QuizBruto = {
      title: "Qual personagem de Frieren você seria?",
      description: "d",
      results: [
        { key: "a", title: "Você é a Frieren!", description: "x", characterId: 10, minScore: 0 },
        { key: "b", title: "Você é o Himmel!", description: "y", characterId: 0, minScore: 0 },
      ],
      questions: [1, 2, 3].map(() => ({ text: "Pergunta?", characterId: 0, explain: "", options: [{ text: "A", result: "a", correct: false }, { text: "B", result: "b", correct: false }] })),
    };
    const { data, problems } = toQuizData(raw, "personalidade", ctx);
    expect(problems).toEqual([]);
    expect(data.results[0]).toMatchObject({ id: "r1", image: "https://img/f.jpg" });
    expect(data.questions[0].options.map((o) => o.result)).toEqual(["r1", "r2"]);
    expect(data.questions[2].options[1].id).toBe("q3o2");
  });
  it("conhecimento: a menor faixa vira 0 e o problema é apontado", () => {
    const raw: QuizBruto = {
      title: "Quanto você sabe de Frieren?",
      description: "d",
      results: [{ key: "", title: "A", description: "", characterId: 0, minScore: 1 }, { key: "", title: "B", description: "", characterId: 0, minScore: 3 }],
      questions: [1, 2, 3].map(() => ({ text: "P?", characterId: 0, explain: "porque sim", options: [{ text: "A", result: "", correct: true }, { text: "B", result: "", correct: true }] })),
    };
    const { data, problems } = toQuizData(raw, "conhecimento", ctx);
    expect(data.results[0].minScore).toBe(0);
    expect(problems.join(" ")).toMatch(/exatamente uma opção certa/);
  });
});

let server: Awaited<ReturnType<typeof createDB>>;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
}, 120_000);

afterAll(async () => {
  vi.unstubAllGlobals();
  await server?.stop();
});

describe("salvar, publicar e testar", () => {
  let id = "";
  const entrada = (extra: Record<string, unknown> = {}) => ({ id: id || null, titulo: "Quanto você sabe de Frieren?", slug: "", descricao: "Teste", capa: "", tipo: "conhecimento", animeId: null, data: conhecimento(), atualizadoEm: null, ...extra });

  it("salva rascunho, não publica sem capa e publica com capa", async () => {
    const r = await salvarQuiz(entrada(), "draft");
    if (!r.ok) throw new Error(r.erro);
    id = r.id;
    expect(r).toMatchObject({ status: "draft", slug: "quanto-voce-sabe-de-frieren" });
    const sem = await salvarQuiz(entrada({ atualizadoEm: r.atualizadoEm }), "publish");
    expect(sem).toMatchObject({ ok: false, faltando: ["Imagem de capa."] });
    const pub = await salvarQuiz(entrada({ capa: "/media/painel/capa.webp", atualizadoEm: r.atualizadoEm }), "publish");
    if (!pub.ok) throw new Error(pub.erro);
    expect(pub.status).toBe("published");
    const q = await carregarQuiz(id);
    expect(q?.publicadoEm).toBeTruthy();
    expect((await listarQuizzes("published")).itens.map((i) => i.id)).toContain(id);
  });

  it("endereço e tipo travam depois de publicado; conflito de versão", async () => {
    const q = (await carregarQuiz(id))!;
    const r = await salvarQuiz(entrada({ slug: "outro-endereco", tipo: "personalidade", capa: q.capa, atualizadoEm: q.atualizadoEm }), "keep");
    if (!r.ok) throw new Error(r.erro);
    expect(r.slug).toBe("quanto-voce-sabe-de-frieren");
    expect((await carregarQuiz(id))?.tipo).toBe("conhecimento");
    const velho = await salvarQuiz(entrada({ capa: q.capa, atualizadoEm: "2020-01-01T00:00:00.000Z" }), "keep");
    expect(velho).toMatchObject({ ok: false, conflito: true });
  });

  it("resultado com partidas não pode sair", async () => {
    await exec("INSERT INTO quiz_result_counts (quiz_id, result_id, plays_new) VALUES (?, 'r2', 5)", [id]);
    const q = (await carregarQuiz(id))!;
    expect(q.partidasPorResultado).toEqual({ r2: 5 });
    const d = conhecimento();
    d.results = d.results.filter((r) => r.id !== "r2");
    const r = await salvarQuiz(entrada({ capa: q.capa, data: d, atualizadoEm: q.atualizadoEm }), "keep");
    expect(r).toMatchObject({ ok: false, erro: expect.stringMatching(/5 partidas/) });
  });

  it("testar não grava partida e devolve gabarito", async () => {
    const pub = await quizParaTestar(id);
    expect(JSON.stringify(pub)).not.toContain("correct");
    expect(await responderTeste(id, 0, "q1o2")).toEqual({ correta: "q1o1", explicacao: undefined });
    const fim = await finalizarTeste(id, ["q1o1", "q2o1", "q3o2"]);
    expect(fim).toMatchObject({ score: 2, total: 3, result: { id: "r2" }, sharePct: null });
    expect(fim?.review?.[2]).toMatchObject({ escolhida: "q3o2", correta: "q3o1" });
    expect((await query("SELECT 1 FROM quiz_plays")).length).toBe(0);
  });

  it("apagar só rascunho", async () => {
    expect(await apagarQuiz(id)).toBe(false);
    const q = (await carregarQuiz(id))!;
    await salvarQuiz(entrada({ capa: q.capa, atualizadoEm: q.atualizadoEm }), "unpublish");
    expect(await apagarQuiz(id)).toBe(true);
    expect(await carregarQuiz(id)).toBeNull();
  });
});

describe("fila de quizzes da IA", () => {
  it("monta o rascunho com os personagens do AniList", async () => {
    process.env.GEMINI_API_KEY = "teste";
    const quiz: QuizBruto = {
      title: "Qual personagem de Frieren você seria?",
      description: "Descubra.",
      results: [
        { key: "f", title: "Você é a Frieren!", description: "x", characterId: 10, minScore: 0 },
        { key: "h", title: "Você é o Himmel!", description: "y", characterId: 11, minScore: 0 },
      ],
      questions: [1, 2, 3, 4].map((n) => ({ text: `Pergunta ${n}?`, characterId: 0, explain: "", options: [{ text: "A", result: "f", correct: false }, { text: "B", result: "h", correct: false }] })),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        const u = String(url);
        if (u.includes("anilist.co"))
          return Response.json({
            data: {
              Media: {
                id: 154587, title: { english: "Frieren" }, bannerImage: null, coverImage: null,
                characters: { edges: [{ role: "MAIN", node: { id: 10, name: { full: "Frieren" }, image: { large: "https://img.anilist.co/f.jpg" } } }, { role: "MAIN", node: { id: 11, name: { full: "Himmel" }, image: null } }] },
                relations: { edges: [] },
              },
            },
          });
        if (u.includes("generativelanguage")) return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(quiz) }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 1, totalTokenCount: 2 } });
        return new Response("nao", { status: 404 });
      }),
    );
    expect(await criarPedidoQuiz({ tipo: "personalidade", assunto: "x", animeId: null, observacoes: "" })).toMatchObject({ ok: false });
    expect(await criarPedidoQuiz({ tipo: "personalidade", assunto: "Qual personagem de Frieren?", animeId: 154587, observacoes: "" })).toEqual({ ok: true });
    expect(await processarFilaQuiz(1)).toMatchObject({ montados: 1, falhas: 0 });
    const [p] = await listarPedidosQuiz();
    expect(p).toMatchObject({ status: "done", quizTitulo: quiz.title });
    const q = (await carregarQuiz(p.quizId!))!;
    expect(q).toMatchObject({ status: "draft", tipo: "personalidade", animeId: 154587 });
    expect(q.data.results[0].image).toBe("https://img.anilist.co/f.jpg"); // a cópia local falhou (404 no teste): fica a original
    expect(q.data.questions).toHaveLength(4);
    expect(await cancelarPedidoQuiz(p.id)).toBe(false);
  });

  it("ideias do dia com dados do banco: o anime já pedido não volta como personalidade", async () => {
    await exec("INSERT INTO anime_catalog (anilist_id, title, popularity, trending_rank) VALUES (154587, 'Sousou no Frieren', 500000, 1), (21, 'One Piece', 900000, 2)");
    const ideias = await ideiasDeQuiz();
    expect(ideias.length).toBeGreaterThan(0);
    expect(ideias.some((i) => i.animeId === 154587 && i.tipo === "personalidade")).toBe(false);
    expect(ideias.some((i) => i.animeId === 21)).toBe(true);
  });
});
