// A conversa aberta no navegador: consulta periódica (3 s, devagar quando parada, nada com a aba escondida), envio com "Enviando" e
// "Não enviou", mensagens anteriores e marcar como lida. O que ainda não foi enviado nunca se perde enquanto a aba estiver aberta.
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { definirContagem } from "./contagem";
import type { ContextoMensagens } from "./tipos";
import type { MotivoNegado } from "~/server/comentarios/escrita.server";
import type { Citacao, Comeco, Conversa, Mensagem } from "~/lib/mensagens";

export type Pendente = { envio: string; texto: string; resposta: Citacao | null; falhou: string | null };
type Comecando = Extract<Comeco, { pessoa: unknown }>;

const juntar = (a: Mensagem[], b: Mensagem[]) => [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.seq - y.seq);
const passo = (parada: number) => (parada > 300_000 ? 15_000 : parada > 60_000 ? 6_000 : 3_000);

export function useConversa(inicial: Conversa | null, comeco: Comecando | null, ctx: ContextoMensagens) {
  const [conversa, setConversa] = useState(inicial);
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [semRede, setSemRede] = useState(false);
  const [falta, setFalta] = useState<MotivoNegado | null>(ctx.falta);
  const [carregandoAntes, setCarregandoAntes] = useState(false);
  const navigate = useNavigate();
  const atual = useRef(conversa);
  atual.current = conversa;
  const mexeu = useRef(Date.now());
  const cutucar = useRef<() => void>(() => {});
  const id = inicial?.id;

  const ler = useCallback(
    async (conversaId: string) => {
      const f = new FormData();
      f.set("intent", "lida");
      f.set("conversa", conversaId);
      const j = await fetch("/api/mensagens", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
      if (!j?.ok) return;
      definirContagem(j.contagem);
      void ctx.atualizarLista();
    },
    [ctx.atualizarLista],
  );

  useEffect(() => {
    if (!id) return;
    let vivo = true;
    let erros = 0;
    let lendo = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const consultar = async () => {
      clearTimeout(t);
      if (!vivo || lendo || document.visibilityState !== "visible") return;
      lendo = true;
      try {
        const desde = atual.current?.rev ?? 0;
        const r = await fetch(`/api/mensagens?conversa=${id}&desde=${desde}`, { credentials: "same-origin" });
        if (r.status === 404) return void (vivo && navigate("/mensagens", { replace: true }));
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        erros = 0;
        setSemRede(false);
        if (vivo && j.mensagens) {
          const antes = new Set(atual.current?.mensagens.map((m) => m.id));
          const chegou = (j.mensagens as Mensagem[]).some((m) => !antes.has(m.id) && !m.minha);
          setConversa((c) => (c ? { ...c, ...j, mensagens: juntar(c.mensagens, j.mensagens), temAntes: c.temAntes } : c));
          const enviados = new Set((j.mensagens as Mensagem[]).map((m) => m.envio));
          setPendentes((p) => p.filter((x) => !enviados.has(x.envio)));
          if (chegou) {
            mexeu.current = Date.now();
            void ler(id);
          }
        }
      } catch {
        erros++;
        setSemRede(true);
      } finally {
        lendo = false;
        clearTimeout(t);
        if (vivo) t = setTimeout(consultar, erros ? Math.min(30_000, 6_000 * 2 ** (erros - 1)) : passo(Date.now() - mexeu.current));
      }
    };
    cutucar.current = () => void consultar();
    void ler(id);
    t = setTimeout(consultar, 3_000);
    const acordar = () => document.visibilityState === "visible" && void consultar();
    document.addEventListener("visibilitychange", acordar);
    window.addEventListener("online", acordar);
    return () => {
      vivo = false;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", acordar);
      window.removeEventListener("online", acordar);
    };
  }, [id, ler, navigate]);

  const mandar = useCallback(
    async (p: Pendente) => {
      mexeu.current = Date.now();
      const f = new FormData();
      f.set("intent", "enviar");
      if (atual.current) f.set("conversa", atual.current.id);
      else if (comeco?.pessoa.username) f.set("para", comeco.pessoa.username);
      f.set("texto", p.texto);
      f.set("envio", p.envio);
      if (p.resposta) f.set("responde", p.resposta.id);
      const j = await fetch("/api/mensagens", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
      if (!j?.ok) {
        if (j?.motivo) setFalta(j.motivo);
        setPendentes((l) => l.map((x) => (x.envio === p.envio ? { ...x, falhou: j?.erro ?? "Sem conexão." } : x)));
        return;
      }
      void ctx.atualizarLista();
      // Primeira mensagem: a conversa acabou de nascer e ganha o endereço dela.
      if (!atual.current) return void navigate(`/mensagens/${j.conversa}`, { replace: true });
      cutucar.current();
    },
    [comeco, ctx.atualizarLista, navigate],
  );

  const enviar = (texto: string, resposta: Citacao | null) => {
    const p: Pendente = { envio: crypto.randomUUID(), texto, resposta, falhou: null };
    setPendentes((l) => [...l, p]);
    void mandar(p);
  };
  const tentarDeNovo = (p: Pendente) => {
    setPendentes((l) => l.map((x) => (x.envio === p.envio ? { ...x, falhou: null } : x)));
    void mandar(p);
  };
  const descartar = (envio: string) => setPendentes((l) => l.filter((x) => x.envio !== envio));

  const verAntes = async () => {
    const c = atual.current;
    if (!c?.mensagens.length) return;
    setCarregandoAntes(true);
    const j = await fetch(`/api/mensagens?conversa=${c.id}&antes=${c.mensagens[0]!.seq}`, { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
    setCarregandoAntes(false);
    if (j?.ok) setConversa((x) => (x ? { ...x, mensagens: juntar(j.mensagens, x.mensagens), temAntes: j.temAntes } : x));
  };

  return { conversa, pendentes, semRede, falta, carregandoAntes, enviar, tentarDeNovo, descartar, verAntes, digitando: () => void (mexeu.current = Date.now()) };
}
