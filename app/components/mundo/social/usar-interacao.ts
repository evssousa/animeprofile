// Mandar uma interação e tocar a cena dos dois bonecos: usado na janela (perfil, início do quarto) e na visita, onde a cena acontece
// no próprio palco. Cuida do laço, das travas por nível e do boneco da outra pessoa.
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import { LIBERA_EM, NIVEIS_LACO, podeUsar, soEntreAmigos, type LacoVisto } from "~/lib/mundo/lacos";
import { buscarBoneco, buscarLaco, pedirQuarto, type BonecoDados } from "./apoio";

export type Pessoa = { nome: string; username: string; boneco: BonecoDados | null };
export const mapaBoneco = (b: BonecoDados) => ({ look: b.look, itens: new Map<number, ItemVestivel>(b.vestiveis.map((v) => [v.id, v])) });

export function useInteracao({ eu, outro, logado, tipoInicial }: { eu: Pessoa | null; outro: Pessoa; logado: boolean; tipoInicial: TipoInteracao }) {
  const [tipo, setTipo] = useState<TipoInteracao>(tipoInicial);
  const [chave, setChave] = useState(0);
  const [estado, setEstado] = useState<{ tipo: "ok" | "erro" | "enviando"; texto: string } | null>(null);
  const [bonecoOutro, setBonecoOutro] = useState<BonecoDados | null>(outro.boneco);
  const [enviadas, setEnviadas] = useState<Set<string>>(new Set());
  const [laco, setLaco] = useState<LacoVisto | null>(null);
  const [subiu, setSubiu] = useState<string | null>(null);
  const [marco, setMarco] = useState<{ dias: number; ap: number } | null>(null);

  const recarregarLaco = useCallback(() => void buscarLaco(outro.username).then((l) => l && setLaco(l)), [outro.username]);
  useEffect(() => {
    if (!logado) return;
    let vivo = true;
    void buscarLaco(outro.username).then((l) => vivo && l && setLaco((atual) => atual ?? l));
    return () => {
      vivo = false;
    };
  }, [logado, outro.username]);
  useEffect(() => {
    if (bonecoOutro) return;
    let vivo = true;
    void buscarBoneco(outro.username).then((b) => vivo && b && setBonecoOutro(b));
    return () => {
      vivo = false;
    };
  }, [outro.username, bonecoOutro]);

  const travada = (t: TipoInteracao) => logado && laco !== null && !podeUsar(t, laco.nivel, laco.amigos);
  /** Por que está travada, em uma palavra (para baixo do ícone). */
  const trava = (t: TipoInteracao) => (laco && !laco.amigos && soEntreAmigos(t) ? "Só amigos" : NIVEIS_LACO[LIBERA_EM[t] ?? 0].nome);

  const enviar = async (t: TipoInteracao) => {
    setEstado({ tipo: "enviando", texto: "Enviando…" });
    const r = await pedirQuarto({ intent: "interagir", para: outro.username, tipo: t });
    if (!r.ok) return setEstado({ tipo: "erro", texto: r.erro });
    if (r.laco) setLaco(r.laco);
    if (r.subiu) setSubiu(r.subiu);
    if (r.marco) setMarco(r.marco);
    setEnviadas((s) => new Set(s).add(t));
    setEstado({ tipo: "ok", texto: `Enviado para ${outro.nome.split(" ")[0]}` });
  };
  /** Toca a cena; com `mandar`, também envia. Travada: só a prévia. */
  const escolher = (t: TipoInteracao, mandar = true) => {
    setTipo(t);
    setChave((c) => c + 1);
    setEstado(null);
    if (travada(t)) {
      const nome = interacaoPorId(t)!.rotulo;
      setEstado({ tipo: "erro", texto: laco && !laco.amigos && soEntreAmigos(t) ? `Só uma prévia: ${nome} é entre amigos. Sigam um ao outro.` : `Só uma prévia: ${nome} libera no nível ${NIVEIS_LACO[LIBERA_EM[t] ?? 0].nome}.` });
      return;
    }
    if (mandar && logado) void enviar(t);
  };

  const meu = useMemo(() => (eu?.boneco ? mapaBoneco(eu.boneco) : null), [eu?.boneco]);
  const dele = useMemo(() => (bonecoOutro ? mapaBoneco(bonecoOutro) : null), [bonecoOutro]);
  return { tipo, it: interacaoPorId(tipo)!, chave, estado, laco, subiu, marco, enviadas, travada, trava, enviar, escolher, recarregarLaco, meu, dele };
}
