// Catálogo único dos "sistemas" do site (docs/plano-sistemas-interruptores.md). Menus, rotas, APIs, sitemaps, home e a tela
// /admin/sistemas leem daqui. Sem nada de servidor: pode ir para o navegador.
// Cada sistema tem 2 interruptores guardados separados: `admin` (só o admin vê, a "prévia") e `todos` (visitantes e contas).
import {
  Award,
  Bookmark,
  Bug,
  CalendarCheck,
  Crown,
  Gift,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  MessageSquareText,
  MonitorPlay,
  Palette,
  PenSquare,
  Puzzle,
  ShoppingBag,
  Sofa,
  Heart,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Recurso } from "./loja/recursos";

export const SISTEMA_IDS = [
  "quiz", "otaku-tv", "animes-listas", "feed", "blog", "figurinhas", "quarto", "missoes", "ranking",
  "mensagens", "amigos", "checkin", "perfil", "cadastro", "salvos", "loja", "premium", "indicacoes", "reportar", "comentarios", "anuncie",
  // Personalização da Loja (docs/plano-loja-personalizacao.md): um interruptor por recurso, ids `p-<recurso>` (ver RECURSOS).
  "p-moldura", "p-cor", "p-emblema", "p-visita", "p-cartao", "p-titulo", "p-comentario", "p-capa", "p-efeito",
  "p-aura", "p-pilula", "p-curtida", "p-fundo", "p-fonte", "p-status", "p-favoritos", "p-modelo", "p-assinatura", "p-marca",
] as const;
export type SistemaId = (typeof SISTEMA_IDS)[number];
export type EstadoSistema = { admin: boolean; todos: boolean };
export const GRUPOS_SISTEMA = ["Descobrir", "Comunidade", "Coleção", "Recompensas", "Seu espaço", "Loja", "Publicidade", "Personalização"] as const;
export type GrupoSistema = (typeof GRUPOS_SISTEMA)[number];

export type Sistema = {
  id: SistemaId;
  nome: string;
  icone: LucideIcon;
  grupo: GrupoSistema;
  desc: string;
  /** "parte" = leitura pública, escrita com conta. */
  conta: "nao" | "parte" | "sim";
  /** Prefixos de página e de API (casam por segmento, sem /admin e sem ".data"). */
  rotas: string[];
  /** Arquivos de rota (relativos a app/) que precisam chamar o portão; um teste confere. */
  arquivos: string[];
  /** Sitemaps que somem junto (ex.: "/sitemap-quiz.xml"). */
  sitemaps?: string[];
  /** Entradas do sitemap-static que somem junto. */
  fixas?: string[];
  requer?: SistemaId[];
  /** Só nos `p-*`: o recurso da Loja que o interruptor controla. */
  recurso?: Recurso;
  /** false = a tela ainda não existe (cai em "volta em breve"). */
  telaExiste: boolean;
  /** Estado inicial = o que estava no ar em 2026-12-07 (igual à migration 031; um teste confere). */
  padrao: EstadoSistema;
};

const LIGADO: EstadoSistema = { admin: true, todos: true };
const DESLIGADO: EstadoSistema = { admin: false, todos: false };

/** Recursos de personalização: molduras, cores e emblemas já estão no ar (ligados; sem `requer` para não avisar enquanto a Loja não abre, mas só aparecem com a Loja aberta, ver recursosAbertos); os novos nascem desligados e exigem a Loja e só viram `telaExiste` na fatia deles. */
const PERSONALIZACAO: [Recurso, string, string, EstadoSistema, boolean][] = [
  ["moldura", "Molduras", "Moldura em volta da foto.", LIGADO, true],
  ["cor", "Cor do nome", "Cor sólida ou degradê no nome.", LIGADO, true],
  ["emblema", "Emblemas", "Ícone ao lado do nome (e os especiais).", LIGADO, true],
  ["visita", "Efeito de visita", "Animação ao abrir o perfil: raio, dragão, onda, pétalas e outras.", DESLIGADO, true],
  ["cartao", "Cartão para compartilhar", "Imagem do perfil para Instagram.", DESLIGADO, true],
  ["titulo", "Título", "Frase curta abaixo do nome.", DESLIGADO, true],
  ["comentario", "Estilo do comentário", "Borda ou realce nos comentários.", DESLIGADO, true],
  ["capa", "Capa da Loja", "Capas em degradê e padrões.", DESLIGADO, false],
  ["efeito", "Efeito do nome", "Brilho, neon, arco-íris, glitch.", DESLIGADO, false],
  ["aura", "Aura do avatar", "Brilho colorido atrás da foto.", DESLIGADO, false],
  ["pilula", "Pílula do nome", "Fundo colorido atrás do nome.", DESLIGADO, false],
  ["curtida", "Ícone da curtida", "Estrela, flor ou raio no lugar do coração.", DESLIGADO, false],
  ["fundo", "Fundo do perfil", "Textura sutil atrás do perfil.", DESLIGADO, false],
  ["fonte", "Fonte da bio", "Manuscrita, pixel, serifada ou display.", DESLIGADO, false],
  ["status", "Status do dia", "Frase de uma lista, vale 24 h.", DESLIGADO, false],
  ["favoritos", "Favoritos extras", "Mais vagas de animes favoritos.", DESLIGADO, false],
  ["modelo", "Modelo do perfil", "Clássico, Mangá ou Cinema.", DESLIGADO, false],
  ["assinatura", "Assinatura", "Frase própria nos comentários (moderada).", DESLIGADO, false],
  ["marca", "Cor do site", "A cor da marca do site só para a pessoa.", DESLIGADO, false],
];

