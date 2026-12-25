# Prepara as artes épicas e lendárias para a moldura 3D (app/components/Carta3d.tsx): o personagem recortado sai por cima e pelos lados.
# Uso: python -I recortar.py <pasta dos modelos> <pasta das artes> <pasta de saída> [nome de arte ...]
# Precisa de: pip install onnxruntime numpy pillow. Modelos (publicados nas versões do rembg, código aberto): isnet-anime.onnx e
# isnet-general-use.onnx (reserva, quando o primeiro não acha ninguém).
# Para cada arte saem, em 600x800 e em 300x400 (-w300): <arte>-c.webp (a arte no enquadramento da carta) e <arte>-r.webp (só o personagem).
import glob, os, sys
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

modelos, entrada, saida = sys.argv[1:4]
so = sys.argv[4:]
os.makedirs(saida, exist_ok=True)
guardadas = os.path.join(saida, "_mascaras")  # para refazer só o acabamento sem rodar o modelo de novo
os.makedirs(guardadas, exist_ok=True)
T, W, H = 1024, 600, 800
# Janela da moldura dentro da carta, em pixels de 600x800. Os mesmos números estão no app.css (.carta3d).
LADO, TOPO, BASE, BORDA = 36, 88, 24, 16
# O app.css aumenta o personagem em 5% (a partir de baixo): o corte entra um pouco mais para continuar atrás da moldura.
DENTRO_X, DENTRO_Y = LADO + BORDA + 13, TOPO + BORDA + 32
_s = {}


def sessao(n):
    if n not in _s:
        _s.clear()  # um modelo por vez e sem reserva de memória: roda em computador de 8 GB
        o = ort.SessionOptions()
        o.enable_cpu_mem_arena = o.enable_mem_pattern = False
        _s[n] = ort.InferenceSession(os.path.join(modelos, n), o, providers=["CPUExecutionProvider"])
    return _s[n]


def mascara(im, qual):
    e = T / max(im.size)
    w, h = round(im.width * e), round(im.height * e)
    a = np.zeros((T, T, 3), np.float32)
    x, y = (T - w) // 2, (T - h) // 2
    a[y:y + h, x:x + w] = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    a -= np.array([0.485, 0.456, 0.406] if "anime" in qual else [0.5, 0.5, 0.5], np.float32)
    s = sessao(qual)
    m = s.run(None, {s.get_inputs()[0].name: a.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    m = np.clip(m, 0, 1)[y:y + h, x:x + w]
    m = Image.fromarray((m * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)
    # Tira o halo: aperta a borda um tiquinho e firma o meio-tom.
    return m.filter(ImageFilter.MinFilter(3)).point(lambda v: 0 if v < 50 else 255 if v > 205 else round((v - 50) * 255 / 155))


def distancia(tocando):
    """Distância de cada posição da borda até a mais próxima em que o personagem é cortado pela beirada da arte."""
    p = np.where(tocando)[0]
    i = np.arange(len(tocando))
    return np.full(len(i), 9999.0) if not len(p) else np.abs(i[:, None] - p[None]).min(1).astype(float)


def sair(a):
    """Onde o personagem é cortado pela beirada da arte, ele não sai da moldura (apareceria o corte reto); perto dali, sai aos poucos."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    livre = np.ones((H, W), np.float32)
    for fundo, dist, limite in (
        (DENTRO_X - xx, distancia((a[:, :3] > .3).any(1))[:, None], DENTRO_X),
        (xx - (W - DENTRO_X), distancia((a[:, -3:] > .3).any(1))[:, None], DENTRO_X),
        (DENTRO_Y - yy, distancia((a[:3] > .3).any(0))[None, :], DENTRO_Y),
    ):
        pode = np.minimum(limite, np.maximum(0, dist - 6) * 0.8)
        livre *= np.where(fundo > 0, np.clip((pode - fundo) / 3 + (pode >= limite), 0, 1), 1)
    livre *= np.clip((H - BASE - BORDA - yy) / 1.5, 0, 1)  # embaixo ele fica sempre atrás da moldura
    return a * livre


def salvar(im, base):
    im.save(base + ".webp", quality=86, method=6)
    im.resize((300, 400), Image.LANCZOS).save(base + "-w300.webp", quality=82, method=6)


for f in sorted(glob.glob(os.path.join(entrada, "*"))):
    nome = os.path.splitext(os.path.basename(f))[0]
    if so and nome not in so:
        continue
    im = Image.open(f).convert("RGB")
    qual, pronta = "isnet-anime.onnx", os.path.join(guardadas, nome + ".png")
    if os.path.exists(pronta):
        m = Image.open(pronta)
    else:
        m = mascara(im, qual)
        if np.asarray(m).mean() / 255 < 0.12:
            qual = "isnet-general-use.onnx"
            m = mascara(im, qual)
        m.save(pronta)
    r = W / H
    alto = im.width / im.height < r
    w, h = (im.width, round(im.width / r)) if alto else (round(im.height * r), im.height)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    if alto:  # sobra altura: o topo do personagem fica perto do alto da carta, para a cabeça sair da moldura
        linhas = np.where((np.asarray(m) > 128).mean(1) > 0.03)[0]
        if len(linhas):
            y = int(np.clip(linhas[0] - 0.03 * h, 0, im.height - h))
    caixa = (x, y, x + w, y + h)
    c = im.crop(caixa).resize((W, H), Image.LANCZOS)
    salvar(c, os.path.join(saida, nome + "-c"))
    a = sair(np.asarray(m.crop(caixa).resize((W, H), Image.LANCZOS), np.float32) / 255)
    p = c.copy()
    p.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
    salvar(p, os.path.join(saida, nome + "-r"))
    fora = np.concatenate([a[:TOPO].ravel(), a[TOPO:, :LADO].ravel(), a[TOPO:, W - LADO:].ravel()])
    print(f"{nome} {qual[6:11]} cobre {a.mean():.0%} sai {fora.mean():.0%}", flush=True)
