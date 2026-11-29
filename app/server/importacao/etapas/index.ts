// Etapas da importação do site antigo (docs/plano-contas-fase2.md). A ordem importa: cada etapa depende da anterior
// (perfis precisam das contas; economia, coleção e social precisam dos perfis). `entrega` é quando a etapa ganha os
// botões de ensaio e importação; até lá a tela só mostra o que o pacote traz para ela.
export type EtapaId = "contas" | "perfis" | "economia" | "colecao" | "social";

export type Etapa = { id: EtapaId; titulo: string; desc: string; entrega: number; depende?: EtapaId };

export const ETAPAS: Etapa[] = [
  { id: "contas", titulo: "Contas", desc: "E-mail, senha do site antigo, Google e papéis.", entrega: 2 },
  { id: "perfis", titulo: "Perfis", desc: "Nome, @, foto, capa, bio, consentimentos, quem segue quem.", entrega: 2, depende: "contas" },
  { id: "economia", titulo: "Economia", desc: "AP Coins, Rubis, XP e nível, sequência, compras, extratos, convites.", entrega: 4, depende: "perfis" },
  { id: "colecao", titulo: "Coleção e cosméticos", desc: "Figurinhas, álbuns, molduras, cores, emblemas, conquistas, missões, vencedores do ranking.", entrega: 5, depende: "perfis" },
  { id: "social", titulo: "Social e atividade", desc: "Curtidas, salvos, animes, mensagens, notificações não lidas.", entrega: 6, depende: "perfis" },
];
// O que era só arquivo (quarto otaku, pets, trocas, clãs, onboarding) saiu da importação (decisão do dono, 2026-11-29).

export const etapaValida = (id: string): id is EtapaId => ETAPAS.some((e) => e.id === id);
