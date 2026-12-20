// DO SITE: regras puras da fonte de trailers (ver steam.server.ts).
/** Dias que um trailer ou arte baixado fica no disco. */
export const CACHE_DIAS = 7;

/** O que foi baixado em `baixadoEm` (ms) ainda vale em `agora`? */
export const cacheValido = (baixadoEm: number | undefined, agora: number) => !!baixadoEm && agora - baixadoEm < CACHE_DIAS * 86400_000;
