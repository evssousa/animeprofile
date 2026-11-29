#!/bin/sh
# Gera o pacote de importação a partir do dump do site antigo (docs/plano-contas-fase2.md, passo 1.2).
# Roda NA VPS. Uso: sh gerar-pacote.sh <arquivo .backup> <pasta importacao> [--apagar-dump]
#   <pasta importacao>/origem/<arquivo>    dump pg_dump -Fc do Supabase
#   <pasta importacao>/tabelas.txt         lista tabela/etapa/destino (cópia de scripts/import/tabelas.txt)
# Saída em <pasta importacao>/pacote/: tabelas/<schema.tabela>.jsonl, esquema.jsonl, inventario.tsv,
# tabelas.txt, manifest.json, restore.log. Só imprime contagens (nada de dado pessoal na tela).
set -eu
DUMP="$1"; DIR="$2"; APAGAR="${3:-}"
C=ap-pg-import
P="docker exec $C psql -U postgres -v ON_ERROR_STOP=1 -q"
PI="docker exec -i $C psql -U postgres -v ON_ERROR_STOP=1 -q"  # com stdin (heredocs)

cd "$DIR"
[ -f "origem/$DUMP" ] || { echo "dump não encontrado: origem/$DUMP"; exit 1; }
[ -f tabelas.txt ] || { echo "falta tabelas.txt"; exit 1; }
mkdir -p pacote/tabelas pacote/arquivos
rm -f pacote/tabelas/*.jsonl

docker rm -f $C >/dev/null 2>&1 || true
docker run -d --name $C -e POSTGRES_HOST_AUTH_METHOD=trust -v "$PWD":/work postgres:17-alpine >/dev/null
for i in $(seq 1 60); do docker exec $C pg_isready -U postgres >/dev/null 2>&1 && break; sleep 2; done
sleep 2

# Papéis, esquemas e extensões que o dump do Supabase espera.
$P -c "create database imp"
for r in authenticated anon service_role supabase_admin supabase_auth_admin authenticator; do
  $P -c "create role $r" >/dev/null 2>&1 || true
done
$P -d imp -c "create schema auth; create schema extensions; create extension pg_trgm schema public; create extension pgcrypto schema extensions; create extension \"uuid-ossp\" schema extensions"
docker exec $C sh -c "pg_restore -U postgres --no-owner --no-acl --schema=public --schema=auth -d imp /work/origem/$DUMP > /work/pacote/restore.log 2>&1" || true

N=$($P -d imp -At -c "select count(*) from auth.users")
[ "$N" -gt 0 ] || { echo "RESTAURAÇÃO INCOMPLETA"; exit 1; }
echo "auth.users: $N"

# Inventário: todas as tabelas com o número de linhas.
$PI -d imp -At > pacote/inventario.tsv <<'SQL'
do $$ declare r record; n bigint; begin
create temp table inv(t text, n bigint);
for r in select table_schema s, table_name t from information_schema.tables
         where table_schema in ('public','auth') and table_type='BASE TABLE' loop
  execute format('select count(*) from %I.%I', r.s, r.t) into n;
  insert into inv values (r.s||'.'||r.t, n);
end loop; end $$;
select t || chr(9) || n from inv order by t;
SQL

# Lista de tabelas do pacote (sem comentários).
grep -v '^#' tabelas.txt | grep -v '^$' > pacote/tabelas.txt
LISTA=$(cut -f1 pacote/tabelas.txt | sed "s/.*/'&'/" | paste -sd, -)

# Esquema: colunas + chaves (PK, únicas e estrangeiras) das tabelas do pacote.
$PI -d imp -At > pacote/esquema.jsonl <<SQL
select json_build_object('tipo','coluna','tabela',table_schema||'.'||table_name,'coluna',column_name,
  'posicao',ordinal_position,'data_type',data_type,'udt_name',udt_name,'nullable',is_nullable='YES',
  'default',column_default,'tamanho',character_maximum_length,'precisao',numeric_precision,'escala',numeric_scale)::text
from information_schema.columns where table_schema||'.'||table_name in ($LISTA)
order by table_schema, table_name, ordinal_position;
select json_build_object('tipo','chave','tabela',n.nspname||'.'||c.relname,'nome',k.conname,
  'kind',k.contype,'def',pg_get_constraintdef(k.oid))::text
from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace
where k.contype in ('p','u','f') and n.nspname||'.'||c.relname in ($LISTA)
order by 1;
SQL

# Dados: uma linha JSON por registro. Exceções de minimização (LGPD).
while IFS="$(printf '\t')" read -r T ETAPA DEST; do
  case "$T" in
    auth.users) SEL="select id, email, encrypted_password, email_confirmed_at, created_at, last_sign_in_at, banned_until, deleted_at, is_anonymous, raw_user_meta_data->>'full_name' as meta_nome, raw_user_meta_data->>'avatar_url' as meta_avatar from auth.users" ;;
    auth.identities) SEL="select id, user_id, provider, provider_id, email, created_at, last_sign_in_at from auth.identities" ;;
    public.user_consents)
      COLS=$($P -d imp -At -c "select string_agg(quote_ident(column_name), ', ' order by ordinal_position) from information_schema.columns where table_schema='public' and table_name='user_consents' and column_name not in ('ip','ip_address','user_agent')")
      SEL="select $COLS from public.user_consents" ;;
    # Só as não lidas e sem ligação com recursos que saíram (feed, fórum, comunidades).
    public.notifications) SEL="select id, user_id, actor_id, type, post_id, read_at, created_at, message from public.notifications where read_at is null and feed_post_id is null and forum_thread_id is null and forum_post_id is null and community_id is null and community_topic_id is null and community_reply_id is null and community_poll_id is null and community_testimonial_id is null and community_invite_id is null" ;;
    *) SEL="select * from $T" ;;
  esac
  $P -d imp -At -c "select row_to_json(t)::text from ($SEL) t" -o "/work/pacote/tabelas/$T.jsonl"
done < pacote/tabelas.txt

SHA=$(sha256sum "origem/$DUMP" | cut -d' ' -f1)
printf '{"versao":1,"dump":"%s","dump_sha256":"%s","dump_data":"2026-11-15","gerado_em":"%s"}\n' \
  "$DUMP" "$SHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > pacote/manifest.json

docker rm -f $C >/dev/null
[ "$APAGAR" = "--apagar-dump" ] && rm -f "origem/$DUMP"

echo "tabelas no pacote: $(ls pacote/tabelas | wc -l)"
echo "linhas de auth.users: $(wc -l < pacote/tabelas/auth.users.jsonl)"
echo "colunas no esquema: $(grep -c "\"tipo\" : \"coluna\"" pacote/esquema.jsonl)"
