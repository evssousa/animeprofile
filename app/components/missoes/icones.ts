// Nome do ícone (campo `icone` de EVENTOS) → componente lucide.
import { CalendarCheck, Flame, Heart, HeartHandshake, MessageCircle, Newspaper, Pin, PenLine, Puzzle, Shirt, ShoppingBag, Sofa, Sparkles, TrendingUp, UserCheck, Award, Bookmark, ThumbsUp, UserPlus, Users, type LucideIcon } from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  CalendarCheck, Newspaper, Puzzle, Sparkles, Heart, HeartHandshake, PenLine, UserCheck, Pin, Sofa, TrendingUp, Flame, MessageCircle, ShoppingBag, Shirt, Bookmark, ThumbsUp, UserPlus, Users,
};

export const iconeDaMissao = (nome: string): LucideIcon => ICONES[nome] ?? Award;
