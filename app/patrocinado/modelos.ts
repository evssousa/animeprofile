// Modelos de resposta para os e-mails que chegam pedindo publicação ou divulgação (painel → /admin/patrocinado) [SITE].
// O dono copia, troca o [nome] e responde. Para quem vai seguir, depois é "Novo pedido": o link pessoal sai por e-mail.
// Os valores vêm da tabela de preços do painel.
import { RESPOSTA_DIAS_UTEIS, ROTA_TERMOS, SITE_NOME } from "./config";
import { aPartirDe as menorPreco, formatarReais, type TabelaPrecos } from "./precos";

export interface Modelo {
  id: string;
  titulo: string;
  quando: string;
  assunto: string;
  texto: string;
}

/** `pedir` = endereço do pedido pelo site, quando ele está aberto; sem ele, o modelo pede para responder o e-mail. */
export function modelosDeResposta(siteUrl: string, precos: TabelaPrecos, pedir?: string, midiaKit?: string, meios = "Pix ou cartão"): Modelo[] {
  const comecar = pedir ? `peça o seu link pessoal com nome e e-mail: ${pedir}` : "responda este e-mail que mandamos o seu link pessoal";
  const aPartirDe = formatarReais(menorPreco(precos));
  const { pequena, maior } = precos.pacotes;
  const termos = `${siteUrl}${ROTA_TERMOS}`;
  const assinatura = `Abraço,\nEquipe ${SITE_NOME}\n${siteUrl.replace("https://", "")}`;
  const tabela = `• Matéria pequena: ${formatarReais(pequena)}\n• Matéria maior: ${formatarReais(maior)}`;
  return [
    {
      id: "publicar",
      titulo: "Quer publicar uma matéria ou divulgar algo",
      quando: "Empresa, loja, evento ou agência pedindo para publicar um texto ou uma divulgação.",
      assunto: `Sua matéria no ${SITE_NOME} a partir de ${aPartirDe}`,
      texto: `Olá, [nome]! Obrigado pelo contato. Dá para publicar, sim, e estamos com preço de lançamento:

${tabela}

Todas ficam 6 meses no ar, com link para você e o selo "Publicidade". Você só paga depois que o texto for aprovado, por ${meios}: se não aprovarmos, não custa nada.

Para começar, ${comecar}. É por ele que você envia o texto e as imagens. A revisão sai em até ${RESPOSTA_DIAS_UTEIS} dias úteis. As regras estão aqui: ${termos}

${assinatura}`,
    },
    {
      id: "criador",
      titulo: "Criador independente (mangá, webtoon, canal, arte)",
      quando: "Quem faz a própria obra e quer divulgar. Também serve para o primeiro contato partindo de você.",
      assunto: `Seu trabalho no ${SITE_NOME}`,
      texto: `Olá, [nome]! Vi o [trabalho] e quero contar que o ${SITE_NOME} tem um espaço pago para criadores apresentarem o que fazem.

Por ${formatarReais(pequena)} (preço de lançamento), você ganha uma matéria com o seu texto, imagens e link, por 6 meses, com o selo "Publicidade". A nossa redação revisa e você só paga se for aprovada.

Se quiser, ${comecar}. As regras estão aqui: ${termos}

${assinatura}`,
    },
    {
      id: "release",
      titulo: "Release de estúdio ou distribuidora",
      quando: "Assessoria mandando release e perguntando se vamos publicar.",
      assunto: `Re: release para o ${SITE_NOME}`,
      texto: `Olá, [nome]! Obrigado por lembrar do ${SITE_NOME}.

Os releases que recebemos passam pela nossa pauta: quando o assunto tem interesse para o nosso público, ele pode virar notícia, escrita pela redação, sem custo e sem garantia de publicação, de data ou de opinião.

Se vocês precisarem de publicação garantida, no texto e na data que escolherem, temos a matéria patrocinada, a partir de ${aPartirDe} no preço de lançamento, com o selo "Publicidade". Detalhes: ${termos}

${assinatura}`,
    },
    {
      id: "links",
      titulo: "Troca de links ou guest post",
      quando: "Pedidos de \"artigo convidado\", link dofollow, troca de links ou SEO.",
      assunto: `Re: parceria de conteúdo com o ${SITE_NOME}`,
      texto: `Olá, [nome]! Obrigado pelo contato.

Não fazemos troca de links nem vendemos links "dofollow": todo conteúdo pago no ${SITE_NOME} sai marcado como "Publicidade" e os links levam a marcação de patrocinados que o Google exige.

Se ainda fizer sentido para vocês, a matéria patrocinada começa em ${aPartirDe} (preço de lançamento) e fica 6 meses no ar. As regras estão aqui: ${termos}

${assinatura}`,
    },
    {
      id: "nota",
      titulo: "Pedido de nota, ranking ou Top 10",
      quando: "Querendo review, nota, lugar em lista ou destaque editorial pago.",
      assunto: `Re: ${SITE_NOME}`,
      texto: `Olá, [nome]! Obrigado pelo contato.

Notas, rankings e listas do ${SITE_NOME} são editoriais e não estão à venda, nem em parte: é isso que dá valor ao que publicamos. Vocês podem enviar material de imprensa; a redação avalia e, se entrar na pauta, publica sem custo e sem garantia de data ou de opinião.

Para divulgar com garantia de publicação, existe a matéria patrocinada, marcada como "Publicidade", a partir de ${aPartirDe}: ${termos}

${assinatura}`,
    },
    {
      id: "novopreco",
      titulo: "Voltar a quem achou caro",
      quando: "Quem já pediu informação, achou o valor alto e não seguiu.",
      assunto: `Preço de lançamento para publicar no ${SITE_NOME}`,
      texto: `Olá, [nome]! Conversamos há pouco sobre publicar no ${SITE_NOME}. Estamos com preço de lançamento:

${tabela}

Continuam incluídos 6 meses no ar, e o pagamento só acontece depois da aprovação. Se quiser seguir, ${comecar}.

${assinatura}`,
    },
    {
      id: "midia",
      titulo: "Mídia kit, banner ou parceria",
      quando: "Agência ou marca perguntando por anúncios, banners, patrocínio de seção ou números de audiência.",
      assunto: `Publicidade no ${SITE_NOME}`,
      texto: `Olá, [nome]! Obrigado pelo contato.

Hoje o formato aberto para contratação direta é a matéria patrocinada (preço de lançamento a partir de ${aPartirDe}, com selo "Publicidade", links patrocinados e revisão em até ${RESPOSTA_DIAS_UTEIS} dias úteis). Os formatos e as regras estão em ${siteUrl}/anuncie${midiaKit ? `\nOs números e o público estão no mídia kit: ${midiaKit}` : ""}

${assinatura}`,
    },
    {
      id: "recusa",
      titulo: "Assunto que não aceitamos",
      quando: "Apostas, cassino, cripto com promessa de ganho, remédios, conteúdo adulto, outros sites de notícia, pirataria.",
      assunto: `Re: divulgação no ${SITE_NOME}`,
      texto: `Olá, [nome]! Obrigado pelo interesse no ${SITE_NOME}.

Infelizmente não publicamos esse tipo de conteúdo, nem como publicidade: por política do site, não aceitamos apostas e cassino, criptomoedas ou investimentos com promessa de ganho, remédios e tratamentos, conteúdo adulto, divulgação de outros sites de notícia, pirataria ou produtos ilegais. A lista completa está aqui: ${termos}

${assinatura}`,
    },
  ];
}

