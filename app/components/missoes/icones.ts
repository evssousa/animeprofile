// Nome do ícone (campo `icone` de EVENTOS) → componente lucide.
import { CalendarCheck, Flame, Heart, HeartHandshake, MessageCircle, MessageCircleQuestion, MessagesSquare, Newspaper, Palette, Pin, PenLine, Puzzle, Shirt, ShoppingBag, Sofa, Sparkles, TrendingUp, UserCheck, Award, Bookmark, ThumbsUp, UserPlus, Users, type LucideIcon } from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  CalendarCheck, Newspaper, Palette, Puzzle, Sparkles, Heart, HeartHandshake, PenLine, UserCheck, Pin, Sofa, TrendingUp, Flame, MessageCircle, ShoppingBag, Shirt, Bookmark, ThumbsUp, UserPlus, Users, MessageCircleQuestion, MessagesSquare,
};

export const iconeDaMissao = (nome: string): LucideIcon => ICONES[nome] ?? Award;

// Cor do quadradinho por tipo de tarefa (o ícone é sempre branco por cima).
const CORES: Record<string, string> = {
  CalendarCheck: "#d8453a", Flame: "#d8453a", Newspaper: "#2f6fe0", TrendingUp: "#2f6fe0", Puzzle: "#7a4be0", UserCheck: "#7a4be0", Shirt: "#7a4be0", Sparkles: "#0d8a82", Palette: "#0d8a82", Pin: "#0d8a82",
  MessageCircle: "#1c8a54", MessageCircleQuestion: "#1c8a54", MessagesSquare: "#1c8a54", ThumbsUp: "#1c8a54", HeartHandshake: "#cc3f88", Heart: "#cc3f88", UserPlus: "#cc3f88", Users: "#cc3f88", Bookmark: "#b8720a", Sofa: "#b8720a", ShoppingBag: "#b8720a", PenLine: "#b8720a",
};
export const corDaMissao = (nome: string): string => CORES[nome] ?? "#c94a40";
