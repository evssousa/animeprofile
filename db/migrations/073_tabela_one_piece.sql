-- A tabela de onde assistir deste artigo foi desmanchada ao salvar pelo painel (o editor não conhecia tabela): volta a ser tabela.
UPDATE posts SET content_html = REPLACE(content_html,
  '<p>PlataformaTipo de ConteúdoNetflixSérie de TV (Sagas iniciais e recentes) e FilmesCrunchyrollSérie de TV completa e EspeciaisYouTubeTrechos oficiais e materiais promocionais</p>',
  '<div class="table-wrap"><table><thead><tr><th>Plataforma</th><th>Tipo de conteúdo</th></tr></thead><tbody><tr><td>Netflix</td><td>Série de TV (sagas iniciais e recentes) e filmes</td></tr><tr><td>Crunchyroll</td><td>Série de TV completa e especiais</td></tr><tr><td>YouTube</td><td>Trechos oficiais e materiais promocionais</td></tr></tbody></table></div>')
WHERE slug = 'ordem-para-assistir-one-piece-e-o-erro-de-pular-sagas';
