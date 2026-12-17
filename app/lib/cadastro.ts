// Regras puras do cadastro de contas novas (docs/plano-cadastro.md). Vai também ao navegador: nada de servidor aqui.
import { z } from "zod";
import { motivoUsernameInvalido, sugerirUsername } from "./username";

/** Forma única do e-mail para barrar contas repetidas: minúsculo, sem +tag e, só no Gmail, sem pontos. */
export function emailCanonico(email: string): string {
  const e = email.trim().toLowerCase();
  const i = e.lastIndexOf("@");
  if (i < 1) return e;
  const dominio = e.slice(i + 1);
  const local = e.slice(0, i).split("+")[0];
  return dominio === "gmail.com" || dominio === "googlemail.com" ? `${local.replaceAll(".", "")}@gmail.com` : `${local}@${dominio}`;
}

export const dominioDe = (email: string) => email.trim().toLowerCase().split("@").pop() ?? "";

/** O domínio ou algum "pai" dele (x.mailinator.com cai em mailinator.com) está na lista. */
export function dominioBloqueado(dominio: string, lista: Set<string>): boolean {
  const partes = dominio.split(".");
  return partes.some((_, i) => i < partes.length - 1 && lista.has(partes.slice(i).join(".")));
}

export const PROVEDORES_COMUNS = new Set([
  "gmail.com", "googlemail.com", "hotmail.com", "outlook.com", "live.com", "msn.com", "yahoo.com", "yahoo.com.br",
  "icloud.com", "me.com", "bol.com.br", "uol.com.br", "terra.com.br", "proton.me", "protonmail.com",
]);

const ERROS_DE_DIGITACAO: Record<string, string> = {
  "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com",
  "gmail.com.br": "gmail.com", "gnail.com": "gmail.com", "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com", "outlok.com": "outlook.com", "outlook.con": "outlook.com", "yahoo.con": "yahoo.com",
  "iclod.com": "icloud.com", "icloud.con": "icloud.com",
};

/** E-mail corrigido quando o domínio parece erro de digitação, ou null. */
export function sugerirDominio(email: string): string | null {
  const certo = ERROS_DE_DIGITACAO[dominioDe(email)];
  return certo && email.includes("@") ? `${email.slice(0, email.lastIndexOf("@"))}@${certo}` : null;
}

export const SENHAS_COMUNS = new Set([
  "12345678", "123456789", "1234567890", "87654321", "11111111", "00000000", "123123123", "password", "password1", "qwerty123",
  "qwertyuiop", "abcd1234", "1q2w3e4r", "senha123", "senha1234", "animeprofile", "naruto123", "goku1234", "iloveyou", "brasil123",
]);

/** 0 (vazia) a 4 (forte). Só informa; quem barra é o esquema do servidor. */
export function forcaSenha(senha: string): number {
  if (!senha) return 0;
  if (senha.length < 8 || SENHAS_COMUNS.has(senha.toLowerCase()) || /^(.)\1*$/.test(senha)) return 1;
  const tipos = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(senha)).length;
  return Math.min(4, 1 + (tipos >= 2 ? 1 : 0) + (tipos >= 3 ? 1 : 0) + (senha.length >= 12 ? 1 : 0));
}

/** Parece nome de robô: letras seguidas de 3 ou mais dígitos, ou até 3 letras. Só alerta no painel. */
export const nomeGerado = (local: string) => /^[a-z]+[._]?\d{3,}$/i.test(local) || /^[a-z]{1,3}$/i.test(local);

/** @ sugerido a partir do e-mail (vazio se não sobrar nada). */
export function usernameDoEmail(email: string): string {
  const local = email.split("@")[0]?.split("+")[0]?.trim() ?? "";
  return local ? sugerirUsername(local, new Set()) : "";
}

export type CampoCadastro = "email" | "username" | "senha" | "idade";
export type ErrosCadastro = Partial<Record<CampoCadastro, string>>;
export type DadosCadastro = { email: string; username: string; senha: string; idade: boolean; marketing: boolean };

export const esquemaCadastro = z
  .object({
    email: z.string().trim().toLowerCase().max(255, "E-mail longo demais.").pipe(z.email("Digite um e-mail válido.")),
    username: z.string().trim().toLowerCase().superRefine((u, ctx) => {
      const motivo = motivoUsernameInvalido(u);
      if (motivo) ctx.addIssue({ code: "custom", message: `Esse @ não vale: ${motivo}.` });
    }),
    senha: z.string().min(8, "Use pelo menos 8 caracteres.").max(200, "Senha longa demais."),
    idade: z.boolean().refine((v) => v, "Marque a caixa para continuar."),
    marketing: z.boolean(),
  })
  .superRefine((d, ctx) => {
    const s = d.senha.toLowerCase();
    if (s === d.username || s === d.email || s === d.email.split("@")[0]) ctx.addIssue({ code: "custom", path: ["senha"], message: "A senha não pode ser igual ao @ ou ao e-mail." });
    else if (SENHAS_COMUNS.has(s)) ctx.addIssue({ code: "custom", path: ["senha"], message: "Essa senha é muito comum. Escolha outra." });
  });

/** Valida e devolve os dados limpos ou um erro por campo. */
export function validarCadastro(entrada: DadosCadastro): { ok: true; dados: DadosCadastro } | { ok: false; erros: ErrosCadastro } {
  const r = esquemaCadastro.safeParse(entrada);
  if (r.success) return { ok: true, dados: r.data };
  const erros: ErrosCadastro = {};
  for (const i of r.error.issues) erros[i.path[0] as CampoCadastro] ??= i.message;
  // Com erro em algum campo o zod não roda a regra da senha; confere à parte para o erro aparecer junto.
  if (!erros.senha && SENHAS_COMUNS.has(entrada.senha.toLowerCase())) erros.senha = "Essa senha é muito comum. Escolha outra.";
  return { ok: false, erros };
}
