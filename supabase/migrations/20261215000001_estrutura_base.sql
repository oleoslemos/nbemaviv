-- nbemaviv — estrutura base
-- Regra: toda tabela nova usa nome em português e o prefixo bemaviv_.
-- As tabelas antigas (bem_aviv_*) continuam com o nome original.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Utilitário: atualiza a coluna atualizado_em
-- ---------------------------------------------------------------------------
create or replace function public.bemaviv_atualizar_timestamp()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfis (um por usuário do Supabase Auth)
-- ---------------------------------------------------------------------------
create table public.bemaviv_perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text,
  papel text not null default 'representante'
    check (papel in ('administrador', 'distribuidor', 'representante')),
  ativo boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger bemaviv_perfis_atualizado_em
  before update on public.bemaviv_perfis
  for each row execute function public.bemaviv_atualizar_timestamp();

create or replace function public.bemaviv_papel_atual()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select papel from public.bemaviv_perfis where id = auth.uid() and ativo
$$;

create or replace function public.bemaviv_eh_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.bemaviv_papel_atual() = 'administrador', false)
$$;

-- Todo usuário novo ganha um perfil INATIVO; o administrador libera depois.
create or replace function public.bemaviv_criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bemaviv_perfis (id, nome, email, papel, ativo)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Sem nome'),
    new.email,
    'representante',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger bemaviv_ao_criar_usuario
  after insert on auth.users
  for each row execute function public.bemaviv_criar_perfil_novo_usuario();

-- Usuários que já existiam no projeto também recebem perfil (inativo).
insert into public.bemaviv_perfis (id, nome, email, papel, ativo)
select
  u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'nome', ''), nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Sem nome'),
  u.email,
  'representante',
  false
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Texto de LGPD (versionado)
-- ---------------------------------------------------------------------------
create table public.bemaviv_textos_lgpd (
  id uuid primary key default gen_random_uuid(),
  versao integer not null unique,
  texto text not null,
  ativo boolean not null default false,
  criado_em timestamptz not null default now()
);

create unique index bemaviv_textos_lgpd_um_ativo
  on public.bemaviv_textos_lgpd (ativo) where ativo;

-- ---------------------------------------------------------------------------
-- Pesquisas e perguntas
-- ---------------------------------------------------------------------------
create table public.bemaviv_pesquisas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  descricao text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger bemaviv_pesquisas_atualizado_em
  before update on public.bemaviv_pesquisas
  for each row execute function public.bemaviv_atualizar_timestamp();

create table public.bemaviv_pesquisa_perguntas (
  id uuid primary key default gen_random_uuid(),
  pesquisa_id uuid not null references public.bemaviv_pesquisas (id) on delete cascade,
  ordem integer not null,
  secao text,
  texto text not null,
  tipo text not null
    check (tipo in ('texto', 'unica', 'multipla', 'nota', 'data_hora')),
  opcoes jsonb not null default '[]'::jsonb,
  obrigatoria boolean not null default false,
  unique (pesquisa_id, ordem)
);

-- ---------------------------------------------------------------------------
-- Eventos (cada evento tem um QR code, uma validade e uma pesquisa escolhida)
-- ---------------------------------------------------------------------------
create table public.bemaviv_eventos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  descricao text,
  local text,
  pesquisa_id uuid not null references public.bemaviv_pesquisas (id),
  valido_de timestamptz not null,
  valido_ate timestamptz not null,
  ativo boolean not null default true,
  limite_cadastros integer check (limite_cadastros is null or limite_cadastros > 0),
  criado_por uuid references public.bemaviv_perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (valido_ate > valido_de)
);

create index bemaviv_eventos_criado_por_idx on public.bemaviv_eventos (criado_por);

create trigger bemaviv_eventos_atualizado_em
  before update on public.bemaviv_eventos
  for each row execute function public.bemaviv_atualizar_timestamp();

