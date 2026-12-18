-- nbemaviv — pré-cadastro de clientes e follow-up (registro dos contatos)
--  1. Contatos: nome e nome social sempre em MAIÚSCULAS, e-mail sempre em minúsculas.
--  2. Follow-up: histórico de cada contato (WhatsApp, ligação, visita...) com resultado,
--     observação e data do próximo retorno.
--  3. A pesquisa respondida vira, automaticamente, o PRIMEIRO registro do follow-up.
--  4. Lista de contatos com o resumo do follow-up (bemaviv_listar_contatos).
--  5. Exclusão de cadastros na pré-venda: o responsável exclui os seus contatos que ainda
--     não foram aprovados (o administrador exclui qualquer um). O histórico e as respostas
--     do contato são apagados junto.

-- ---------------------------------------------------------------------------
-- 1. Padronização dos dados do contato (vale para QR code, pesquisa de rua e cadastro manual)
-- ---------------------------------------------------------------------------
create or replace function public.bemaviv_normalizar_contato()
returns trigger
language plpgsql
as $$
begin
  new.nome := upper(regexp_replace(trim(new.nome), '\s+', ' ', 'g'));
  new.nome_social := nullif(upper(regexp_replace(trim(coalesce(new.nome_social, '')), '\s+', ' ', 'g')), '');
  new.email := nullif(lower(trim(coalesce(new.email, ''))), '');
  return new;
end;
$$;

drop trigger if exists bemaviv_contatos_normalizar on public.bemaviv_contatos;
create trigger bemaviv_contatos_normalizar
  before insert or update of nome, nome_social, email on public.bemaviv_contatos
  for each row execute function public.bemaviv_normalizar_contato();

-- Ajusta os contatos que já existem.
update public.bemaviv_contatos set nome = nome;

-- ---------------------------------------------------------------------------
-- 5. Exclusão na pré-venda
-- ---------------------------------------------------------------------------
create policy "contatos: responsavel exclui os seus na pre-venda" on public.bemaviv_contatos
  for delete to authenticated
  using (responsavel_id = auth.uid() and status in ('novo', 'em_contato', 'descartado'));

-- ---------------------------------------------------------------------------
-- 2. Follow-up
-- ---------------------------------------------------------------------------
create table public.bemaviv_followups (
  id uuid primary key default gen_random_uuid(),
  contato_id uuid not null references public.bemaviv_contatos (id) on delete cascade,
  tipo text not null
    check (tipo in ('pesquisa', 'whatsapp', 'ligacao', 'visita', 'reuniao', 'outro')),
  resultado text
    check (resultado is null or resultado in
      ('sem_resposta', 'retornar', 'interessado', 'agendado', 'nao_interessado', 'comprou')),
  observacao text check (observacao is null or length(observacao) <= 1000),
  -- Preenchido só no registro automático da pesquisa.
  resposta_id uuid references public.bemaviv_respostas (id) on delete set null,
  usuario_id uuid references public.bemaviv_perfis (id) on delete set null,
  realizado_em timestamptz not null default now(),
  proximo_contato timestamptz,
  criado_em timestamptz not null default now()
);

create index bemaviv_followups_contato_idx on public.bemaviv_followups (contato_id, realizado_em);
create index bemaviv_followups_proximo_idx on public.bemaviv_followups (proximo_contato)
  where proximo_contato is not null;
-- Cada pesquisa respondida gera um único registro.
create unique index bemaviv_followups_resposta_unico
  on public.bemaviv_followups (resposta_id) where resposta_id is not null;

-- ---------------------------------------------------------------------------
-- Segurança (RLS): o histórico é um registro; só o administrador altera ou apaga.
--   administrador: tudo
--   responsável pelo contato: lê o histórico e registra novos contatos
--   anônimo: nenhum acesso
-- ---------------------------------------------------------------------------
alter table public.bemaviv_followups enable row level security;
revoke all on public.bemaviv_followups from anon;

