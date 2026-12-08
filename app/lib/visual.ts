// Visual do perfil (moldura, cor do nome, emblema): contas de estilo, sem React nem banco. Porte do antigo (ProfileFrame.tsx).
import type { CSSProperties } from "react";
import { BookOpen, Cat, Cloud, Clover, Coffee, Crown, Feather, Flame, Flower2, Gamepad2, Gem, Ghost, Heart, Leaf, Medal, Moon, Music, PawPrint, Rocket, Shield, Skull, Snowflake, Sparkles, Star, Sun, Swords, Umbrella, WandSparkles, Zap, type LucideIcon } from "lucide-react";

export type Encaixe = { scale: number; x: number; y: number; rot: number };

/** Posição da arte da moldura sobre o avatar (a arte é um PNG com vão circular no centro). */
export function estiloMoldura(e: Encaixe): CSSProperties {
  return {
    width: `${e.scale}%`,
    height: `${e.scale}%`,
    left: `${50 + e.x}%`,
    top: `${50 + e.y}%`,
    transform: `translate(-50%, -50%)${e.rot ? ` rotate(${e.rot}deg)` : ""}`,
    maxWidth: "none",
  };
}

/** Quanto a arte passa da borda do avatar (px) em cada lado; serve de margem para não colar no texto ao lado. */
export function sobraMoldura(e: Encaixe, tamanho: number) {
  const meio = (Math.max(e.scale, 100) / 100 - 1) / 2;
  const lado = (d: number) => Math.max(0, tamanho * (meio + d / 100));
  return { left: lado(-e.x), right: lado(e.x), top: lado(-e.y), bottom: lado(e.y) };
}

/** Cor do nome: variáveis CSS para claro e escuro, sem depender do tema no servidor. */
export function estiloCor(cor: string, corClara?: string | null): { style: CSSProperties; className: string } {
  const style = { ["--nome" as string]: cor, ["--nome-claro" as string]: corClara ?? cor } as CSSProperties;
  const degrade = cor.startsWith("linear-gradient");
  return {
    style,
    className: degrade ? "bg-clip-text text-transparent [background-image:var(--nome-claro)] dark:[background-image:var(--nome)] font-bold" : "text-[var(--nome-claro)] dark:text-[var(--nome)]",
  };
}

/** Chave guardada em `cosmetic_items.value` → ícone. Chave desconhecida = sem ícone. */
export const ICONES_EMBLEMA: Record<string, LucideIcon> = {
  sparkles: Sparkles, star: Star, heart: Heart, leaf: Leaf, snowflake: Snowflake, sun: Sun, moon: Moon, cat: Cat, ghost: Ghost,
  flower: Flower2, music: Music, coffee: Coffee, cloud: Cloud, feather: Feather, paw: PawPrint, gamepad: Gamepad2, clover: Clover, umbrella: Umbrella, book: BookOpen,
  flame: Flame, zap: Zap, sword: Swords, skull: Skull, shield: Shield, rocket: Rocket, wand: WandSparkles, gem: Gem, crown: Crown, medal: Medal,
};
