// Minha relação com um @, lida e mudada no navegador (/api/eu/seguir): o perfil é cacheável e não lê a sessão.
import { useCallback, useEffect, useState } from "react";
import type { Relacao } from "~/lib/social/relacoes";
import type { EstadoRelacao } from "~/server/social/seguir.server";

export type Intent = "seguir" | "deixar" | "remover" | "bloquear" | "desbloquear";
export type VinculoVisto = {
  carregado: boolean;
  logado: boolean;
  relacao: Relacao;
  bloqueio: "eu" | "outro" | null;
  estado: EstadoRelacao | null;
  ocupado: boolean;
  aviso: { tom: "ok" | "erro"; texto: string } | null;
  agir: (intent: Intent) => Promise<void>;
};

const PREVIA: Partial<Record<Intent, (r: Relacao, meSegue: boolean) => Relacao>> = {
  seguir: (_r, meSegue) => (meSegue ? "amigos" : "seguindo"),
  deixar: (r) => (r === "amigos" ? "te_segue" : "nenhuma"),
};

/** `username` null = não pergunta nada. `inicial` = relação já conhecida (linhas de lista), sem pergunta ao servidor. */
export function useRelacao(username: string | null, inicial?: Relacao): VinculoVisto {
  const [carregado, setCarregado] = useState(inicial !== undefined);
  const [logado, setLogado] = useState(inicial !== undefined);
  const [relacao, setRelacao] = useState<Relacao>(inicial ?? "nenhuma");
  const [estado, setEstado] = useState<EstadoRelacao | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<VinculoVisto["aviso"]>(null);
  const semPergunta = inicial !== undefined;

  useEffect(() => {
    if (!username || semPergunta) return;
    let vivo = true;
    setEstado(null);
    setRelacao("nenhuma");
    if (!document.documentElement.dataset.logado) {
      setLogado(false);
      setCarregado(true);
      return;
    }
    fetch(`/api/eu/seguir?de=${encodeURIComponent(username)}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { logado: boolean; estado?: EstadoRelacao }) => {
        if (!vivo) return;
        setLogado(j.logado);
        if (j.estado) {
          setEstado(j.estado);
          setRelacao(j.estado.relacao);
        }
        setCarregado(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [username, semPergunta]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  const meSegue = estado?.meSegue ?? (relacao === "te_segue" || relacao === "amigos");
  const agir = useCallback(
    async (intent: Intent) => {
      if (!username) return;
      const antes = relacao;
      setOcupado(true);
      setAviso(null);
      const previa = PREVIA[intent];
      if (previa) setRelacao(previa(antes, meSegue));
      const f = new FormData();
      f.set("intent", intent);
      f.set("para", username);
      const r = await fetch("/api/eu/seguir", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
      const j = (r ? await r.json().catch(() => null) : null) as { ok?: boolean; erro?: string; virouAmigo?: boolean; estado?: EstadoRelacao } | null;
      setOcupado(false);
      if (j?.ok && j.estado) {
        setEstado(j.estado);
        setRelacao(j.estado.relacao);
        if (j.virouAmigo) setAviso({ tom: "ok", texto: "Vocês agora são amigos!" });
      } else {
        setRelacao(antes);
        setAviso({ tom: "erro", texto: j?.erro ?? "Sem conexão. Tente de novo." });
      }
    },
    [username, relacao, meSegue],
  );

  return { carregado, logado, relacao, bloqueio: relacao === "bloqueado" ? (estado?.bloqueio ?? null) : null, estado, ocupado, aviso, agir };
}