export const SISTEMAS: Sistema[] = [
  { id: "quiz", nome: "Quiz", icone: Puzzle, grupo: "Descobrir", desc: "Quizzes de personalidade e de conhecimento.", conta: "nao",
    rotas: ["/quiz"], arquivos: ["routes/quiz-list.tsx", "routes/quiz.tsx"], sitemaps: ["/sitemap-quiz.xml"], fixas: ["/quiz"], telaExiste: true, padrao: LIGADO },
  { id: "otaku-tv", nome: "Otaku TV", icone: MonitorPlay, grupo: "Descobrir", desc: "Vídeos, trailers e aberturas.", conta: "nao",
    rotas: ["/otaku-tv"], arquivos: ["routes/otaku-tv.tsx"], fixas: ["/otaku-tv"], telaExiste: true, padrao: LIGADO },
  { id: "animes-listas", nome: "Favoritar e seguir animes", icone: Heart, grupo: "Descobrir", desc: "Botões Favoritar e Seguir lançamentos na ficha do anime, as abas Favoritos e Seguindo em Animes e o aviso de episódio novo no sino.", conta: "sim",
    rotas: ["/animes/favoritos", "/animes/seguindo", "/api/eu/anime"], arquivos: ["routes/animes-lista.tsx", "routes/api.eu-anime.ts"], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO },
  { id: "feed", nome: "Feed", icone: MessagesSquare, grupo: "Comunidade", desc: "Publicações, pergunta do dia e conquistas. Leitura pública, escrita com conta.", conta: "parte",
    rotas: ["/feed", "/api/feed"], arquivos: ["routes/feed.tsx", "routes/feed-post.tsx", "routes/api.feed.ts"], requer: ["perfil", "comentarios"], telaExiste: true, padrao: DESLIGADO },
  { id: "blog", nome: "Blog", icone: PenSquare, grupo: "Comunidade", desc: "Leitura pública e escrita de quem tem conta.", conta: "parte",
    rotas: ["/blog", "/api/blog"],
    arquivos: ["routes/blog-list.tsx", "routes/blog-post.tsx", "routes/blog-author.tsx", "routes/blog-taxonomia.tsx", "routes/blog-feeds.ts", "routes/blog-editor.tsx", "routes/blog-dashboard.tsx", "routes/blog-imagem.ts", "routes/api.blog-leitor.ts"],
    sitemaps: ["/sitemap-blog.xml"], fixas: ["/blog"], telaExiste: true, padrao: LIGADO },
  { id: "figurinhas", nome: "Figurinhas", icone: Sparkles, grupo: "Coleção", desc: "Álbuns, coleção e pacotes.", conta: "parte",
    rotas: ["/figurinhas", "/api/eu/colecao", "/api/eu/pacotes"],
    arquivos: ["routes/figurinhas.tsx", "routes/figurinha-album.tsx", "routes/api.eu-colecao.ts", "routes/api.eu-pacotes.ts"],
    sitemaps: ["/sitemap-figurinhas.xml"], fixas: ["/figurinhas"], telaExiste: true, padrao: LIGADO },
  { id: "quarto", nome: "Quarto Otaku", icone: Sofa, grupo: "Coleção", desc: "Quarto em 3D, o avatar, a loja de móveis, visitas, vitrine, interações entre bonecos e laços.", conta: "sim",
    rotas: ["/quarto", "/quartos", "/api/eu/quarto"],
    arquivos: ["routes/quarto.tsx", "routes/quarto-decorar.tsx", "routes/quarto-foto.ts", "routes/quarto-avatar.tsx", "routes/quarto-rosto.ts", "routes/quartos.tsx", "routes/quarto-visita.tsx", "routes/api.eu-quarto.ts"],
    telaExiste: true, padrao: LIGADO },
  { id: "missoes", nome: "Missões", icone: Award, grupo: "Recompensas", desc: "Missões e conquistas.", conta: "sim",
    rotas: ["/missoes", "/conquistas", "/api/eu/missoes"], arquivos: ["routes/missoes.tsx", "routes/conquistas.tsx", "routes/api.eu-missoes.ts"], requer: ["checkin"], telaExiste: true, padrao: DESLIGADO },
  { id: "ranking", nome: "Ranking", icone: Trophy, grupo: "Recompensas", desc: "Ranking de XP, check-in e poder da coleção, por semana, mês ou geral.", conta: "sim",
    rotas: ["/ranking"], arquivos: ["routes/ranking.tsx"], requer: ["checkin"], telaExiste: true, padrao: DESLIGADO },
  { id: "mensagens", nome: "Mensagens", icone: MessageCircle, grupo: "Comunidade", desc: "Conversas entre membros.", conta: "sim",
    rotas: ["/mensagens", "/api/mensagens"], arquivos: ["routes/mensagens.tsx", "routes/mensagens-vazio.tsx", "routes/mensagens-conversa.tsx", "routes/api.mensagens.ts"], requer: ["perfil", "amigos"], telaExiste: true, padrao: DESLIGADO },
  { id: "amigos", nome: "Seguir e amigos", icone: Users, grupo: "Comunidade", desc: "Seguir pessoas, fazer amigos, listas e bloqueio.", conta: "sim",
    rotas: ["/pessoas", "/api/eu/pessoas", "/api/eu/seguir", "/api/perfil"], arquivos: ["routes/pessoas.tsx", "routes/api.eu-pessoas.ts", "routes/api.eu-seguir.ts", "routes/api.perfil-seguidores.ts"], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO },
  { id: "checkin", nome: "Check-in", icone: CalendarCheck, grupo: "Recompensas", desc: "Resgate diário, sequência e baú.", conta: "sim",
    rotas: ["/check-in"], arquivos: ["routes/check-in.tsx"], telaExiste: true, padrao: LIGADO },
  { id: "perfil", nome: "Meu Perfil", icone: User, grupo: "Seu espaço", desc: "Página pública /u/, a faixa do dono e o login (botões Entrar).", conta: "sim",
    rotas: ["/api/eu/perfil", "/perfil", "/u"], arquivos: ["routes/perfil.ts", "routes/perfil-publico.tsx"], telaExiste: true, padrao: LIGADO },
  { id: "cadastro", nome: "Cadastro", icone: UserPlus, grupo: "Seu espaço", desc: "Criar conta nova em /cadastro. Só abre com o login em Todos. Contas já criadas continuam.", conta: "nao",
    rotas: [], arquivos: [], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO },
  { id: "salvos", nome: "Salvos", icone: Bookmark, grupo: "Seu espaço", desc: "Matérias e posts guardados.", conta: "sim",
    rotas: ["/salvos", "/api/salvar"], arquivos: ["routes/salvos.tsx", "routes/api.salvar.ts"], telaExiste: true, padrao: LIGADO },
  { id: "loja", nome: "Loja", icone: ShoppingBag, grupo: "Loja", desc: "Molduras, cores do nome e emblemas com AP Coins.", conta: "sim",
    rotas: ["/loja"], arquivos: ["routes/loja.tsx"], requer: ["checkin"], telaExiste: true, padrao: DESLIGADO },
  { id: "premium", nome: "Premium", icone: Crown, grupo: "Loja", desc: "Assinatura, Rubis e pagamentos.", conta: "sim",
    rotas: ["/premium", "/pagamentos", "/rubi"], arquivos: ["routes/contas-em-breve.tsx"], requer: ["loja", "checkin"], telaExiste: false, padrao: DESLIGADO },
  { id: "indicacoes", nome: "Indicações", icone: Gift, grupo: "Loja", desc: "Convidar amigos.", conta: "sim",
    rotas: ["/indicacoes", "/convidar"], arquivos: ["routes/contas-em-breve.tsx"], requer: ["checkin"], telaExiste: false, padrao: DESLIGADO },
  { id: "reportar", nome: "Reportar um problema", icone: Bug, grupo: "Seu espaço", desc: "Atalho do menu do usuário para o Contato.", conta: "nao",
    rotas: [], arquivos: [], telaExiste: true, padrao: LIGADO },
  { id: "comentarios", nome: "Comentários", icone: MessageSquareText, grupo: "Comunidade", desc: "Comentar nas notícias e artigos. Os comentários já publicados continuam visíveis.", conta: "parte",
    rotas: ["/api/comentarios"], arquivos: ["routes/api.comentarios.ts"], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO },
  { id: "anuncie", nome: "Anuncie", icone: Megaphone, grupo: "Publicidade", desc: "Página Anuncie, pedido pelo site e mídia kit. Pedidos já abertos e matérias publicadas continuam valendo.", conta: "nao",
    rotas: ["/anuncie", "/midia-kit"], arquivos: ["routes/anuncie.tsx", "routes/patrocinado-inicio.tsx", "routes/midia-kit.tsx"], fixas: ["/anuncie"], telaExiste: true, padrao: LIGADO },
  ...PERSONALIZACAO.map(([recurso, nome, desc, padrao, telaExiste]): Sistema => ({
    id: `p-${recurso}`, nome, icone: Palette, grupo: "Personalização", desc, conta: "sim", rotas: [], arquivos: [], requer: padrao.todos ? undefined : ["loja"], recurso, telaExiste, padrao,
  })),
];

