// Segunda cor do cabelo: troca a cor de parte dos cubinhos de qualquer cabelo (pontas, mechas, franja, metade ou raiz) na hora de montar
// o boneco, sem mudar o modelo guardado. Puro (sem three). docs/plano-quarto-otaku-2.md
import { comprimirVoxels, expandirVoxels, type Parte } from "./modelo";

export const MECHAS = ["pontas", "mechas", "franja", "metade", "raiz"] as const;
export type Mechas = (typeof MECHAS)[number];
export const ROTULO_MECHAS: Record<Mechas, string> = { pontas: "Pontas", mechas: "Mechas", franja: "Franja", metade: "Metade", raiz: "Raiz" };
/** Nome da segunda cor na paleta dos cubinhos (a primeira é "cabelo"). */
export const COR_MECHA = "cabelo2";
/** Cores por parte: a grade guarda até 8. */
const MAX_PALETA = 8;

/** Parte de cabelo com os cubinhos escolhidos na segunda cor. Partes sem cor de cabelo voltam iguais. */
export function tingir(p: Parte, estilo: Mechas): Parte {
  const vox = p.vox;
  if (p.f !== "voxel" || !vox) return p;
  const pal = vox.pal.map((q) => ({ ...q }));
  /** índice da cor do cabelo → índice da mesma, na segunda cor */
  const troca = new Map<number, number>();
  vox.pal.forEach((q, i) => {
    if (q.c !== "cabelo") return;
    if (pal.length < MAX_PALETA) {
      pal.push({ c: COR_MECHA, t: q.t });
      troca.set(i + 1, pal.length);
    } else {
      const igual = pal.findIndex((x) => x.c === COR_MECHA);
      if (igual >= 0) troca.set(i + 1, igual + 1);
    }
  });
  if (!troca.size) return p;
  const [nx, ny, nz] = vox.n;
  const v = expandirVoxels(vox.d, nx * ny * nz);
  if (!v) return p;
  const tx = vox.t, ty = vox.ty ?? vox.t;
  const em = (x: number, y: number, z: number) => x + nx * (z + nz * y);
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++) {
      const mx = p.p[0] + (x + 0.5 - nx / 2) * tx, mz = p.p[2] + (z + 0.5 - nz / 2) * tx;
      const cx = Math.floor(mx / tx + 0.01), cz = Math.floor(mz / tx + 0.01);
      let desde = -1; // começo da mecha (cubinhos seguidos na vertical), de baixo para cima
      for (let y = 0; y < ny; y++) {
        const i = v[em(x, y, z)];
        if (!i) {
          desde = -1;
          continue;
        }
        if (desde < 0) desde = y;
        const novo = troca.get(i);
        if (!novo) continue;
        const my = p.p[1] + (y + 0.5 - ny / 2) * ty;
        const pinta =
          estilo === "pontas" ? my < 0.36 && y - desde < 2 + (Math.abs(cx + cz) % 2)
          : estilo === "mechas" ? Math.abs(cx * 2 + cz) % 5 === 0
          : estilo === "franja" ? mz > 0.19
          : estilo === "metade" ? mx > 0
          : my > 0.38;
        if (pinta) v[em(x, y, z)] = novo;
      }
    }
  return { ...p, vox: { ...vox, pal, d: comprimirVoxels(v) } };
}
