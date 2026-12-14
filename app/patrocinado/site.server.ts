// Ponte do módulo com o site [SITE]: e-mail, IP, origem, segredo, slug e imagem pública. Os arquivos de núcleo importam
// daqui o que no respawnou vem de ~/lib/...
import { createHash } from "node:crypto";
import sharp from "sharp";
import { slugify } from "~/lib/post-editor";
import { SITE } from "~/lib/site";
import { registrarEmail } from "~/server/auth/emails.server";
import { saveOwnMedia } from "~/server/content/media-import.server";
import { query } from "~/server/db.server";
import { sendMail as enviar } from "~/server/mail.server";

export { clientIp, sameOrigin } from "~/server/http.server";
export { mailConfigured } from "~/server/mail.server";

export const adminConfig = () => ({ secret: process.env.SESSION_SECRET ?? null });

/** Sem `to`, vai para a caixa do site. Nunca lança; o resultado fica no email_log. */
export async function sendMail({ to, replyTo, subject, text, html }: { to?: string; replyTo?: string; subject: string; text: string; html?: string }): Promise<boolean> {
  const destino = to ?? (process.env.MAIL_TO || SITE.email);
  const r = await enviar({ to: destino, replyTo, subject, text, html });
  await registrarEmail(null, destino, "patrocinado", r.ok ? "enviado" : "falhou", r.erro).catch((e) => console.error("[patrocinado] email_log:", (e as Error).message));
  return r.ok;
}

/** Slug livre no site todo (posts.slug é único entre notícias e artigos). */
export async function slugLivre(titulo: string, ignorarId?: string): Promise<string> {
  const base = slugify(titulo) || "publicidade";
  for (let n = 1; n < 100; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [achou] = await query<{ um: number }>("SELECT 1 AS um FROM posts WHERE slug = ? AND id <> ?", [slug, ignorarId ?? ""]);
    if (!achou) return slug;
  }
  return `${base}-${Date.now()}`;
}

/** Imagem aprovada (já em WebP) → /media/patrocinado, com a miniatura de 640 px. */
export async function publicarNoMedia(buf: Buffer): Promise<{ src: string; w: number; h: number }> {
  const { width = 0, height = 0 } = await sharp(buf).metadata();
  const miniatura = await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const chave = createHash("sha1").update(buf).digest("hex").slice(0, 24);
  return { src: await saveOwnMedia("patrocinado", chave, buf, miniatura), w: width, h: height };
}
