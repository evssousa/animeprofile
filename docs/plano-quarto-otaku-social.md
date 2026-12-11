# Plano: Quarto Otaku social (hub, perfil e interações estilo Buddypoke)

Criado em 2026-12-11 (pedido do dono). Status: **fatias 1 a 4 feitas em 2026-12-11** (atrás do sistema "quarto"); falta o ok do dono e as 4 perguntas.

## Objetivo

O Quarto Otaku vira um dos pilares do site, ao lado de Figurinhas: Figurinhas pega o **colecionismo**, o Quarto pega a
**customização** e a **interação entre pessoas**. A referência é o Buddypoke do Orkut: o boneco de cada um aparece no perfil
e as pessoas interagem umas com as outras pelos bonecos (abraço, toca aqui, cutucar, dançar...), só que com a cara da cultura
pop e otaku.

O quarto passa a ter três lugares:

1. **Menu "Quarto Otaku" (`/quarto`)**: o hub do dono, com o quarto, o avatar, as interações recebidas e quartos para visitar.
2. **Meu Perfil (`/u/:username`)**: cartão "Quarto Otaku" na Visão geral e aba **Quarto**, onde qualquer visitante vê o boneco no
   quarto e interage com ele.
3. **Visita (`/u/:username/quarto`)** e **vitrine (`/quartos`)**.

## O que já existe (não refazer)

- Editor 3D (`EditorLugar` em modo usuário), provador do avatar (`/quarto/avatar`), quartos-modelo, primeira visita, foto do
  quarto ao salvar (`/quarto/foto`).
- Servidor da entrega 6 (`app/server/mundo/social.server.ts`): `dadosDaVisita`, curtir/descurtir, denunciar, visibilidade,
  vitrine (`listarVitrine`, `maisQuartos`), `resumoSocial`, moderação. Migration 026. **Sem telas públicas ainda.**
- Boneco animado por código (`app/lib/mundo/animacoes.ts`: parado, andar, sentar, deitar, acenar).
- Notificações (`notificar`), missões (`EVENTOS` em `app/lib/missoes/eventos.ts`), sistemas com portão (`portaoSistema("quarto")`).

## Decisões (recomendadas; o dono pode trocar depois)

- **Abertura:** tudo atrás do sistema **Quarto Otaku** (`portaoSistema(request, "quarto")`), igual a Figurinhas: o admin testa
  em "Para mim" e abre para todos quando quiser. `VISITAS_ABERTAS` deixa de ser usado (o portão do sistema faz o papel).
- **Interações (8 no começo):** Dar oi, Abraço, Toca aqui, Cutucar, Dançar juntos, Coração, Reverência (arigatô) e Pose de
  batalha. Cada uma tem a animação dos dois bonecos, uma onomatopeia em balão de mangá ("POKE!", "YAY!", "DOKI DOKI") e um
  verbo para o aviso ("Ana te deu um abraço").
- **Sem texto livre** nas interações (nada para moderar). O mural de recados fica para depois.
- **Como funciona (estilo Buddypoke):** no perfil ou na visita, o visitante escolhe a interação; abre a cena 3D com o boneco
  **dele** e o do **dono**, a animação toca e a interação é enviada. O dono recebe um aviso no sino e vê a lista no hub, com
  "Ver" (repete a cena) e "Retribuir" (manda a mesma de volta).
- **Regras:** só conta ativa com @; não interage consigo; até **30 interações por dia** enviadas e até **3 por dia para a mesma
  pessoa**. Visitante sem conta vê o botão e é levado ao login.
- **Recompensa:** nenhuma moeda agora (evita farm). Missão nova "Interaja com N pessoas" via evento `interacao` (ref por pessoa
  e dia), na fatia 4.
- **Cache do perfil:** `/u/:username` continua cacheável. O cartão do quarto usa só dados públicos do dono (foto do quarto,
  curtidas, boneco); o boneco de quem vê e o "você curtiu" vêm do navegador (`/api/eu/quarto`), como a coleção em Figurinhas.
- **3D sob demanda:** perfil e hub mostram a **foto** do quarto e o rosto do boneco; o three.js só carrega ao abrir a cena
  ou "Entrar no quarto" (lazy), para o perfil continuar leve.
- **Editor muda de endereço:** `/quarto` vira o hub; o editor vai para `/quarto/decorar` (as abas do topo ficam Início,
  Decorar e Avatar).

## Banco: migration 052 (`db/migrations/052_quarto_interacoes.sql`)

```sql
CREATE TABLE IF NOT EXISTS room_interactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  from_user CHAR(36) CHARACTER SET ascii NOT NULL,
  to_user CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(16) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  seen_at DATETIME(3) NULL,
  KEY idx_ri_para (to_user, created_at),
  KEY idx_ri_de (from_user, created_at),
  KEY idx_ri_par (from_user, to_user, created_at),
  CONSTRAINT fk_ri_de FOREIGN KEY (from_user) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ri_para FOREIGN KEY (to_user) REFERENCES users(id) ON DELETE CASCADE
);
```

