// Tipos de conflito da importação: rótulos e resoluções aceitas (usados no servidor e na tela).
import type { Resolucao } from "./contexto";

export const ROTULO_CONFLITO: Record<string, string> = {
  email_duplicado: "E-mail repetido",
  email_ja_existe: "Já existe",
  sem_forma_de_entrar: "Sem forma de entrar",
  banido: "Banido no antigo",
  admin_ausente: "Admin sem papel",
  username_invalido: "@ inválido",
  username_duplicado: "@ repetido",
  saldo_negativo: "Saldo negativo",
  sticker_inexistente: "Figurinha inexistente",
  item_inexistente: "Item inexistente",
  equipado_sem_ter: "Equipado sem ter",
};

/** O que cada tipo aceita como resolução. */
export const RESOLUCOES: Record<string, Resolucao[]> = {
  email_duplicado: ["manter", "pular"],
  email_ja_existe: ["pular"],
  sem_forma_de_entrar: ["aceito"],
  banido: ["aceito"],
  admin_ausente: ["aceito"],
  username_invalido: ["renomear", "pular"],
  username_duplicado: ["renomear", "pular"],
  saldo_negativo: ["aceito"],
  sticker_inexistente: ["pular", "aceito"],
  item_inexistente: ["pular", "aceito"],
  equipado_sem_ter: ["aceito"],
};