const POR_ID = new Map<SistemaId, Sistema>(SISTEMAS.map((s) => [s.id, s]));

export function sistemaPorId(id: SistemaId): Sistema {
  return POR_ID.get(id)!;
}

export function ehSistemaId(v: unknown): v is SistemaId {
  return typeof v === "string" && (SISTEMA_IDS as readonly string[]).includes(v);
}

/** Qual sistema é dono desta rota? Tira `.data`, query, hash e a barra final; casa por segmento. `/admin/*` nunca é de sistema. */
export function sistemaDaRota(pathname: string): SistemaId | null {
  let p = pathname.split(/[?#]/)[0].replace(/\.data$/, "");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (p === "/admin" || p.startsWith("/admin/")) return null;
  for (const s of SISTEMAS) {
    if (s.rotas.some((r) => p === r || p.startsWith(`${r}/`))) return s.id;
  }
  return null;
}

/** Efetivo: "para todos" inclui o admin. */
export function efetivo(e: EstadoSistema): { paraAdmin: boolean; paraTodos: boolean } {
  return { paraAdmin: e.admin || e.todos, paraTodos: e.todos };
}

export function padroes(): Record<SistemaId, EstadoSistema> {
  return Object.fromEntries(SISTEMAS.map((s) => [s.id, { ...s.padrao }])) as Record<SistemaId, EstadoSistema>;
}

/** Ids abertos a todos por padrão (quando o banco falha). */
export function padroesPublicos(): SistemaId[] {
  return SISTEMAS.filter((s) => s.padrao.todos).map((s) => s.id);
}

/** Avisos (não bloqueiam): sistema ligado sem o que ele precisa. */
export function avisosDependencia(estados: Record<SistemaId, EstadoSistema>): Partial<Record<SistemaId, string[]>> {
  const out: Partial<Record<SistemaId, string[]>> = {};
  for (const s of SISTEMAS) {
    const e = efetivo(estados[s.id]);
    const msgs: string[] = [];
    for (const r of s.requer ?? []) {
      const re = efetivo(estados[r]);
      const nome = sistemaPorId(r).nome;
      if (e.paraTodos && !re.paraTodos) msgs.push(`Precisa de ${nome} ligado para todos.`);
      else if (e.paraAdmin && !re.paraAdmin) msgs.push(`Precisa de ${nome} ligado para você.`);
    }
    if (msgs.length) out[s.id] = msgs;
  }
  return out;
}

/** Pura: aplica a regra do interruptor. Ligar "todos" liga "admin"; desligar "admin" com "todos" ligado é erro. */
export function proximoEstado(atual: EstadoSistema, campo: "admin" | "todos", valor: boolean): EstadoSistema {
  if (campo === "todos") return { admin: valor ? true : atual.admin, todos: valor };
  if (!valor && atual.todos) throw new Error("Desligue para todos primeiro.");
  return { admin: valor, todos: atual.todos };
}
