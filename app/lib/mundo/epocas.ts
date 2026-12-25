// Épocas do Quarto Otaku: quando cada coleção fica à venda (dias de Brasília, começo e fim inclusos). Puro.
// Quem comprou fica com o item e usa o ano todo; só a venda abre e fecha. docs/plano-quarto-otaku-2.md.
export const EPOCAS = [
  { id: "natal", nome: "Natal", janelas: () => [["12-01", "01-06"]] },
  { id: "ano-novo", nome: "Ano Novo", janelas: () => [["12-20", "01-15"]] },
  { id: "carnaval", nome: "Carnaval", janelas: (ano: number) => [[somar(pascoa(ano), -57), somar(pascoa(ano), -46)]] },
  { id: "namorados", nome: "Dia dos Namorados", janelas: () => [["02-07", "02-15"], ["06-01", "06-14"]] },
  { id: "sakura", nome: "Festival da Sakura", janelas: () => [["03-20", "04-20"]] },
  { id: "pascoa", nome: "Páscoa", janelas: (ano: number) => [[somar(pascoa(ano), -14), somar(pascoa(ano), 1)]] },
  { id: "orgulho-nerd", nome: "Dia do Orgulho Nerd", janelas: () => [["05-18", "05-31"]] },
  { id: "junina", nome: "Festa Junina", janelas: () => [["06-01", "06-30"]] },
  { id: "tanabata", nome: "Tanabata", janelas: () => [["07-01", "07-15"]] },
  { id: "tsukimi", nome: "Tsukimi", janelas: () => [["09-10", "09-30"]] },
  { id: "criancas", nome: "Dia das Crianças", janelas: () => [["10-05", "10-14"]] },
  { id: "halloween", nome: "Halloween", janelas: () => [["10-15", "11-02"]] },
] as const satisfies readonly { id: string; nome: string; janelas: (ano: number) => string[][] }[];
export type EpocaId = (typeof EPOCAS)[number]["id"];
export const ehEpoca = (x: unknown): x is EpocaId => EPOCAS.some((e) => e.id === x);
export const nomeDaEpoca = (id: string | null) => EPOCAS.find((e) => e.id === id)?.nome ?? "";

/** Domingo de Páscoa (AAAA-MM-DD), conta de Meeus. */
export function pascoa(ano: number): string {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${ano}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
}
function somar(dia: string, n: number): string {
  return new Date(Date.parse(`${dia}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}
export const diaBrasilia = (agora: Date) => new Date(agora.getTime() - 3 * 3_600_000).toISOString().slice(0, 10);

/** Janela aberta da época no dia (início e fim, AAAA-MM-DD), ou null. */
export function janelaAberta(id: EpocaId, agora = new Date()): { inicio: string; fim: string } | null {
  const hoje = diaBrasilia(agora);
  const e = EPOCAS.find((x) => x.id === id)!;
  for (const ano of [Number(hoje.slice(0, 4)) - 1, Number(hoje.slice(0, 4))])
    for (const [de, ate] of e.janelas(ano)) {
      const inicio = de.length === 5 ? `${ano}-${de}` : de;
      let fim = ate.length === 5 ? `${ano}-${ate}` : ate;
      if (fim < inicio) fim = `${ano + 1}${fim.slice(4)}`; // vira o ano (Natal, Ano Novo)
      if (hoje >= inicio && hoje <= fim) return { inicio, fim };
    }
  return null;
}
export const epocasAbertas = (agora = new Date()): EpocaId[] => EPOCAS.map((e) => e.id).filter((id) => janelaAberta(id, agora));
/** "até 06/01" */
export const ateQuando = (id: EpocaId, agora = new Date()): string | null => {
  const j = janelaAberta(id, agora);
  return j ? `até ${j.fim.slice(8)}/${j.fim.slice(5, 7)}` : null;
};