-- ---------------------------------------------------------------------------
-- Contatos (lista de contatos: um dos passos da EKO'7)
-- Ficam separados do sistema antigo até a sincronização ser aprovada.
-- ---------------------------------------------------------------------------
create table public.bemaviv_contatos (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid references public.bemaviv_eventos (id) on delete set null,
  origem text not null check (origem in ('evento', 'rua')),
  responsavel_id uuid references public.bemaviv_perfis (id) on delete set null,

  nome text not null,
  nome_social text,
  whatsapp text not null,
  email text,
  data_nascimento date,

  cep text,
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  uf text check (uf is null or uf ~ '^[A-Z]{2}$'),
  latitude numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  ponto_referencia text,

  referencia text,

  lgpd_aceito boolean not null default false,
  lgpd_aceito_em timestamptz,
  lgpd_versao integer,

  status text not null default 'novo'
    check (status in ('novo', 'em_contato', 'aprovado', 'sincronizado', 'descartado')),
  aprovado_por uuid references public.bemaviv_perfis (id) on delete set null,
  aprovado_em timestamptz,
  sincronizado_em timestamptz,
  cliente_id_antigo text,
  observacoes text,

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create unique index bemaviv_contatos_evento_whatsapp_unico
  on public.bemaviv_contatos (evento_id, whatsapp) where evento_id is not null;
create index bemaviv_contatos_responsavel_idx on public.bemaviv_contatos (responsavel_id);
create index bemaviv_contatos_status_idx on public.bemaviv_contatos (status);
create index bemaviv_contatos_whatsapp_idx on public.bemaviv_contatos (whatsapp);

create trigger bemaviv_contatos_atualizado_em
  before update on public.bemaviv_contatos
  for each row execute function public.bemaviv_atualizar_timestamp();

-- ---------------------------------------------------------------------------
-- Respostas da pesquisa (JSON: { "<id da pergunta>": valor })
-- ---------------------------------------------------------------------------
create table public.bemaviv_respostas (
  id uuid primary key default gen_random_uuid(),
  contato_id uuid not null references public.bemaviv_contatos (id) on delete cascade,
  pesquisa_id uuid not null references public.bemaviv_pesquisas (id),
  respostas jsonb not null default '{}'::jsonb,
  respondido_por uuid references public.bemaviv_perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);

create index bemaviv_respostas_contato_idx on public.bemaviv_respostas (contato_id);

-- ---------------------------------------------------------------------------
-- Segurança (RLS)
-- Níveis de acesso detalhados serão definidos depois; por ora:
--   administrador: tudo
--   demais papéis ativos: veem pesquisas/eventos e só os próprios contatos
--   anônimo (QR code): nenhum acesso direto às tabelas, só as funções públicas
-- ---------------------------------------------------------------------------
alter table public.bemaviv_perfis enable row level security;
alter table public.bemaviv_textos_lgpd enable row level security;
alter table public.bemaviv_pesquisas enable row level security;
alter table public.bemaviv_pesquisa_perguntas enable row level security;
alter table public.bemaviv_eventos enable row level security;
alter table public.bemaviv_contatos enable row level security;
alter table public.bemaviv_respostas enable row level security;

revoke all on public.bemaviv_perfis from anon;
revoke all on public.bemaviv_textos_lgpd from anon;
revoke all on public.bemaviv_pesquisas from anon;
revoke all on public.bemaviv_pesquisa_perguntas from anon;
revoke all on public.bemaviv_eventos from anon;
revoke all on public.bemaviv_contatos from anon;
revoke all on public.bemaviv_respostas from anon;

-- Perfis
create policy "perfis: admin gerencia tudo" on public.bemaviv_perfis
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "perfis: cada um le o proprio" on public.bemaviv_perfis
  for select to authenticated
  using (id = auth.uid());

-- Texto LGPD
create policy "lgpd: admin gerencia" on public.bemaviv_textos_lgpd
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "lgpd: usuarios ativos leem" on public.bemaviv_textos_lgpd
  for select to authenticated
  using (public.bemaviv_papel_atual() is not null);

-- Pesquisas e perguntas
create policy "pesquisas: admin gerencia" on public.bemaviv_pesquisas
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "pesquisas: usuarios ativos leem" on public.bemaviv_pesquisas
  for select to authenticated
  using (public.bemaviv_papel_atual() is not null);

create policy "perguntas: admin gerencia" on public.bemaviv_pesquisa_perguntas
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "perguntas: usuarios ativos leem" on public.bemaviv_pesquisa_perguntas
  for select to authenticated
  using (public.bemaviv_papel_atual() is not null);

-- Eventos
create policy "eventos: admin gerencia" on public.bemaviv_eventos
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "eventos: usuarios ativos leem" on public.bemaviv_eventos
  for select to authenticated
  using (public.bemaviv_papel_atual() is not null);

-- Contatos
create policy "contatos: admin gerencia" on public.bemaviv_contatos
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "contatos: responsavel le os seus" on public.bemaviv_contatos
  for select to authenticated
  using (responsavel_id = auth.uid());
create policy "contatos: responsavel cadastra os seus" on public.bemaviv_contatos
  for insert to authenticated
  with check (
    responsavel_id = auth.uid()
    and public.bemaviv_papel_atual() is not null
    and status in ('novo', 'em_contato')
  );
create policy "contatos: responsavel edita os seus" on public.bemaviv_contatos
  for update to authenticated
  using (responsavel_id = auth.uid() and status in ('novo', 'em_contato'))
  with check (
    responsavel_id = auth.uid()
    and status in ('novo', 'em_contato', 'descartado')
  );

-- Respostas
create policy "respostas: admin gerencia" on public.bemaviv_respostas
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());
create policy "respostas: responsavel le as dos seus contatos" on public.bemaviv_respostas
  for select to authenticated
  using (exists (
    select 1 from public.bemaviv_contatos c
    where c.id = contato_id and c.responsavel_id = auth.uid()
  ));
create policy "respostas: responsavel registra nos seus contatos" on public.bemaviv_respostas
  for insert to authenticated
  with check (exists (
    select 1 from public.bemaviv_contatos c
    where c.id = contato_id and c.responsavel_id = auth.uid()
  ));
