// O pacotinho fechado, antes das figurinhas. A pessoa rasga a parte de cima arrastando para o lado (dedo ou mouse); cada toque, ou Enter,
// também rasga um pedaço. O rasgo fica onde parou. Terminou: a tira voa, sai papel picado e `onRasgou` libera as figurinhas.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Rarity } from "~/lib/stickers";
import { menosMovimento, useInclinar } from "~/lib/use-inclinar";
import type { ResultadoPacote } from "~/server/stickers/pacotes.server";
import { DENTES_BAIXO, DENTES_CIMA, PelePacote, type AlbumDoPacote } from "./PelePacote";
import { Simbolo, temaDoAlbum, type TemaPacote } from "./temas";

/** Altura do rasgo, em % do pacote. */
const RASGO = 17;
const LUZ: Record<Rarity, string> = { comum: "255 255 255", raro: "120 225 255", epico: "217 120 255", lendario: "255 205 70" };

/** O rasgo é irregular, como papel: a tira e o corpo usam os mesmos pontos, então casam certinho. */
const ALTOS = [0, 1.1, 0.2, 1.6, 0.5, 1.3, -0.3, 0.9, 0.1, 1.5, 0.4, 1.2, -0.2, 1, 0.3, 1.4, 0];
const rasgo = (volta = false) => {
  const p = ALTOS.map((a, i) => `${((i / (ALTOS.length - 1)) * 100).toFixed(2)}% ${(RASGO + a).toFixed(2)}%`);
  return (volta ? p.reverse() : p).join(",");
};
const CORPO = `polygon(${rasgo()},${DENTES_BAIXO})`;
const TIRA = `polygon(${DENTES_CIMA},${rasgo(true)})`;

function visual(r: ResultadoPacote): { classe: string; faixa: string } {
  if (r.dourado) return { classe: "pacotinho--ouro", faixa: "Pacote dourado" };
  if (r.tipo === "gratis") return { classe: "pacotinho--presente", faixa: "Presente" };
  if (r.tipo.startsWith("rubi")) return { classe: "pacotinho--rubi", faixa: "Especial" };
  return { classe: "", faixa: "Figurinhas" };
}