## Design

Linguagem visual: a mesma de Figurinhas (eyebrow, h1 com gradiente da marca, cartões `CARTAO`), com o **palco escuro** do
quarto (faixa `bg-night` com brilho vermelho) e a foto do quarto como protagonista. Divertido sem poluir: balões de mangá nas
interações, rostinhos dos bonecos como avatares, cores por interação.

### Hub `/quarto`

```
┌ faixa escura (CabecalhoMundo, abas Início · Decorar · Avatar) ───────────────────────────┐
│ QUARTO OTAKU                                                                             │
│ Seu canto. Sua vibe.            [foto grande do quarto, moldura arredondada, rosto do     │
│ texto curto                      boneco num selo, curtidas e peças em pílulas]            │
│ [Decorar meu quarto] [Vestir avatar] [Ver como visitante]                                │
└──────────────────────────────────────────────────────────────────────────────────────────┘
┌ Interações recebidas (novas com ponto) ───────────┐ ┌ Seu quarto ──────────────────┐
│ (rosto) Ana te deu um abraço · há 2 h [Ver][Retribuir] │ curtidas, na semana, peças   │
│ ...                                               │ │ Visibilidade: Todos / Só eu  │
└───────────────────────────────────────────────────┘ │ link do perfil para divulgar │
┌ Quem interagiu com você (rostos) ─────────────────┐ └──────────────────────────────┘
┌ Quartos em alta (grade de cartões com foto) ───── Ver todos → /quartos ┐
┌ Como funciona ┐
```

### Cena da interação (janela)

Janela escura em tela cheia no celular e centrada no computador: palco 3D com os dois bonecos frente a frente sobre um
tablado, a animação tocando, o balão de mangá por cima e os nomes embaixo ("Você → Ana"). Abaixo, a grade das 8 interações
(ícone + nome, cor própria) para escolher outra. Ao tocar uma, ela é enviada e a cena toca; o texto confirma "Abraço enviado
para Ana". No modo "Ver" (interação recebida), a cena toca com quem mandou à esquerda e o botão "Retribuir".

### Meu Perfil

- **Visão geral:** cartão "Quarto Otaku" na coluna da direita, no topo: foto do quarto (ou o tablado com o rosto do boneco, se
  ainda não tem foto), nome "Quarto de Ana", curtidas, e uma fileira de 4 interações rápidas (Oi, Abraço, Toca aqui, Cutucar)
  mais "Mais" e "Visitar quarto". O dono vê "Decorar" e "Interações (N novas)".
- **Aba Quarto:** palco grande com o quarto em 3D (carrega ao abrir a aba), o boneco do dono acenando, e ao lado: curtir,
  interagir (as 8), e "Mais quartos para visitar".

### Visita `/u/:username/quarto` e vitrine `/quartos`

Visita: a mesma aba Quarto em página própria (link para compartilhar), com o cabeçalho do dono. Vitrine: destaques da equipe
+ abas Em alta, Mais curtidos e Novos, cartões com foto, rosto e curtidas.

## Fatias

1. **Dados e regras:** migration 052; `app/lib/mundo/interacoes.ts` (tipos, rótulos, verbos, onomatopeias, limites,
   `conferirEnvio`) com testes; `app/server/mundo/interacoes.server.ts` (enviar com aviso no sino, recebidas, marcar vistas,
   quem interagiu); `/api/eu/quarto` (GET: meu boneco, novas, curtiu o quarto de X; POST: interagir, curtir); animações novas
   em pares (`abracar`, `toca_aqui`, `cutucar`, `cutucado`, `dancar`, `coracao`, `reverencia`, `batalha`) com testes de pose.
2. **Cena e hub:** `CenaInteracao` (3D, lazy) + janela `JanelaInteracao`; hub `/quarto` novo; editor em `/quarto/decorar`;
   abas do `CabecalhoMundo`; prévia do painel acompanhando.
3. **Perfil, visita e vitrine:** cartão e aba Quarto no `/u/:username`; `/u/:username/quarto`; `/quartos`; regex do
   `server-app.js` para as duas rotas novas que leem a sessão.
4. **Missões e acabamento:** evento `interacao` + missão diária; docs; conferência em 390/1366 px, claro e escuro.

## Perguntas ao dono (não bloqueiam)

1. As 8 interações estão boas? Quer trocar alguma por algo mais "anime" (ex.: kamehameha, "senpai notice me", headpat)?
2. Interação deve dar AP/XP a quem manda ou a quem recebe (com teto diário)?
3. Visitante pode andar com o boneco do dono pelo quarto, ou só olhar?
4. Mural de recados (texto livre, com moderação) entra numa próxima etapa?
