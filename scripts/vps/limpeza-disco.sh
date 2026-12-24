#!/bin/bash
# Limpeza automática do disco da VPS. Instalado em /usr/local/bin/limpeza-disco; roda a cada 10 minutos (/etc/cron.d/limpeza-disco).
# Com o disco acima de LIMITE%, apaga o cache de montagem do Docker e as imagens de versões antigas que nenhum contêiner usa.
# Nunca mexe em volumes, bancos nem mídia. Durante um deploy espera; se passar de URGENTE%, apaga só o cache.
# Ver o que faria, sem apagar: SIMULAR=1 LIMITE=1 /usr/local/bin/limpeza-disco
set -euo pipefail
LIMITE=${LIMITE:-80}
URGENTE=${URGENTE:-95}
SIMULAR=${SIMULAR:-0}

exec 9>/run/lock/limpeza-disco.lock
flock -n 9 || exit 0

uso() { df -P / | awk 'NR==2 { sub("%", "", $5); print $5 }'; }
diz() { echo "$(date -u +%FT%TZ) $*"; }
faz() { if [ "$SIMULAR" = 1 ]; then echo "  faria: $*"; else timeout 900 "$@" 2>&1 | tail -1; fi; }

antes=$(uso)
[ "$antes" -gt "$LIMITE" ] || exit 0

# O Coolify monta cada deploy dentro de um contêiner "coolify-helper".
if docker ps --format '{{.Image}}' | grep -q coolify-helper; then
  if [ "$antes" -lt "$URGENTE" ]; then diz "disco em $antes%: deploy em curso, fica para a próxima"; exit 0; fi
  diz "disco em $antes% com deploy em curso: só o cache"
  faz docker builder prune -af
else
  diz "disco em $antes%: limpando"
  faz docker builder prune -af
  faz docker image prune -af
fi
diz "disco foi de $antes% para $(uso)%"