export function Pacotinho({ r, album, onRasgou }: { r: ResultadoPacote; album?: AlbumDoPacote | null; onRasgou: () => void }) {
  const [rasgado, setRasgado] = useState(false);
  const fora = useInclinar<HTMLButtonElement>(!rasgado);
  const estado = useRef({ at: 0, alvo: 0, lado: 0, ultimoX: 0, inicioX: 0, apertado: false, arrastou: false, vibrou: 0, raf: 0, fim: false });
  const melhor = (["lendario", "epico", "raro", "comum"] as Rarity[]).find((x) => r.figurinhas.some((f) => f.rarity === x)) ?? "comum";
  const { classe, faixa } = visual(r);
  const n = r.figurinhas.length;
  const quantas = n === 1 ? "1 figurinha" : `${n} figurinhas`;

  useEffect(() => {
    const s = estado.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  function animar() {
    const s = estado.current;
    if (s.raf || s.fim) return;
    const quadro = () => {
      s.raf = 0;
      s.at += (s.alvo - s.at) * 0.28;
      if (Math.abs(s.alvo - s.at) < 0.004) s.at = s.alvo;
      fora.current?.style.setProperty("--p", s.at.toFixed(4));
      if (s.at - s.vibrou > 0.09) {
        s.vibrou = s.at;
        navigator.vibrate?.(6);
      }
      if (s.at >= 0.99) {
        s.fim = true;
        navigator.vibrate?.([18, 30, 40]);
        setRasgado(true);
        onRasgou();
      } else if (s.at !== s.alvo) s.raf = requestAnimationFrame(quadro);
    };
    s.raf = requestAnimationFrame(quadro);
  }
  function puxar(quanto: number, lado: number) {
    const s = estado.current;
    if (!s.lado) {
      s.lado = lado;
      if (fora.current) fora.current.dataset.lado = lado > 0 ? "e" : "d";
    }
    s.alvo = Math.min(1, s.alvo + quanto);
    if (s.alvo > 0.86) s.alvo = 1; // o fim solta sozinho
    if (fora.current) fora.current.dataset.rasgando = "";
    animar();
  }
  function desceu(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(estado.current, { apertado: true, arrastou: false, ultimoX: e.clientX, inicioX: e.clientX });
  }
  function moveu(e: PointerEvent<HTMLButtonElement>) {
    const s = estado.current;
    if (!s.apertado || s.fim) return;
    if (!s.arrastou && Math.abs(e.clientX - s.inicioX) < 6) return;
    s.arrastou = true;
    const dx = e.clientX - s.ultimoX;
    s.ultimoX = e.clientX;
    const lado = s.lado || Math.sign(e.clientX - s.inicioX);
    if (dx * lado > 0) puxar((dx * lado) / (e.currentTarget.offsetWidth * 0.85), lado);
  }
  const soltou = () => {
    estado.current.apertado = false;
  };
  function tocou(teclado: boolean) {
    const s = estado.current;
    const arrastou = s.arrastou;
    s.arrastou = false;
    if (teclado || !arrastou) puxar(0.3, 1); // depois de um arraste o navegador também manda um clique: esse não conta
  }

  const doAlbum = album ?? null;
  const pele = <PelePacote album={doAlbum} classe={classe} faixa={faixa} quantas={quantas} dourado={r.dourado} extra={doAlbum && r.tipo === "rubi_album1" ? "Rara+" : undefined} />;
  const recorte = (forma: string) => (
    <span className="absolute inset-0 block" style={{ clipPath: forma }}>
      {pele}
    </span>
  );

  return (
    <button
      ref={fora}
      type="button"
      autoFocus
      onPointerDown={desceu}
      onPointerMove={moveu}
      onPointerUp={soltou}
      onPointerCancel={soltou}
      onClick={(e) => tocou(e.detail === 0)}
      disabled={rasgado}
      aria-label={`Rasgar o pacote com ${quantas}`}
      className={`pacotinho ${rasgado ? "pacotinho--rasgado" : ""}`}
      style={{ "--luz": LUZ[melhor], "--rasgo": `${RASGO}%` } as CSSProperties}
    >
      <span className="pacotinho-corpo inclina">
        {recorte(CORPO)}
        <span className="pacotinho-luz" />
        <span className="pacotinho-tira">
          <span className="pacotinho-tira-inteira">{recorte(TIRA)}</span>
          <span className="pacotinho-tira-solta">{recorte(TIRA)}</span>
        </span>
        <span className="pacotinho-guia">
          <span className="pacotinho-dedo" />
        </span>
      </span>
      {rasgado && !menosMovimento() && <PapelPicado raridade={melhor} tema={doAlbum ? temaDoAlbum(doAlbum.slug) : null} />}
    </button>
  );
}

/** Papel picado que sai do rasgo: mais pedaços quanto mais rara a melhor figurinha. No pacote de álbum voam os símbolos do tema. */
function PapelPicado({ raridade, tema }: { raridade: Rarity; tema: TemaPacote | null }) {
  const n = { comum: 14, raro: 20, epico: 28, lendario: 40 }[raridade];
  return (
    <span aria-hidden className="absolute top-[17%] left-1/2 z-30">
      {Array.from({ length: n }, (_, i) => {
        const giro = ((-170 + (160 * (i + 0.5)) / n) * Math.PI) / 180; // leque para cima
        const longe = 130 + ((i * 53) % 150);
        const estilo = {
          "--x": `${(Math.cos(giro) * longe).toFixed(0)}px`,
          "--y": `${(Math.sin(giro) * longe).toFixed(0)}px`,
          "--g": `${(i * 97) % 720}deg`,
          "--t": `${800 + ((i * 71) % 500)}ms`,
        } as CSSProperties;
        const cor = i % 3 ? "rgb(var(--luz))" : (tema?.tinta ?? "#fff");
        return tema ? (
          <span key={i} className="papel-picado papel-picado--simbolo" style={{ ...estilo, color: cor }}>
            <Simbolo tema={tema} className="size-full" />
          </span>
        ) : (
          <span key={i} className="papel-picado" style={{ ...estilo, background: cor }} />
        );
      })}
    </span>
  );
}
