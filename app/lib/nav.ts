// Menu do site, nos mesmos grupos do site antigo (sem Comunidades, Eventos e Games, que saíram).
import {
  Award,
  Bell,
  BookOpen,
  Bookmark,
  Bug,
  CalendarDays,
  Crown,
  Gift,
  Home,
  LayoutDashboard,
  Medal,
  MessageCircle,
  MessagesSquare,
  MonitorPlay,
  Newspaper,
  PenLine,
  PenSquare,
  Puzzle,
  Receipt,
  Settings2,
  Shirt,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  Trophy,
  Tv,
  Users,
  User,
  type LucideIcon,
} from "lucide-react";
import { AUTORES, EQUIPE, type Papel } from "./papeis";
import type { SistemaId } from "./sistemas";

/** `soon`: a página ainda é a "volta em breve" das contas (só serve de dado para os testes; o menu não mostra selo). */
/** `also`: outros prefixos que mantêm o item ativo (ex.: News fica ativo em /noticias e em /artigos). */
/** `auth`: só aparece para quem está logado. O HTML é igual para todos (cache da CDN): o CSS (`data-logado`) mostra, e o link só vira link no navegador de quem está logado. */
/** `papeis`: além de logado, exige algum destes papéis (o admin vê tudo). */
export type NavItem = { label: string; to: string; icon: LucideIcon; soon?: true; also?: string[]; auth?: true; papeis?: Papel[]; sistema?: SistemaId };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Descobrir",
    items: [
      { label: "Início", to: "/", icon: Home },
      { label: "News", to: "/noticias", icon: Newspaper, also: ["/artigos"] },
      { label: "Animes", to: "/animes", icon: Tv },
      { label: "Otaku TV", to: "/otaku-tv", icon: MonitorPlay, sistema: "otaku-tv" },
      { label: "Quiz", to: "/quiz", icon: Puzzle, sistema: "quiz" },
    ],
  },
  {
    label: "Comunidade",
    items: [
      { label: "Feed", to: "/feed", icon: MessagesSquare, sistema: "feed" },
      { label: "Blog", to: "/blog", icon: PenSquare, sistema: "blog" },
      { label: "Pessoas", to: "/pessoas", icon: Users, sistema: "amigos" },
    ],
  },
  {
    label: "Coleção",
    items: [
      { label: "Figurinhas", to: "/figurinhas", icon: Sparkles, sistema: "figurinhas" },
      { label: "Quarto Otaku", to: "/quarto", icon: Sofa, sistema: "quarto" },
    ],
  },
  {
    label: "Recompensas",
    items: [
      { label: "Missões", to: "/missoes", icon: Award, sistema: "missoes" },
      { label: "Conquistas", to: "/conquistas", icon: Medal, sistema: "missoes" },
      { label: "Ranking", to: "/ranking", icon: Trophy, sistema: "ranking" },
    ],
  },
  {
    label: "Equipe",
    items: [
      { label: "Administração", to: "/admin", icon: LayoutDashboard, auth: true, papeis: EQUIPE },
      { label: "Criar publicação", to: "/publicacoes", icon: PenLine, auth: true, papeis: AUTORES },
    ],
  },
];

/** Barra inferior do celular (abaixo de 1024 px). "Menu" abre a gaveta; cabem quatro: com o Feed aberto, ele toma o lugar do Quiz (que vira atalho da gaveta). */
export const BOTTOM_NAV: { label: string; to: string; icon: LucideIcon; also?: string[]; sistema?: SistemaId }[] = [
  { label: "Início", to: "/", icon: Home },
  { label: "News", to: "/noticias", icon: Newspaper, also: ["/artigos"] },
  { label: "Animes", to: "/animes", icon: Tv },
  { label: "Feed", to: "/feed", icon: MessagesSquare, sistema: "feed" },
  { label: "Quiz", to: "/quiz", icon: Puzzle, sistema: "quiz" },
];
export const VAGAS_BARRA = 4;

/** Atalhos no alto da gaveta do celular (abaixo de 1024 px): o que não cabe na barra de baixo. Saem dos grupos da gaveta para não repetir. */
export const MENU_ATALHOS: { label: string; to: string; icon: LucideIcon; auth?: true; also?: string[]; sistema?: SistemaId }[] = [
  { label: "Otaku TV", to: "/otaku-tv", icon: MonitorPlay, sistema: "otaku-tv" },
  { label: "Blog", to: "/blog", icon: PenSquare, sistema: "blog" },
  { label: "Calendário", to: "/animes/calendario", icon: CalendarDays },
  { label: "Figurinhas", to: "/figurinhas", icon: Sparkles, sistema: "figurinhas" },
];

/** Menus extras do topo (ao lado do logo, a partir de `lg`). O menu principal fica na lateral esquerda. */
export const HEADER_LINKS: { label: string; to: string; badge?: string; external?: boolean }[] = [];

