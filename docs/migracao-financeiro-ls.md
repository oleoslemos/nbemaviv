# Trazer as tabelas `bem_aviv_*` do `financeiro-ls` para o `bemaviv`

As tabelas do sistema antigo estão no projeto Supabase **financeiro-ls**. O novo sistema usa o
projeto **bemaviv**. Para o novo sistema acessá-las, é preciso copiá-las (estrutura + dados).

## Atenção: autenticação

O sistema antigo usa Clerk. As policies (RLS) das tabelas `bem_aviv_*` provavelmente conferem o
`user_id` do Clerk. No novo sistema o login é do Supabase Auth, então esses IDs mudam e as policies
precisam ser reescritas. Copiar as tabelas **sem** ajustar as policies pode deixar os dados
bloqueados ou, se as policies forem frouxas, expostos.

## Passo 1 — exportar o que preciso ver (no financeiro-ls)

Rode no **SQL Editor do financeiro-ls** e me envie o resultado (são só nomes e regras, sem dados):

```sql
-- Colunas das tabelas
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name like 'bem_aviv_%'
order by table_name, ordinal_position;

-- Policies (RLS)
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename like 'bem_aviv_%'
order by tablename, policyname;

-- Chaves estrangeiras
select conrelid::regclass as tabela, conname, pg_get_constraintdef(oid) as definicao
from pg_constraint
where contype = 'f' and conrelid::regclass::text like 'bem_aviv_%';

-- Quantidade de linhas por tabela
select relname as tabela, n_live_tup as linhas
from pg_stat_user_tables
where relname like 'bem_aviv_%'
order by relname;
```

## Passo 2 — copiar (depois que eu revisar o esquema)

Com a Supabase CLI e as connection strings dos dois projetos (Settings → Database; **não me envie
as senhas**):

```bash
# só as tabelas bem_aviv_* do financeiro-ls
pg_dump "$URL_FINANCEIRO_LS" --no-owner --no-privileges \
  $(for t in <lista de tabelas>; do echo -n "-t public.$t "; done) > bem_aviv_dump.sql

# restaurar no bemaviv
psql "$URL_BEMAVIV" -f bem_aviv_dump.sql
```

Depois eu preparo uma migration que:
1. troca as policies do Clerk pelas do Supabase Auth, usando `bemaviv_perfis.papel`;
2. mapeia os usuários antigos (Clerk) para os novos (Supabase Auth);
3. cria a função de **sincronização aprovada** de `bemaviv_contatos` → `bem_aviv_clients`.

## Enquanto isso

Os dois sistemas continuam funcionando normalmente. Nada no `financeiro-ls` é alterado por esses passos.
