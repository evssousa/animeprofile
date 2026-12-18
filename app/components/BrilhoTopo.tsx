/**
 * Degradê vermelho no alto à direita, atrás do título das páginas. O PageHeader já traz; páginas com cabeçalho próprio põem este
 * componente no contêiner (que precisa ser `relative`) e deixam o cabeçalho `relative`, para o texto ficar por cima.
 * `noCabecalho`: dentro de um cabeçalho que já está no contêiner; compensa as margens laterais de CONTEINER (lib/layout.ts).
 */
export function BrilhoTopo({ noCabecalho = false }: { noCabecalho?: boolean }) {
  return <div aria-hidden className={`pointer-events-none absolute top-0 h-56 bg-[radial-gradient(620px_260px_at_85%_0%,color-mix(in_oklab,var(--brand)_18%,transparent),transparent_70%)] ${noCabecalho ? "-inset-x-4 sm:-inset-x-8 lg:-inset-x-14" : "inset-x-0"}`} />;
}
