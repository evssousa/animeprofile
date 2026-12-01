// Geometria de cada forma do modelo (caixa arredondada, cápsula, perfil girado, desenho extrudado...). Só no navegador
// (importado apenas pelos componentes 3D, que entram por lazy). docs/plano-quarto-otaku.md, "O formato JSON".
import { BoxGeometry, BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, PlaneGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Desenho, Parte } from "~/lib/mundo/modelo";

type V = [number, number];

function bezier(a: V, c1: V, c2: V, b: V, n = 10): V[] {
  const out: V[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]);
  }
  return out;
}

function arco(cx: number, cy: number, r: number, de: number, ate: number, n = 16): V[] {
  const out: V[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((de + ((ate - de) * i) / n) * Math.PI) / 180;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/** Contorno com cantos arredondados (polígono convexo dado no sentido anti-horário). */
function arredondar(pts: V[], raio: number, n = 6): V[] {
  const out: V[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const b = pts[i];
    const c = pts[(i + 1) % pts.length];
    const da = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const dc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(raio, da / 2, dc / 2);
    const p1: V = [b[0] + ((a[0] - b[0]) * r) / da, b[1] + ((a[1] - b[1]) * r) / da];
    const p2: V = [b[0] + ((c[0] - b[0]) * r) / dc, b[1] + ((c[1] - b[1]) * r) / dc];
    out.push(p1);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * b[1] + t * t * p2[1]]);
    }
    out.push(p2);
  }
  return out;
}

const DESENHOS: Record<Desenho, () => V[]> = {
  estrela: () => {
    const pts: V[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.24;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return arredondar(pts, 0.05, 4);
  },
  coracao: () => {
    const a: V = [0, -0.5];
    return [a, ...bezier(a, [0.55, -0.05], [0.6, 0.45], [0.27, 0.45]), ...bezier([0.27, 0.45], [0.12, 0.45], [0.02, 0.35], [0, 0.25]), ...bezier([0, 0.25], [-0.02, 0.35], [-0.12, 0.45], [-0.27, 0.45]), ...bezier([-0.27, 0.45], [-0.6, 0.45], [-0.55, -0.05], a).slice(0, -1)];
  },
  gota: () => {
    const a: V = [0, 0.5];
    return [a, ...bezier(a, [-0.15, 0.25], [-0.45, 0.0], [-0.38, -0.25]), ...arco(0, -0.18, 0.38, 190, 350).slice(1), ...bezier([0.38, -0.25], [0.45, 0], [0.15, 0.25], a).slice(0, -1)];
  },
  lua: () => {
    // crescente: arco de fora (40° a 320°, pela esquerda) e arco de dentro de volta; pontas arredondadas
    const fora = arco(0, 0, 0.5, 40, 320, 28);
    const c = 0.2;
    const e: V = [0.5 * Math.cos((40 * Math.PI) / 180), 0.5 * Math.sin((40 * Math.PI) / 180)];
    const r = Math.hypot(e[0] - c, e[1]);
    const a = (Math.atan2(e[1], e[0] - c) * 180) / Math.PI;
    const dentro = arco(c, 0, r, 360 - a, a, 22).slice(1, -1);
    return arredondar([...fora, ...dentro], 0.05, 4);
  },
  nuvem: () => {
    const circulos: [number, number, number][] = [[-0.3, -0.06, 0.2], [-0.12, 0.08, 0.26], [0.13, 0.1, 0.24], [0.32, -0.04, 0.19], [0, -0.1, 0.24], [-0.2, -0.14, 0.17], [0.2, -0.13, 0.17]];
    const pts: V[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      let melhor = 0;
      for (const [cx, cy, r] of circulos) {
        const b = cx * dx + cy * dy;
        const disc = b * b - (cx * cx + cy * cy - r * r);
        if (disc >= 0) melhor = Math.max(melhor, b + Math.sqrt(disc));
      }
      pts.push([dx * melhor, dy * melhor]);
    }
    return pts;
  },
  folha: () => {
    const a: V = [0, -0.5];
    const b: V = [0, 0.5];
    return [a, ...bezier(a, [0.45, -0.3], [0.4, 0.25], b), ...bezier(b, [-0.4, 0.25], [-0.45, -0.3], a).slice(0, -1)];
  },
  onigiri: () => arredondar([[-0.5, -0.4], [0.5, -0.4], [0, 0.5]], 0.22, 10),
  petala: () => {
    const a: V = [0, -0.5];
    return [a, ...bezier(a, [0.35, -0.3], [0.45, 0.2], [0.2, 0.5]), [0.1, 0.44], [0, 0.36], [-0.1, 0.44], [-0.2, 0.5], ...bezier([-0.2, 0.5], [-0.45, 0.2], [-0.35, -0.3], a).slice(0, -1)];
  },
  raio: () => arredondar([[-0.1, 0.5], [0.3, 0.5], [0.08, 0.08], [0.32, 0.08], [-0.2, -0.5], [-0.02, -0.06], [-0.28, -0.06]].reverse() as V[], 0.03, 3).reverse(),
};

const cacheDesenho = new Map<Desenho, V[]>();

/** Contorno do desenho normalizado para caber em [-0.5, 0.5] nos dois eixos. */
export function contornoDesenho(d: Desenho): V[] {
  const c = cacheDesenho.get(d);
  if (c) return c;
  const pts = DESENHOS[d]();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const norm = pts.map(([x, y]) => [(x - x0) / (x1 - x0) - 0.5, (y - y0) / (y1 - y0) - 0.5] as V);
  // ExtrudeGeometry quer o contorno no sentido anti-horário
  let area = 0;
  for (let i = 0; i < norm.length; i++) {
    const [ax, ay] = norm[i];
    const [bx, by] = norm[(i + 1) % norm.length];
    area += ax * by - bx * ay;
  }
  const final = area < 0 ? norm.reverse() : norm;
  cacheDesenho.set(d, final);
  return final;
}

/** Cilindro com bordas arredondadas, por giro de um perfil (raio, altura reais). */
function cilindroArredondado(raio: number, altura: number, rr: number, seg = 24): BufferGeometry {
  const r = Math.min(rr, raio, altura / 2);
  const h = altura / 2;
  const pts: Vector2[] = [new Vector2(0, -h)];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * (Math.PI / 2);
    pts.push(new Vector2(raio - r + r * Math.cos(a), -h + r + r * Math.sin(a)));
  }
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push(new Vector2(raio - r + r * Math.cos(a), h - r + r * Math.sin(a)));
  }
  pts.push(new Vector2(0, h));
  return new LatheGeometry(pts, seg);
}

