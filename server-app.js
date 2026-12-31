// Servidor Express de produção. Carregado por server.js depois de definir NODE_ENV.
import { join } from "node:path";
import compression from "compression";
import express from "express";
import { createRequestHandler } from "@react-router/express";
import { dbConfigFromEnv, migrate } from "./db/migrate.mjs";
import { painelMidiaKest } from "./painel-midiakest.mjs";
import { miniaturas } from "./miniaturas.mjs";
import { mediaDir } from "./server-paths.mjs";
import { redirectInfo } from "./redirects.mjs";
import { guardarVersao } from "./versoes.mjs";

const PORT = Number(process.env.PORT || 3000);
// Endereço de teste (novo.animeprofile.com.br): nada entra no Google.
const NOINDEX = process.env.SITE_NOINDEX === "1";

async function prepareDatabase() {
  // As migrations rodam a cada início do app (o banco não tem porta pública).
  const db = dbConfigFromEnv();
  if (!db) {
    console.log("[db] sem DB_NAME/DB_USER: o site sobe sem banco");
    return;
  }
  try {
    const applied = await migrate(db);
    console.log(applied.length ? `[migrate] ${applied.length} aplicada(s): ${applied.join(", ")}` : "[migrate] banco atualizado");
  } catch (err) {
    // Não derruba o site: as páginas mostram erro só onde o banco é usado.
    console.error("[migrate] falhou:", err?.message ?? err);
  }
}

const ASSETS_GUARDADOS = join(mediaDir(), "_assets");

async function main() {
  await prepareDatabase();
  try {
    const { copiados, apagados } = await guardarVersao("build/client/assets", ASSETS_GUARDADOS);
    console.log(`[versoes] ${copiados} arquivos novos guardados, ${apagados} antigos apagados`);
  } catch (err) {
    // Não derruba o site: só perde a proteção na troca de versão.
    console.error("[versoes] falhou:", err?.message ?? err);
  }

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  // Domínio canônico sem www (evita conteúdo duplicado no Google).
  app.use((req, res, next) => {
    const host = req.headers.host ?? "";
    if (host.startsWith("www.")) return res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`);
    // Endereços do site antigo que saíram (Clãs, Comunidades, jogos, /en, Faça parte...).
    const hit = redirectInfo(req.path, req.originalUrl.slice(req.path.length));
    if (hit) return res.redirect(hit.status, hit.to);
    next();
  });
  if (NOINDEX) {
    app.use((_req, res, next) => {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      next();
    });
  }
  // Liga o site ao painel da agência Mídia Kest (no ar ou fora do ar). Sem as variáveis, não faz nada.
  app.use(painelMidiaKest({ livres: ["/api/public/payments/"] }));
  app.use(compression());
  // Painel, contas, o quarto otaku (lê a sessão) e rotas internas nunca entram no Google nem em cache compartilhado.
  // Inclui os endereços ".data" (o que o navegador pede ao navegar por clique, ex. /admin.data), que o prefixo sozinho não pega.
  app.use((req, res, next) => {
    // /u/<@>/quarto (visita) lê a sessão para saber se quem vê é o dono: também nunca vai para cache compartilhado.
    if (/^\/(admin|api|login|sair|quarto|aceite|check-in|missoes|conquistas|ranking|animes\/(?:favoritos|seguindo)|loja|mensagens|notificacoes|pessoas|salvos|perfil|configuracoes|esqueci-senha|redefinir-senha|cadastro|confirmar-conta|boas-vindas|blog\/(editor|dashboard|imagem)|pedido-patrocinado|publicacoes|u\/[^/]+\/quarto)(\.data)?(\/|$)/.test(req.path)) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      // Exceção: o topo do site pede estes dois endereços públicos (iguais para todos); eles mesmos definem o cache.
      if (!/^\/api\/(sugestoes|agora)$/.test(req.path)) res.setHeader("Cache-Control", "no-store");
    }
    next();
  });

  // Arquivos com hash no nome podem ficar em cache "para sempre".
  app.use("/assets", express.static("build/client/assets", { immutable: true, maxAge: "1y" }));
  // Versões recentes (e a nova, durante a troca): a página que a CDN ainda guarda continua achando os arquivos dela.
  app.use("/assets", express.static(ASSETS_GUARDADOS, { immutable: true, maxAge: "1y", index: false }));
  // O que não existe nunca fica em cache: na troca de versão, pode passar a existir em segundos.
  app.use("/assets", (_req, res) => res.status(404).set("Cache-Control", "no-store").end());
  // Fontes: o nome só muda quando o arquivo muda.
  app.use("/fonts", express.static("build/client/fonts", { immutable: true, maxAge: "1y" }));
  app.use(express.static("build/client", { maxAge: "1h" }));
  // Imagens dos pedidos de matéria patrocinada: privadas até a publicação (saem só pela rota com o token).
  app.use(["/media/_pedidos", "/media/_assets"], (_req, res) => res.status(404).end());
  // Arquivos enviados (fora da pasta do app, sobrevivem aos deploys). Nome nunca é reaproveitado.
  app.use("/media", express.static(mediaDir(), { immutable: true, maxAge: "1y", index: false }));
  // Versão menor que ainda não existe: cria, guarda e entrega (da próxima vez sai pela linha de cima).
  app.use("/media/_mini", miniaturas(mediaDir()));

  // Quem traz o cookie do admin nunca recebe nem gera cópia em cache: o portão dos sistemas (docs/plano-sistemas-interruptores.md)
  // lê a sessão só nesses pedidos. Fica depois dos estáticos (/assets, /fonts, /media) e antes do cache público abaixo.
  app.use((req, res, next) => {
    if (/(?:^|;\s*)__ap_admin=/.test(req.headers.cookie || "")) res.setHeader("Cache-Control", "private, no-store");
    next();
  });

  // Páginas públicas (sem sessão nem cookie): a CDN pode guardar 60 s e servir a versão antiga por mais 2 min enquanto
  // busca a nova. Aguenta a virada do domínio sem pesar no banco. Notícia nova demora no máximo ~1 min para aparecer.
  app.use((req, res, next) => {
    if ((req.method === "GET" || req.method === "HEAD") && !res.getHeader("Cache-Control") && !/^\/(api|admin|unsubscribe|login|sair|anuncie\/pedir|midia-kit)\b/.test(req.path)) {
      res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=120");
    }
    next();
  });

  const build = await import("./build/server/index.js");
  app.use(createRequestHandler({ build, mode: process.env.NODE_ENV }));

  app.listen(PORT, () => console.log(`[animeprofile] ouvindo na porta ${PORT}`));
}

main().catch((err) => {
  console.error("[animeprofile] falha ao iniciar:", err);
  process.exit(1);
});
