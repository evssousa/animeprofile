// Catálogo das tarefas agendadas. O horário mora aqui (versionado); o estado mora em cron_jobs.
// Cada tarefa devolve um resumo curto (vai para cron_runs.stats) ou lança erro.
import { varrer } from "~/patrocinado/publicar.server";
import { rodarInstagram, rodarVideos } from "~/social/rotina.server";
import { publishWeeklyAgenda } from "../agenda/agenda.server";
import { syncAnimes } from "../anime/anime.server";
import { avisarEpisodios } from "../anime/listas.server";
import { conferirVideos, rebuildPostVideos } from "../tv/tv.server";
import { exec } from "../db.server";
import { limparAntigas } from "../notificacoes/notificacoes.server";
import { limparVisitas } from "~/visitas/server/limpeza.server";
import { limparMensagens } from "../mensagens/limpeza.server";
import { runRobot } from "../robot/run.server";
import { processarFila } from "../robot/artigos/pedidos.server";
import { processarFilaQuiz } from "../robot/quizzes/pedidos-quiz.server";
import { gravarRetrato, ultimaSemanaCompleta } from "../admin/metricas.server";
import { publicarAgendados } from "../admin/posts-edit.server";
import { diaBrasilia } from "~/visitas/core/dia";
import { entregarConquistas, limparEventosAntigos } from "../perfil/entrega-conquistas.server";
import { anonimizarVencidas } from "../perfil/privacidade.server";
import { enviarLoteAviso } from "../auth/aviso-contas.server";
import { avisarSequenciasEmRisco } from "../mundo/marcos.server";
import { enviarResumoSemanal, enviarRiscoPorEmail } from "../social/email-social.server";

export type JobStats = Record<string, unknown>;
export type Job = {
  name: string;
  /** Cron de 5 campos, no horário de Brasília. */
  schedule: string;
  /** Tempo máximo esperado; depois disso a trava vence e a tarefa pode rodar de novo. */
  leaseMinutes: number;
  run: () => Promise<JobStats>;
};