// ───────────── Versão formatada (colar no Zoho) ─────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const COR = "#a32b22";
const linkar = (s: string) =>
  esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:)])/g, `<a href="$1" style="color:${COR};font-weight:bold;text-decoration:underline">$1</a>`);

/** Assinatura com a logo (também para cadastrar uma vez nas configurações do e-mail). */
export function assinaturaHtml(siteUrl: string, email: string) {
  const dominio = siteUrl.replace("https://", "");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:18px;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif">
<tr>
<td style="padding:0 14px 0 0;vertical-align:middle"><a href="${siteUrl}"><img src="${siteUrl}/logo-192.png" width="48" height="48" alt="${SITE_NOME}" style="display:block;border:0;border-radius:8px"></a></td>
<td style="padding:2px 0 2px 14px;border-left:3px solid #c2352b;vertical-align:middle">
<div style="font-size:15px;font-weight:bold;color:#1a1314">Equipe ${SITE_NOME}</div>
<div style="font-size:13px;color:#5f5354">Anime, mangá e cultura otaku · <a href="${siteUrl}" style="color:${COR};text-decoration:none">${dominio}</a></div>
<div style="font-size:13px;color:#5f5354"><a href="mailto:${email}" style="color:#5f5354;text-decoration:none">${email}</a> · <a href="${siteUrl}/anuncie" style="color:${COR};text-decoration:none">Anuncie</a></div>
<div style="font-size:11px;color:#8a7d7e;margin-top:2px">${SITE_NOME} faz parte da Rede Kest</div>
</td>
</tr>
</table>`;
}

/** Texto do modelo → HTML para colar no e-mail: parágrafos, links clicáveis e a assinatura com logo no lugar da em texto. */
export function modeloHtml(texto: string, siteUrl: string, email: string) {
  const partes = texto.split(/\n\s*\n/);
  const corpo = partes[partes.length - 1].startsWith("Abraço,") ? partes.slice(0, -1) : partes;
  const ps = corpo.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1a1314">${linkar(p).replace(/\n/g, "<br>")}</p>`).join("\n");
  return `<div style="font-family:Arial,Helvetica,sans-serif">${ps}\n<p style="margin:0;font-size:15px;color:#1a1314">Abraço,</p>\n${assinaturaHtml(siteUrl, email)}</div>`;
}

/** Texto pronto de um pedido, já com a assinatura: formatado (logo) e simples, para colar no e-mail. */
export function comAssinatura(texto: string, siteUrl: string, email: string) {
  return { html: modeloHtml(texto, siteUrl, email), simples: `${texto}\n\nAbraço,\nEquipe ${SITE_NOME}\n${siteUrl.replace("https://", "")}` };
}
