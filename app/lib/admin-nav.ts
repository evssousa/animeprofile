// Barra lateral do painel /admin, nos grupos e na ordem do site antigo (components/admin/AdminLayout.tsx).
// `pronto`: a tela existe. As demais abrem uma página "em construção" (rota coringa do painel) até serem feitas, na ordem
// combinada com o dono (docs/plano-menus-logado.md): primeiro o que o recebimento de usuários exige, depois o resto.
// Títulos no Google saiu (dono, 2026-12-01); Eventos saiu (2026-12-06); Mídias (já tem a biblioteca no editor), Redes sociais e Bug reports saíram (2026-12-06); Sistemas voltou em 2026-12-07 (interruptores por sistema; a chave do login segue em Usuários). Grupos refeitos em 2026-12-06 (5 grupos). A reavaliar: Agendamentos e
// Quarto otaku: refeito em 3D (docs/plano-quarto-otaku.md).
import {
  Activity,
  Album,
  Award,
  Bot,
  BookOpen,
  CalendarClock,
  Clapperboard,
  DatabaseBackup,
  DollarSign,
  Flag,
  FolderTree,
  Frame,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageSquareText,
  MessageCircle, MessagesSquare,
  Newspaper,
  PenLine,
  Puzzle,
  Rocket,
  ShieldAlert,
  SlidersHorizontal,
  Sofa,
  Sparkles,
  ToggleRight,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Papel } from "./papeis";

export type AdminNavItem = { label: string; href: string; icon: LucideIcon; desc: string; papeis: Papel[]; pronto?: true; exact?: true };
export type AdminNavGroup = { label: string; items: AdminNavItem[] };

const ADMIN: Papel[] = ["admin"];

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Visão geral",
    items: [
      { label: "Painel", href: "/admin", icon: LayoutDashboard, desc: "Visitas por dia, páginas e de onde vêm, sem cookie.", papeis: ["admin", "moderator"], pronto: true, exact: true },
      { label: "Métricas", href: "/admin/retention", icon: Activity, desc: "Funil, retenção, churn, NPS, receita e decisões.", papeis: ADMIN, pronto: true },
    ],
  },
  {
    label: "Conteúdo",
    items: [
      { label: "Posts", href: "/admin/posts", icon: Newspaper, desc: "Notícias e artigos: escrever, agendar e publicar.", papeis: ["admin", "author"], pronto: true },
      { label: "Notícias IA", href: "/admin/ai-news", icon: Bot, desc: "Motor de notícias por IA, autores e desempenho.", papeis: ADMIN, pronto: true },
      { label: "Artigos com IA", href: "/admin/artigos-ia", icon: PenLine, desc: "Rascunhos de artigos evergreen para revisar e publicar.", papeis: ADMIN, pronto: true },
      { label: "Quizzes", href: "/admin/quizzes", icon: Puzzle, desc: "Quiz de personalidade e de conhecimento, com página própria em /quiz.", papeis: ADMIN, pronto: true },
      { label: "Categorias e tags", href: "/admin/categories", icon: FolderTree, desc: "Organização das notícias e artigos.", papeis: ADMIN, pronto: true },
    ],
  },
  {
    label: "Redes sociais",
    items: [
      { label: "Instagram", href: "/admin/instagram", icon: ImageIcon, desc: "Posts, carrosséis e Stories das matérias: conta, fila e prévias.", papeis: ADMIN, pronto: true },
      { label: "Vídeos", href: "/admin/videos", icon: Clapperboard, desc: "Reels, Shorts e vídeos do YouTube feitos das matérias.", papeis: ADMIN, pronto: true },
      { label: "Divulgação", href: "/admin/divulgacao", icon: Rocket, desc: "Anúncios no Instagram: o link de cada peça e quantas contas ela trouxe.", papeis: ADMIN, pronto: true },
    ],
  },
  {
    label: "Comunidade",
    items: [
      { label: "Usuários", href: "/admin/users", icon: Users, desc: "Contas, papéis, saldo, planos e bonificações.", papeis: ADMIN, pronto: true },
      { label: "Denúncias", href: "/admin/denuncias", icon: Flag, desc: "Conteúdos denunciados pela comunidade.", papeis: ["admin", "moderator"], pronto: true },
      { label: "Comentários", href: "/admin/comentarios", icon: MessageSquareText, desc: "Comentários das matérias, do Blog e do Feed: denunciados, ocultos e recentes.", papeis: ADMIN, pronto: true },
      { label: "Mensagens", href: "/admin/mensagens", icon: MessageCircle, desc: "Trechos denunciados e contas de teste.", papeis: ADMIN, pronto: true },
      { label: "Feed", href: "/admin/feed", icon: MessagesSquare, desc: "Publicações da comunidade (denunciadas, ocultas e recentes) e as perguntas do dia.", papeis: ADMIN, pronto: true },
      { label: "Blog dos usuários", href: "/admin/blog", icon: BookOpen, desc: "Posts de blog que podem virar artigos oficiais.", papeis: ADMIN, pronto: true },
      { label: "Quarto otaku", href: "/admin/quarto", icon: Sofa, desc: "Mundo otaku: móveis, roupas do boneco, provador, quarto de teste e quartos-modelo.", papeis: ADMIN, pronto: true },
    ],
  },
  {
    label: "Economia",
    items: [
      { label: "Figurinhas", href: "/admin/figurinhas", icon: Album, desc: "Álbuns, figurinhas, sorteio e atributos do Fig Battle.", papeis: ADMIN, pronto: true },
      { label: "Níveis", href: "/admin/gamificacao", icon: Sparkles, desc: "Trilha de níveis e o que cada um dá.", papeis: ADMIN, pronto: true },
      { label: "Missões", href: "/admin/missoes", icon: Award, desc: "Catálogo de missões, valores, liga/desliga e quem completou.", papeis: ADMIN, pronto: true },
      { label: "Custos", href: "/admin/configuracoes", icon: SlidersHorizontal, desc: "Valores do sistema: preços, prêmios e limites.", papeis: ADMIN, pronto: true },
      { label: "Molduras", href: "/admin/molduras", icon: Frame, desc: "Catálogo de molduras, encaixe e preços.", papeis: ADMIN, pronto: true },
      { label: "Emblemas", href: "/admin/emblemas", icon: Award, desc: "Emblemas personalizados e de nick.", papeis: ADMIN, pronto: true },
      { label: "Receita", href: "/admin/finances", icon: DollarSign, desc: "Moedas que entram e saem e as vendas antigas.", papeis: ADMIN, pronto: true },
      { label: "Publicidade", href: "/admin/patrocinado", icon: Megaphone, desc: "Matérias patrocinadas: pedidos, aprovação, pagamento e preços.", papeis: ADMIN, pronto: true },
    ],
  },
  {
    label: "Sistema",
    items: [
      { label: "Sistemas", href: "/admin/sistemas", icon: ToggleRight, desc: "Ligar cada parte do site para você (prévia) e para todos.", papeis: ADMIN, pronto: true },
      { label: "Segurança", href: "/admin/seguranca", icon: ShieldAlert, desc: "Cadastros suspeitos, e-mails bloqueados, captcha, limites de contas novas e registro do painel.", papeis: ADMIN, pronto: true },
      { label: "E-mails", href: "/admin/emails", icon: Mail, desc: "Registro de e-mails enviados e falhas.", papeis: ADMIN, pronto: true },
      { label: "Agendamentos", href: "/admin/agendamentos", icon: CalendarClock, desc: "Tarefas automáticas: ligadas, última execução e erros.", papeis: ADMIN, pronto: true },
      { label: "Importação", href: "/admin/importacao", icon: DatabaseBackup, desc: "Trazer do site antigo (cópia de 15/11) contas, perfis, saldos, coleção e o resto, com ensaio antes.", papeis: ADMIN, pronto: true },
    ],
  },
];

