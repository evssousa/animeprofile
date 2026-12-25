// Artes com o personagem recortado para a moldura 3D (Carta3d.tsx). Os arquivos ficam na mídia do servidor, fora do git, feitos por
// scripts/figurinhas/recortar.py. Arte nova: rodar o script, conferir o recorte, enviar para a pasta e pôr o código (nome do arquivo) aqui.
// O navegador guarda por um ano: para trocar um recorte, criar uma pasta nova (3d-2) com todos.
const PASTA = "/media/figurinhas/3d-1";
const COM_RECORTE = new Set(
  `
  0015f8c694218dbc20132c3c 04c17cb230a315f6e0a90ba5 05e00e61daea3f5b5a113704 0733b4ebb2d279ca6b240009 097131d05b735851563517b1
  0ad3495aea2c162cb8c016be 1b6cfaf26df38c7f3ce732c9 20bb2f4df0d31c80aa2a4ccb 20d62d49cebaf43583ad0925 267c4086b0e93b7f6b20acef
  273e89b4537f6e7fd2b87820 2b3ae6785b1d8ec3b8c5f1ac 2cc2feb2cf561379efccce81 337a91260746d46abae990dd 33d442c14cf24442d84fdb24
  3a8aa83a023aa131aaf260bf 3c8f17c69a7fdbf8e17bd7d6 4161b1752544dbe82bdbfdc1 424dfdaa0469b3de26587655 4561d4faf493102d0afd2fbc
  5429f3104a7a4428062930c0 63ae857c228cc001f1e1cef1 66abda87edb0c51684c90379 670f5c3a2c2df08df27d94f5 68552fae5497f73ed864d76c
  819eda242a9fcc031f3058ba 88a955501039976062c2f466 92a229a103bc61ea8b947be8 94c47ac214fd24087e939f72 9b117ac02977514cf255fc46
  9d20dcc3ff757f0e8b204bfe 9fc3a80f8a6cfd23713aeb10 a471623957f096bebcd4c8e3 a8d2b008cbe3b420eebe5e0b a9e33879261cdfe7d648d53f
  bfca79e21f3b325bb301d2d0 c3c607cdbcc43038748b239b c3e64dab8eae55b042df0d00 c82421edff62713fd1e036e3 d69af07126c386a14bf4a84f
  dd9567125793e783679e61ca e29528343ad125f863950ee7 e476944c246b7439d3f8bee2 e6634629f84fe9787b702af2 e8c2a7cae0e6fbfdf3f6788c
  f13e50eb0fbbadddc44d29ef f31b924e09058f74a4a6ef77 f44b9da153dba03cbf11b31e f50859633ae9d6b6a8860d44 fe529eb0a8893f23a6b3c5a8
  ffc20f6f7c3353bfef85d5b5
`.trim().split(/\s+/),
);

export function arte3d(src: string | null, pequena = false): { fundo: string; personagem: string } | null {
  const h = src?.match(/([a-f0-9]{24})(?:-w\d+)?\.\w+$/)?.[1];
  if (!h || !COM_RECORTE.has(h)) return null;
  const fim = pequena ? "-w300.webp" : ".webp";
  return { fundo: `${PASTA}/${h}-c${fim}`, personagem: `${PASTA}/${h}-r${fim}` };
}
