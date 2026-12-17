// Filtros e ordens da tela Usuários (usados no servidor e na tela).
export const FILTROS = ["todos", "contas_novas", "com_senha", "so_google", "senha_e_google", "nao_confirmados", "suspensos_no_antigo", "equipe", "premium", "liberados", "nunca_entrou", "nivel_1"] as const;
export type Filtro = (typeof FILTROS)[number];
export const ORDENS = ["cadastro", "acesso", "nome", "coins", "nivel"] as const;
export type Ordem = (typeof ORDENS)[number];
export const POR_PAGINA = 25;
