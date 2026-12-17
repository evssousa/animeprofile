// Versão vigente dos Termos e da Política de Privacidade, e os nomes legíveis dos propósitos de consentimento (user_consents.purpose).
// Sem nada de servidor: pode ir para o navegador (aba Privacidade de Editar perfil).
export const TERMOS_VERSAO = "2026-12";

export const PROPOSITOS: Record<string, string> = {
  termos: "Termos de Uso",
  privacidade: "Política de Privacidade",
  marketing_email: "E-mails de novidades",
  email_social: "E-mails do Quarto e dos amigos",
  cookies_analytics: "Cookies de estatística",
  cookies_ads: "Cookies de anúncios",
  exclusao_pedida: "Pedido de exclusão da conta",
  idade_minima: "Declaração de idade mínima (16 anos)",
};

/** Nome legível do propósito; desconhecido mostra o código. */
export const nomeProposito = (p: string) => PROPOSITOS[p] ?? p;