/** Itens que já existem por grupo (grupos vazios somem) e, à parte, os que ainda são "em construção". */
export function separarEmConstrucao(grupos: AdminNavGroup[]) {
  const prontos = grupos.map((g) => ({ ...g, items: g.items.filter((i) => i.pronto) })).filter((g) => g.items.length > 0);
  const construcao = grupos.flatMap((g) => g.items.filter((i) => !i.pronto));
  return { prontos, construcao };
}

/** Aviso no item do menu (chave = href). "acao": há o que fazer (vermelho); "neutro": só informa; "alerta": algo falhou (ponto). */
export type ContadorMenu = { tipo: "acao" | "neutro"; n: number; texto: string } | { tipo: "alerta"; texto: string };
export type ContadoresMenu = Partial<Record<string, ContadorMenu>>;

export const formatarContador = (n: number) => (n > 99 ? "99+" : String(n));

/** O que cada papel enxerga na barra (admin vê tudo); some com grupos que ficarem vazios. */
export function adminNavVisivel(papeis: readonly string[]): AdminNavGroup[] {
  const pode = (i: AdminNavItem) => papeis.includes("admin") || i.papeis.some((p) => papeis.includes(p));
  return ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter(pode) })).filter((g) => g.items.length > 0);
}

export const adminItem = (pathname: string) => ADMIN_NAV.flatMap((g) => g.items).find((i) => i.href === pathname.replace(/\/$/, "")) ?? null;

export function adminAtivo(pathname: string, item: AdminNavItem) {
  const p = pathname.replace(/\/$/, "") || "/";
  return item.exact ? p === item.href : p === item.href || p.startsWith(`${item.href}/`);
}

/** Barra de baixo do painel no celular (docs/plano-navegacao-celular.md, I13): os 4 primeiros destes que o papel enxerga e que já existem. O 5º botão é o Menu. */
export const ADMIN_BOTTOM_CANDIDATOS = ["/admin", "/admin/posts", "/admin/ai-news", "/admin/users", "/admin/blog", "/admin/quarto"];

export function adminBottomNav(grupos: AdminNavGroup[]): AdminNavItem[] {
  const todos = grupos.flatMap((g) => g.items).filter((i) => i.pronto);
  return ADMIN_BOTTOM_CANDIDATOS.map((h) => todos.find((i) => i.href === h)).filter((i): i is AdminNavItem => Boolean(i)).slice(0, 4);
}

/** Telas com barra de ações fixa embaixo (editores): nelas a barra de baixo do painel some (duas barras fixas comem a tela). */
const ROTAS_SEM_BARRA = [/^\/admin\/posts\/[^/]+\/?$/, /^\/admin\/quizzes\/[^/]+\/?$/, /^\/admin\/quarto\/(?!modelos|teste|avatar|imagem|arquivo|vitrine)[^/]+\/?$/, /^\/admin\/users\/[^/]+\/blog\/editor\/?$/];

export const semBarra = (pathname: string) => ROTAS_SEM_BARRA.some((r) => r.test(pathname));