export const JOBS: Job[] = [
  {
    name: "limpeza",
    schedule: "30 4 * * *",
    leaseMinutes: 10,
    async run() {
      const old = await exec("DELETE FROM cron_runs WHERE started_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
      const stuck = await exec(
        "UPDATE cron_runs SET status = 'error', finished_at = UTC_TIMESTAMP(3), message = 'não terminou (processo reiniciado?)' WHERE status = 'running' AND started_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY",
      );
      const cands = await exec("DELETE FROM ai_news_candidates WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY AND status NOT IN ('published', 'draft')");
      const usage = await exec("DELETE FROM ai_news_usage WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 60 DAY");
      const visitas = await limparVisitas();
      const mensagens = await limparMensagens();
      const orfas = await exec("DELETE r FROM post_revisions r LEFT JOIN posts p ON p.id = r.post_id WHERE p.id IS NULL");
      const sessoes = await exec("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP(3)");
      const tentativas = await exec("DELETE FROM login_attempts WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
      const tokens = await exec("DELETE FROM auth_tokens WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY");
      const avisos = await limparAntigas();
      const pedidosCadastro = await exec("DELETE FROM signup_requests WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 48 HOUR");
      await exec("UPDATE users SET signup_ip_hash = NULL WHERE signup_ip_hash IS NOT NULL AND created_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
      const configAntiga = await exec("DELETE FROM economy_config_log WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 1 YEAR");
      // Missões: eventos de repetição diária (35 dias) e progresso de diárias antigas (180 dias); semanais e únicas ficam.
      const diaCorte = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 10);
      const missoesEventos = await limparEventosAntigos(diaCorte(35));
      const missoesProgresso = await exec("DELETE FROM mission_progress WHERE period_key < ? AND period_key REGEXP '^[0-9]{4}-'", [diaCorte(180)]);
      const runs = await exec("DELETE FROM ai_news_runs WHERE started_at < UTC_TIMESTAMP(3) - INTERVAL 60 DAY");
      return { pedidosCadastroApagados: pedidosCadastro.affected, execucoesApagadas: old.affected, execucoesTravadas: stuck.affected, candidatosApagados: cands.affected, usoApagado: usage.affected, rodadasApagadas: runs.affected, versoesOrfas: orfas.affected, sessoesVencidas: sessoes.affected, tentativasApagadas: tentativas.affected, tokensApagados: tokens.affected, avisosApagados: avisos, historicoConfigApagado: configAntiga.affected, missoesEventosApagados: missoesEventos, missoesProgressoApagado: missoesProgresso.affected, ...mensagens, ...visitas };
    },
  },
  {
    // Excluir a conta: depois dos 7 dias para desistir, anonimiza as contas com o pedido vencido (docs/plano-editar-perfil.md).
    name: "exclusao-contas",
    schedule: "15 5 * * *",
    leaseMinutes: 10,
    run: () => anonimizarVencidas(20),
  },
  {
    // Conquistas: conta o que cada pessoa já fez e entrega as que faltam, com aviso no sino (docs/plano-conquistas.md).
    name: "conquistas",
    schedule: "*/10 * * * *",
    leaseMinutes: 5,
    run: () => entregarConquistas(),
  },
  {
    // Aviso de reabertura aos cadastrados: 20 por vez. Só anda depois do botão em /admin/emails e com o login em "Todos".
    name: "aviso-contas",
    schedule: "*/10 * * * *",
    leaseMinutes: 9,
    run: () => enviarLoteAviso(),
  },
  {
    // Robô de notícias. Minuto 20: não cruza com animes-anilist (:10) nem videos-materias (:40). Com modo "desligado" não faz nada.
    name: "robo-noticias",
    schedule: "20 * * * *",
    leaseMinutes: 15,
    run: () => runRobot({}),
  },
  {
    // Artigos com IA (/admin/artigos-ia) e quizzes com IA (/admin/quizzes): escreve até 2 artigos e 1 quiz da fila. Minuto 50: longe do robô de notícias (:20). Só usa o
    // Gemini se sobrarem 10+ chamadas do dia no modelo (as notícias têm prioridade).
    name: "pedidos-ia",
    schedule: "50 * * * *",
    leaseMinutes: 15,
    async run() {
      const r = await processarFila();
      // Depois dos artigos, até 1 quiz (tela Quizzes), se a cota ainda deixar.
      const q = r.motivo === "cota do Gemini" ? { montados: 0, falhas: 0, motivo: "cota do Gemini" } : await processarFilaQuiz(1);
      return { escritos: r.escritos, falhas: r.falhas, quizzes: q.montados, falhasQuiz: q.falhas, ...(r.motivo ? { motivo: r.motivo } : {}) };
    },
  },
  {
    // Vídeos do YouTube dentro das matérias (Otaku TV) e quais deles saíram do ar. A importação também refaz a tabela.
    name: "videos-materias",
    schedule: "40 */6 * * *",
    leaseMinutes: 5,
    run: async () => ({ ...(await rebuildPostVideos()), ...(await conferirVideos()) }),
  },
  {
    // Agenda de animes da semana: toda segunda às 9h (Brasília). A capa gira a cada semana. Se a matéria já existe, atualiza.
    name: "agenda-semanal",
    schedule: "0 9 * * 1",
    leaseMinutes: 10,
    run: () => publishWeeklyAgenda(),
  },
  {
    // Posts agendados no painel: quando a hora chega, passam a publicados (e o cache das páginas é limpo).
    name: "publicar-agendados",
    schedule: "*/5 * * * *",
    leaseMinutes: 2,
    async run() {
      return { publicados: await publicarAgendados() };
    },
  },
  {
    // Instagram (/admin/instagram): põe na fila as matérias novas e envia no máximo um post por vez. Sem conta, não posta nada.
    name: "instagram",
    schedule: "4,14,24,34,44,54 * * * *",
    leaseMinutes: 8,
    run: () => rodarInstagram(),
  },
  {
    // Vídeos (/admin/videos): escolhe a matéria do dia (se ligado), limpa arquivos velhos e monta o que foi aprovado.
    name: "videos-redes",
    schedule: "12,42 * * * *",
    leaseMinutes: 10,
    run: () => rodarVideos(),
  },
  {
    // Retrato semanal das métricas do painel (/admin/retention): grava a última semana completa. Segunda às 9h30 (Brasília).
    name: "metricas-semanal",
    schedule: "30 9 * * 1",
    leaseMinutes: 5,
    async run() {
      const semana = ultimaSemanaCompleta(diaBrasilia());
      const r = await gravarRetrato(semana);
      return { semana, visitantesDia: r.visitantesDia };
    },
  },
  {
    // Quarto Otaku: às 19h, avisa no sino quem está para perder uma sequência à meia-noite (e por e-mail, quem aceitou).
    name: "lacos-risco",
    schedule: "0 19 * * *",
    leaseMinutes: 5,
    run: async () => ({ ...(await avisarSequenciasEmRisco()), ...(await enviarRiscoPorEmail()) }),
  },
  {
    // Resumo da semana por e-mail para quem aceitou (domingo 18h). Sem SMTP, não faz nada.
    name: "email-social",
    schedule: "0 18 * * 0",
    leaseMinutes: 15,
    run: () => enviarResumoSemanal(),
  },
  {
    // Temporada atual, em alta nesta semana e episódios dos próximos 8 dias, do AniList (gratuito, sem chave).
    name: "animes-anilist",
    schedule: "10 */6 * * *",
    leaseMinutes: 10,
    run: () => syncAnimes(),
  },
  {
    // Aviso no sino de episódio novo de anime seguido (docs/plano-animes-favoritos-seguir.md). Usa os horários que o
    // animes-anilist guarda (sem chamar o AniList). Com o sistema "Favoritar e seguir animes" desligado, não avisa ninguém.
    name: "episodios-seguidos",
    schedule: "5,15,25,35,45,55 * * * *",
    leaseMinutes: 5,
    run: () => avisarEpisodios(),
  },
  {
    // Matérias patrocinadas: publica as pagas e agendadas, tira do ar as vencidas e limpa pedidos antigos.
    name: "patrocinado",
    schedule: "7,37 * * * *",
    leaseMinutes: 10,
    run: async () => {
      await varrer();
      return { ok: true };
    },
  },
];

export const findJob = (name: string) => JOBS.find((j) => j.name === name);
