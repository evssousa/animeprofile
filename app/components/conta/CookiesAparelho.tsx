// "Cookies neste aparelho": mostra a escolha guardada no navegador (só depois de montar, para o HTML do servidor ser igual para todos)
// e o botão que reabre o painel de cookies. Atualiza sozinho quando a pessoa muda a escolha.
import { useEffect, useState } from "react";
import { CheckCircle2, Lock, XCircle } from "lucide-react";
import { CONSENT_CHANGED_EVENT, GA_MEASUREMENT_ID, OPEN_CONSENT_EVENT, gaIdValido } from "~/analytics/config";
import { lerConsentimento, type Consentimento } from "~/analytics/consent";
import { ADS_ENABLED } from "~/lib/ads";

const TEM_GA = Boolean(gaIdValido(GA_MEASUREMENT_ID));

function Bloco({ nome, estado, aviso }: { nome: string; estado: "sempre" | "ativo" | "desligado" | "indefinido"; aviso?: string }) {
  const Icone = estado === "sempre" ? Lock : estado === "ativo" ? CheckCircle2 : XCircle;
  const texto = estado === "sempre" ? "Sempre ativos" : estado === "ativo" ? "Ativos" : estado === "desligado" ? "Desativados" : "Sem escolha";
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="text-sm font-semibold">{nome}</p>
      <p className={`mt-1 flex items-center gap-1.5 text-sm ${estado === "ativo" ? "text-ok" : "text-ink-soft"}`}>
        <Icone className="size-4 shrink-0" aria-hidden /> {texto}
      </p>
      {aviso && <p className="mt-1 text-xs text-ink-soft">{aviso}</p>}
    </div>
  );
}

export function CookiesAparelho() {
  const [escolha, setEscolha] = useState<Consentimento | null | undefined>(undefined);
  useEffect(() => {
    const ler = () => setEscolha(lerConsentimento().escolha);
    ler();
    window.addEventListener(CONSENT_CHANGED_EVENT, ler);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, ler);
  }, []);
  const existe = TEM_GA || ADS_ENABLED;
  const de = (ativo: boolean | undefined) => (escolha === undefined || escolha === null ? "indefinido" : ativo ? "ativo" : "desligado");
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Bloco nome="Necessários" estado="sempre" aviso="Login e segurança." />
        <Bloco nome="Estatística" estado={de(escolha?.analytics)} aviso={TEM_GA ? undefined : "Não usamos."} />
        <Bloco nome="Anúncios" estado={de(escolha?.ads)} aviso={ADS_ENABLED ? undefined : "Não usamos."} />
      </div>
      {escolha === null && existe && <p className="text-sm text-ink-soft">Nenhuma escolha feita neste aparelho ainda.</p>}
      {existe ? (
        <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))} className="inline-flex h-11 items-center rounded-full border border-line px-4 font-bold hover:bg-sunken">
          Gerenciar cookies
        </button>
      ) : (
        <p className="text-sm text-ink-soft">Agora só usamos os cookies necessários. Se um dia usarmos outros, você escolhe aqui e no aviso do site.</p>
      )}
    </div>
  );
}
