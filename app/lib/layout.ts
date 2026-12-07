// Largura e espaçamento de TODAS as páginas do site (docs/plano-editar-perfil.md). O painel /admin tem a casca dele.
// Texto literal de propósito: o Tailwind lê as classes daqui. Nunca escreva max-w-[1328px] solto numa página (um teste confere).
/** Largura máxima e margens laterais. */
export const CONTEINER = "mx-auto w-full max-w-[1328px] px-4 sm:px-8 lg:px-14";
/** Página comum: espaço em cima e embaixo (o mesmo topo do PageHeader). */
export const PAGINA = `${CONTEINER} pt-8 pb-12 sm:pt-10`;
/** Depois de um PageHeader ou de uma faixa de capa (que já dão o espaço de cima). */
export const PAGINA_SEM_TOPO = `${CONTEINER} pb-12`;
