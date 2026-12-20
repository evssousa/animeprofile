// DO SITE: o corpo da matéria em blocos, o formato que os módulos social e vídeo leem. Aqui o corpo é HTML (posts.content_html):
// blocos.server.ts converte.
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "img"; src: string; alt: string; credit?: string }
  | { type: "video"; youtubeId: string; title: string };
