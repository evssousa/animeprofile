// Nome do ícone (campo `icone` de EVENTOS) → componente lucide.
import { CalendarCheck, Flame, Heart, MessageCircle, Newspaper, Pin, PenLine, Puzzle, Shirt, ShoppingBag, Sofa, Sparkles, TrendingUp, UserCheck, Award, type LucideIcon } from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  CalendarCheck, Newspaper, Puzzle, Sparkles, Heart, PenLine, UserCheck, Pin, Sofa, TrendingUp, Flame, MessageCircle, ShoppingBag, Shirt,
};

export const iconeDaMissao = (nome: string): LucideIcon => ICONES[nome] ?? Award;