create policy "followups: admin gerencia" on public.bemaviv_followups
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());

create policy "followups: responsavel le os dos seus contatos" on public.bemaviv_followups
  for select to authenticated
  using (exists (
    select 1 from public.bemaviv_contatos c
    where c.id = contato_id and c.responsavel_id = auth.uid()
  ));

create policy "followups: responsavel registra nos seus contatos" on public.bemaviv_followups
  for insert to authenticated
  with check (
    usuario_id = auth.uid()
    and tipo <> 'pesquisa'
    and resposta_id is null
    and exists (
      select 1 from public.bemaviv_contatos c
      where c.id = contato_id and c.responsavel_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 3. A pesquisa é sempre o primeiro registro do follow-up
-- ---------------------------------------------------------------------------
create or replace function public.bemaviv_followup_da_pesquisa()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bemaviv_followups (contato_id, tipo, resposta_id, usuario_id, realizado_em)
  values (new.contato_id, 'pesquisa', new.id, new.respondido_por, new.criado_em)
  on conflict do nothing;
  return new;
end;
$$;

create trigger bemaviv_respostas_followup
  after insert on public.bemaviv_respostas
  for each row execute function public.bemaviv_followup_da_pesquisa();

-- Pesquisas que já estavam gravadas também viram o primeiro registro.
insert into public.bemaviv_followups (contato_id, tipo, resposta_id, usuario_id, realizado_em)
select r.contato_id, 'pesquisa', r.id, r.respondido_por, r.criado_em
from public.bemaviv_respostas r
on conflict do nothing;

-- Primeiro contato de verdade (qualquer tipo, menos a pesquisa): "novo" passa a "em contato".
create or replace function public.bemaviv_followup_atualiza_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.tipo <> 'pesquisa' then
    update public.bemaviv_contatos
    set status = 'em_contato'
    where id = new.contato_id and status = 'novo';
  end if;
  return new;
end;
$$;

create trigger bemaviv_followups_status
  after insert on public.bemaviv_followups
  for each row execute function public.bemaviv_followup_atualiza_status();

-- ---------------------------------------------------------------------------
-- 4. Lista de contatos com o resumo do follow-up
-- Roda com as permissões de quem chama: o administrador vê todos, os demais só os seus.
-- ---------------------------------------------------------------------------
create or replace function public.bemaviv_listar_contatos()
returns table (
  id uuid,
  nome text,
  nome_social text,
  whatsapp text,
  email text,
  bairro text,
  cidade text,
  origem text,
  status text,
  evento_nome text,
  responsavel_id uuid,
  responsavel_nome text,
  criado_em timestamptz,
  total_followups bigint,
  ultimo_contato_em timestamptz,
  ultimo_resultado text,
  proximo_contato timestamptz
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    c.id, c.nome, c.nome_social, c.whatsapp, c.email, c.bairro, c.cidade,
    c.origem, c.status,
    e.nome,
    c.responsavel_id, pf.nome,
    c.criado_em,
    coalesce(f.total, 0),
    f.ultimo_em,
    f.ultimo_resultado,
    f.proximo
  from public.bemaviv_contatos c
  left join public.bemaviv_eventos e on e.id = c.evento_id
  left join public.bemaviv_perfis pf on pf.id = c.responsavel_id
  left join lateral (
    select
      count(*) as total,
      max(x.realizado_em) as ultimo_em,
      (array_agg(x.resultado order by x.realizado_em desc, x.criado_em desc))[1] as ultimo_resultado,
      -- Retorno combinado no registro mais recente que tem uma data de retorno.
      (array_agg(x.proximo_contato order by x.realizado_em desc, x.criado_em desc)
        filter (where x.proximo_contato is not null))[1] as proximo
    from public.bemaviv_followups x
    where x.contato_id = c.id
  ) f on true
  order by c.criado_em desc;
$$;

revoke all on function public.bemaviv_listar_contatos() from public;
grant execute on function public.bemaviv_listar_contatos() to authenticated;