/** Cunha (prisma triangular) dentro da caixa s: fundo e face de trás (−z) inteiros, rampa da aresta de cima de trás até a
 * aresta de baixo da frente. Normais planas (visual de bloco). */
function cunha(sx: number, sy: number, sz: number): BufferGeometry {
  const x = sx / 2, y = sy / 2, z = sz / 2;
  const A = [-x, -y, -z], B = [x, -y, -z], C = [x, -y, z], D = [-x, -y, z], E = [-x, y, -z], F = [x, y, -z];
  const tris = [A, B, C, A, C, D, A, E, F, A, F, B, E, D, C, E, C, F, A, D, E, B, F, C];
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

/** Faces planas (cada triângulo com a própria normal): cilindro e cone de poucos lados viram blocos. */
function facetado(g: BufferGeometry): BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g;
  s.deleteAttribute("normal");
  s.computeVertexNormals();
  return s;
}

/** Geometria da parte em coordenadas locais (sem posição nem giro; o tamanho já aplicado). */
export function geometriaDaParte(p: Parte, detalhe = 1): BufferGeometry {
  const [sx, sy, sz] = p.s;
  const q = (n: number) => Math.max(3, Math.round(n * detalhe));
  switch (p.f) {
    case "caixa": {
      const rr = Math.min(p.rr ?? 0, Math.min(sx, sy, sz) / 2 - 1e-4);
      return rr > 0.002 ? new RoundedBoxGeometry(sx, sy, sz, q(3), rr) : new BoxGeometry(sx, sy, sz);
    }
    case "esfera": {
      const g = new SphereGeometry(0.5, q(20), q(14));
      g.scale(sx, sy, sz);
      return g;
    }
    case "capsula": {
      const r = Math.min(sx, sz) / 2;
      const g = new CapsuleGeometry(r, Math.max(0, sy - 2 * r), q(5), q(14));
      g.scale(sx / (2 * r), 1, sz / (2 * r));
      if (sy < 2 * r) g.scale(1, sy / (2 * r), 1);
      return g;
    }
    case "cilindro": {
      if (p.n && !p.rr) {
        const g = new CylinderGeometry(0.5, 0.5, 1, p.n);
        g.scale(sx, sy, sz);
        return p.n <= 12 ? facetado(g) : g;
      }
      const g = cilindroArredondado(sx / 2, sy, p.rr ?? 0, q(24));
      g.scale(1, 1, sz / sx);
      return g;
    }
    case "cone": {
      const g = new ConeGeometry(0.5, 1, p.n ?? q(16));
      g.scale(sx, sy, sz);
      return p.n && p.n <= 12 ? facetado(g) : g;
    }
    case "toro": {
      const tubo = Math.min(sz / 2, sx / 4);
      const g = new TorusGeometry(sx / 2 - tubo, tubo, q(8), q(24));
      g.scale(1, sy / sx, 1);
      return g;
    }
    case "perfil": {
      // o giro só fica com as faces para fora com o contorno de baixo para cima; descrito de cima para baixo, inverte
      const pts = p.pts ?? [[0, 0], [0.1, 0.1]];
      const ordem = pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts;
      const g = new LatheGeometry(ordem.map(([r, y]) => new Vector2(Math.max(r, 0.0001), y)), q(20));
      g.scale(sx, sy, sz);
      return g;
    }
    case "forma": {
      const bisel = Math.min(sz * 0.3, Math.min(sx, sy) * 0.08, 0.025);
      const shape = new Shape(contornoDesenho(p.d ?? "estrela").map(([x, y]) => new Vector2(x * (sx - bisel), y * (sy - bisel))));
      const prof = Math.max(sz - 2 * bisel, 0.001);
      const g = new ExtrudeGeometry(shape, { depth: prof, bevelEnabled: bisel > 0.001, bevelThickness: bisel, bevelSize: bisel * 0.5, bevelSegments: 3, curveSegments: 8 });
      g.translate(0, 0, -prof / 2);
      return g;
    }
    case "plano":
      return new PlaneGeometry(sx, sy);
    case "cunha":
      return cunha(sx, sy, sz);
  }
}