/** Ações do topo de quem está logado, na ordem do site antigo (Mensagens, Notificações). O check-in é o chip do fogo (EconomiaTopo), com a bolinha de resgate pendente. */
export const HEADER_ACOES: { id: "mensagens" | "notificacoes"; label: string; icon: LucideIcon; to?: string; sistema?: SistemaId }[] = [
  { id: "mensagens", label: "Mensagens", icon: MessageCircle, to: "/mensagens", sistema: "mensagens" },
  { id: "notificacoes", label: "Notificações", icon: Bell },
];

/** Menu do usuário (dropdown do topo e gaveta), em blocos com título. "Sair" fica fixo no fim. Os destinos que ainda não existem levam à página "volta em breve" das contas. */
export type UserMenuItem = { label: string; to: string; icon: LucideIcon; papeis?: Papel[]; sistema?: SistemaId };
export type UserMenuBloco = { titulo?: string; itens: UserMenuItem[] };
export const USER_MENU: UserMenuBloco[] = [
  {
    itens: [
      { label: "Administração", to: "/admin", icon: LayoutDashboard, papeis: EQUIPE },
      { label: "Criar publicação", to: "/publicacoes", icon: PenLine, papeis: AUTORES },
    ],
  },
  {
    titulo: "Seu espaço",
    itens: [
      { label: "Meu perfil", to: "/perfil", icon: User, sistema: "perfil" },
      { label: "Mensagens", to: "/mensagens", icon: MessageCircle, sistema: "mensagens" },
      { label: "Meu avatar", to: "/quarto/avatar", icon: Shirt, sistema: "quarto" },
      { label: "Meu blog", to: "/blog/dashboard", icon: PenSquare, sistema: "blog" },
      { label: "Salvos", to: "/salvos", icon: Bookmark, sistema: "salvos" },
    ],
  },
  {
    titulo: "Conta",
    itens: [
      { label: "Editar perfil", to: "/configuracoes", icon: Settings2 },
      { label: "Privacidade e dados", to: "/configuracoes?aba=privacidade", icon: ShieldCheck },
      { label: "Notificações", to: "/notificacoes", icon: Smartphone },
    ],
  },
  {
    titulo: "Loja",
    itens: [
      { label: "Loja", to: "/loja", icon: ShoppingBag, sistema: "loja" },
      { label: "Premium", to: "/premium", icon: Crown, sistema: "premium" },
      { label: "Pagamentos", to: "/pagamentos", icon: Receipt, sistema: "premium" },
      { label: "Indicações", to: "/indicacoes", icon: Gift, sistema: "indicacoes" },
    ],
  },
  { itens: [{ label: "Reportar um problema", to: "/contato", icon: Bug, sistema: "reportar" }] },
];
export const USER_MENU_ITENS: UserMenuItem[] = USER_MENU.flatMap((b) => b.itens);

export const FOOTER_LINKS: NavGroup[] = [
  {
    label: "Conteúdo",
    items: [
      { label: "Notícias", to: "/noticias", icon: Newspaper },
      { label: "Artigos", to: "/artigos", icon: BookOpen },
      { label: "Animes", to: "/animes", icon: Tv },
      { label: "Quiz", to: "/quiz", icon: Puzzle, sistema: "quiz" },
    ],
  },
  {
    label: "Comunidade",
    items: [
      { label: "Feed", to: "/feed", icon: MessagesSquare, sistema: "feed" },
      { label: "Blog", to: "/blog", icon: PenSquare, sistema: "blog" },
      { label: "Ranking", to: "/ranking", icon: Trophy, sistema: "ranking" },
      { label: "Figurinhas", to: "/figurinhas", icon: Sparkles, sistema: "figurinhas" },
    ],
  },
];

export const INSTITUTIONAL: { label: string; to: string; sistema?: SistemaId }[] = [
  { label: "Sobre", to: "/sobre" },
  { label: "Contato", to: "/contato" },
  { label: "Anuncie", to: "/anuncie", sistema: "anuncie" },
  { label: "Como instalar", to: "/como-instalar" },
];

export const LEGAL_LINKS: { label: string; to: string }[] = [
  { label: "Termos de uso", to: "/legal/termos" },
  { label: "Privacidade", to: "/legal/privacidade" },
  { label: "Cookies", to: "/legal/cookies" },
  { label: "Direitos autorais", to: "/legal/dmca" },
  { label: "Proteção a menores", to: "/legal/menores" },
  { label: "Padrões editoriais", to: "/legal/padroes-editoriais" },
];

export const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/animeprofilebr/" },
  { label: "X (Twitter)", href: "https://x.com/animeprofilebr" },
  { label: "TikTok", href: "https://www.tiktok.com/@animeprofilebr" },
];

/** Ativo quando a rota é a do item ou uma sub-rota dele. "/" só vale exato. */
export function isActive(pathname: string, to: string, also: string[] = []) {
  if (to === "/") return pathname === "/";
  return [to, ...also].some((t) => pathname === t || pathname.startsWith(`${t}/`));
}
