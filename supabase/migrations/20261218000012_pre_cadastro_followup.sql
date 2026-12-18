-- nbemaviv — pré-cadastro e acompanhamento (follow-up)
--
-- Quem responde o formulário vira um PRÉ-CADASTRO (tabela bemaviv_contatos): ainda não é cliente.
-- Etapas (coluna status):
--   novo > em_contato > agendado > apresentacao_feita >
--      cliente_colchao | cliente_acessorios | conscientizacao (acompanhar para fechar no futuro) | descartado
-- Cada contato feito com a pessoa fica no histórico (tabela bemaviv_acompanhamentos), com o
-- que foi conversado e a data do próximo contato.
-- A agenda passa a usar bemaviv_contatos.agendado_para (permite remarcar sem mexer na resposta da pesquisa).
--
-- Quem vê: administrador e distribuidor veem todos os pré-cadastros; representante só os seus.
-- Quem altera: administrador, ou o responsável pelo pré-cadastro (quem criou o evento).
-- A leitura e a alteração passam por funções (security definer), que conferem essas regras.

-- 1) Etapas e novas colunas ---------------------------------------------------
alter table public.bemaviv_contatos drop constraint if exists bemaviv_contatos_status_check;

update public.bemaviv_contatos
set status = case status
  when 'aprovado' then 'apresentacao_feita'
  when 'sincronizado' then 'cliente_colchao'
  else status
end;

alter table public.bemaviv_contatos
  add constraint bemaviv_contatos_status_check
  check (status in ('novo', 'em_contato', 'agendado', 'apresentacao_feita',
                    'cliente_colchao', 'cliente_acessorios', 'conscientizacao', 'descartado'));

alter table public.bemaviv_contatos
  add column if not exists agendado_para timestamptz,
  add column if not exists proximo_contato_em timestamptz;

create index if not exists bemaviv_contatos_agendado_idx on public.bemaviv_contatos (agendado_para) where agendado_para is not null;
create index if not exists bemaviv_contatos_proximo_idx on public.bemaviv_contatos (proximo_contato_em) where proximo_contato_em is not null;

-- Cadastros que já escolheram horário na pesquisa: passam para a coluna nova.
update public.bemaviv_contatos c
set agendado_para = x.quando,
    status = case when c.status in ('novo', 'em_contato') then 'agendado' else c.status end
from (
  select distinct on (resp.contato_id)
         resp.contato_id,
         (resp.respostas ->> q.id::text)::timestamptz as quando
  from public.bemaviv_respostas resp
  join public.bemaviv_pesquisa_perguntas q on q.pesquisa_id = resp.pesquisa_id and q.tipo = 'data_hora'
  where (resp.respostas ->> q.id::text) ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}'
  order by resp.contato_id, resp.criado_em desc
) x
where x.contato_id = c.id and c.agendado_para is null;

-- 2) Histórico de acompanhamento ---------------------------------------------
create table if not exists public.bemaviv_acompanhamentos (
  id uuid primary key default gen_random_uuid(),
  contato_id uuid not null references public.bemaviv_contatos (id) on delete cascade,
  tipo text not null check (tipo in ('whatsapp', 'ligacao', 'visita', 'apresentacao', 'agendamento', 'status', 'sistema', 'outro')),
  anotacao text,
  status_anterior text,
  status_novo text,
  proximo_contato_em timestamptz,
  feito_por uuid references public.bemaviv_perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists bemaviv_acompanhamentos_contato_idx on public.bemaviv_acompanhamentos (contato_id, criado_em desc);

alter table public.bemaviv_acompanhamentos enable row level security;
revoke all on public.bemaviv_acompanhamentos from anon;
drop policy if exists "acompanhamentos: admin gerencia" on public.bemaviv_acompanhamentos;
create policy "acompanhamentos: admin gerencia" on public.bemaviv_acompanhamentos
  for all to authenticated
  using (public.bemaviv_eh_admin()) with check (public.bemaviv_eh_admin());

-- 3) Agenda: passa a usar agendado_para --------------------------------------
drop function if exists public.bemaviv_horarios_disponiveis(text, date);
drop function if exists public.bemaviv_horario_livre(uuid, timestamptz);

create or replace function public.bemaviv_horario_livre(p_responsavel uuid, p_inicio timestamptz, p_ignorar uuid default null)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb := public.bemaviv_regras_agenda();
  v_fuso text := r ->> 'fuso';
  v_local timestamp := p_inicio at time zone v_fuso;
  v_hoje date := (now() at time zone v_fuso)::date;
  v_minutos int := extract(hour from v_local)::int * 60 + extract(minute from v_local)::int;
  v_ini int := (split_part(r ->> 'inicio', ':', 1))::int * 60 + (split_part(r ->> 'inicio', ':', 2))::int;
  v_fim int := (split_part(r ->> 'fim', ':', 1))::int * 60 + (split_part(r ->> 'fim', ':', 2))::int;
  v_passo int := (r ->> 'passo_minutos')::int;
  v_intervalo interval := make_interval(hours => (r ->> 'intervalo_horas')::int);
begin
  if p_inicio is null then
    return false;
  end if;
  if v_minutos < v_ini or v_minutos > v_fim or (v_minutos - v_ini) % v_passo <> 0 then
    return false;
  end if;
  if p_inicio < now() + make_interval(mins => (r ->> 'antecedencia_minutos')::int) then
    return false;
  end if;
  if v_local::date > v_hoje + (r ->> 'dias_max')::int then
    return false;
  end if;
  return not exists (
    select 1
    from public.bemaviv_contatos c
    where c.responsavel_id is not distinct from p_responsavel
      and c.agendado_para is not null
      and c.status <> 'descartado'
      and (p_ignorar is null or c.id <> p_ignorar)
      and abs(extract(epoch from (c.agendado_para - p_inicio))) < extract(epoch from v_intervalo)
  );
end;
$$;

-- Horários livres de um dia na agenda de um responsável (uso interno).
create or replace function public.bemaviv_horarios_agenda(p_responsavel uuid, p_data date, p_ignorar uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb := public.bemaviv_regras_agenda();
  v_fuso text := r ->> 'fuso';
  v_ini int := (split_part(r ->> 'inicio', ':', 1))::int * 60 + (split_part(r ->> 'inicio', ':', 2))::int;
  v_fim int := (split_part(r ->> 'fim', ':', 1))::int * 60 + (split_part(r ->> 'fim', ':', 2))::int;
  v_min int := v_ini;
  v_horarios jsonb := '[]'::jsonb;
begin
  if p_data is null then
    return v_horarios;
  end if;
  while v_min <= v_fim loop
    if public.bemaviv_horario_livre(p_responsavel, (p_data + make_interval(mins => v_min)) at time zone v_fuso, p_ignorar) then
      v_horarios := v_horarios || to_jsonb(to_char(make_interval(mins => v_min), 'HH24:MI'));
    end if;
    v_min := v_min + (r ->> 'passo_minutos')::int;
  end loop;
  return v_horarios;
end;
$$;

-- Formulário público: horários livres do dia para o evento.
create or replace function public.bemaviv_horarios_disponiveis(p_slug text, p_data date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_evento public.bemaviv_eventos;
begin
  select * into v_evento from public.bemaviv_eventos where slug = lower(trim(coalesce(p_slug, '')));
  if not found or public.bemaviv_situacao_evento(v_evento) <> 'aberto' then
    return '[]'::jsonb;
  end if;
  return public.bemaviv_horarios_agenda(v_evento.criado_por, p_data);
end;
$$;

revoke all on function public.bemaviv_horario_livre(uuid, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.bemaviv_horarios_agenda(uuid, date, uuid) from public, anon, authenticated;
revoke all on function public.bemaviv_horarios_disponiveis(text, date) from public;
grant execute on function public.bemaviv_horarios_disponiveis(text, date) to anon, authenticated;

-- 4) Cadastro público: também registra origem e agendamento no histórico ------
create or replace function public.bemaviv_registrar_cadastro_publico(
  p_slug text,
  p_contato jsonb,
  p_respostas jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_evento public.bemaviv_eventos;
  v_lgpd public.bemaviv_textos_lgpd;
  v_nome text;
  v_whatsapp text;
  v_id uuid;
  v_pergunta record;
  v_valor text;
  v_agendado timestamptz;
begin
  select * into v_evento
  from public.bemaviv_eventos
  where slug = lower(trim(coalesce(p_slug, '')));

  if not found then
    raise exception 'evento_nao_encontrado';
  end if;

  if public.bemaviv_situacao_evento(v_evento) <> 'aberto' then
    raise exception 'evento_indisponivel';
  end if;

  if p_contato is null or jsonb_typeof(p_contato) <> 'object' then
    raise exception 'dados_invalidos';
  end if;

  p_respostas := coalesce(p_respostas, '{}'::jsonb);
  if jsonb_typeof(p_respostas) <> 'object' or length(p_respostas::text) > 20000 then
    raise exception 'dados_invalidos';
  end if;

  v_nome := left(trim(coalesce(p_contato ->> 'nome', '')), 120);
  if length(v_nome) < 2 then
    raise exception 'nome_invalido';
  end if;

  v_whatsapp := regexp_replace(coalesce(p_contato ->> 'whatsapp', ''), '\D', '', 'g');
  if length(v_whatsapp) < 10 or length(v_whatsapp) > 13 then
    raise exception 'whatsapp_invalido';
  end if;

  if coalesce(p_contato ->> 'lgpd_aceito', '') <> 'true' then
    raise exception 'lgpd_obrigatorio';
  end if;

  select * into v_lgpd from public.bemaviv_textos_lgpd where ativo limit 1;
  if not found then
    raise exception 'lgpd_indisponivel';
  end if;

  -- Agendamento: confere cada resposta de data e hora com as regras da agenda.
  -- O bloqueio por responsável evita que duas pessoas ocupem o mesmo horário ao mesmo tempo.
  perform pg_advisory_xact_lock(hashtext('bemaviv_agenda:' || coalesce(v_evento.criado_por::text, 'geral')));
  for v_pergunta in
    select id from public.bemaviv_pesquisa_perguntas
    where pesquisa_id = v_evento.pesquisa_id and tipo = 'data_hora'
  loop
    v_valor := nullif(trim(coalesce(p_respostas ->> v_pergunta.id::text, '')), '');
    if v_valor is null then
      continue;
    end if;
    if v_valor !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' then
      raise exception 'dados_invalidos';
    end if;
    if not public.bemaviv_horario_livre(v_evento.criado_por, v_valor::timestamptz) then
      raise exception 'horario_indisponivel';
    end if;
    v_agendado := v_valor::timestamptz;
  end loop;

  begin
    insert into public.bemaviv_contatos (
      evento_id, origem, responsavel_id,
      nome, nome_social, whatsapp, email, data_nascimento,
      cep, logradouro, numero, complemento, bairro, cidade, uf,
      latitude, longitude, ponto_referencia, referencia,
      lgpd_aceito, lgpd_aceito_em, lgpd_versao
    )
    values (
      v_evento.id, 'evento', v_evento.criado_por,
      v_nome,
      nullif(left(trim(coalesce(p_contato ->> 'nome_social', '')), 120), ''),
      v_whatsapp,
      nullif(left(lower(trim(coalesce(p_contato ->> 'email', ''))), 160), ''),
      nullif(trim(coalesce(p_contato ->> 'data_nascimento', '')), '')::date,
      nullif(left(regexp_replace(coalesce(p_contato ->> 'cep', ''), '\D', '', 'g'), 8), ''),
      nullif(left(trim(coalesce(p_contato ->> 'logradouro', '')), 160), ''),
      nullif(left(trim(coalesce(p_contato ->> 'numero', '')), 20), ''),
      nullif(left(trim(coalesce(p_contato ->> 'complemento', '')), 80), ''),
      nullif(left(trim(coalesce(p_contato ->> 'bairro', '')), 80), ''),
      nullif(left(trim(coalesce(p_contato ->> 'cidade', '')), 80), ''),
      nullif(upper(left(trim(coalesce(p_contato ->> 'uf', '')), 2)), ''),
      nullif(trim(coalesce(p_contato ->> 'latitude', '')), '')::numeric,
      nullif(trim(coalesce(p_contato ->> 'longitude', '')), '')::numeric,
      nullif(left(trim(coalesce(p_contato ->> 'ponto_referencia', '')), 160), ''),
      nullif(left(trim(coalesce(p_contato ->> 'referencia', '')), 160), ''),
      true, now(), v_lgpd.versao
    )
    returning id into v_id;
  exception
    when unique_violation then
      raise exception 'cadastro_duplicado';
  end;

  -- Pré-cadastro: registra a origem no histórico e, se escolheu horário, já fica agendado.
  insert into public.bemaviv_acompanhamentos (contato_id, tipo, anotacao, status_novo)
  values (v_id, 'sistema', 'Pré-cadastro recebido pelo QR code do evento "' || v_evento.nome || '".', 'novo');

  if v_agendado is not null then
    update public.bemaviv_contatos set agendado_para = v_agendado, status = 'agendado' where id = v_id;
    insert into public.bemaviv_acompanhamentos (contato_id, tipo, anotacao, status_anterior, status_novo)
    values (v_id, 'agendamento',
            'Agendou para ' || to_char(v_agendado at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI') || '.',
            'novo', 'agendado');
  end if;

  if p_respostas <> '{}'::jsonb then
    insert into public.bemaviv_respostas (contato_id, pesquisa_id, respostas)
    values (v_id, v_evento.pesquisa_id, p_respostas);
  end if;

  return v_id;
end;
$$;

revoke all on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) from public;
grant execute on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) to anon, authenticated;

-- 5) Funções do painel (usuário logado) --------------------------------------

-- Quem pode ver este pré-cadastro / quem pode alterar.
create or replace function public.bemaviv_pode_ver_contato(p_responsavel uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case public.bemaviv_papel_atual()
    when 'administrador' then true
    when 'distribuidor' then true
    when 'representante' then p_responsavel is not distinct from auth.uid()
    else false
  end;
$$;

create or replace function public.bemaviv_pode_editar_contato(p_responsavel uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.bemaviv_papel_atual() is not null
     and (public.bemaviv_eh_admin() or p_responsavel is not distinct from auth.uid());
$$;

create or replace function public.bemaviv_listar_contatos()
returns table (
  id uuid, nome text, nome_social text, whatsapp text, bairro text, cidade text,
  status text, origem text, evento_id uuid, evento_nome text,
  responsavel_id uuid, responsavel_nome text,
  agendado_para timestamptz, proximo_contato_em timestamptz, ultimo_contato_em timestamptz,
  criado_em timestamptz, pode_editar boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.nome, c.nome_social, c.whatsapp, c.bairro, c.cidade,
         c.status, c.origem, c.evento_id, e.nome,
         c.responsavel_id, p.nome,
         c.agendado_para, c.proximo_contato_em,
         (select max(a.criado_em) from public.bemaviv_acompanhamentos a
           where a.contato_id = c.id and a.tipo in ('whatsapp', 'ligacao', 'visita', 'apresentacao')),
         c.criado_em,
         public.bemaviv_pode_editar_contato(c.responsavel_id)
  from public.bemaviv_contatos c
  left join public.bemaviv_eventos e on e.id = c.evento_id
  left join public.bemaviv_perfis p on p.id = c.responsavel_id
  where public.bemaviv_pode_ver_contato(c.responsavel_id)
  order by c.criado_em desc;
$$;

create or replace function public.bemaviv_obter_contato(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.bemaviv_contatos;
  v_resultado jsonb;
begin
  select * into c from public.bemaviv_contatos where id = p_id;
  if not found or not public.bemaviv_pode_ver_contato(c.responsavel_id) then
    return null;
  end if;

  select jsonb_build_object(
    'contato', to_jsonb(c) - 'aprovado_por' || jsonb_build_object(
      'evento_nome', (select e.nome from public.bemaviv_eventos e where e.id = c.evento_id),
      'responsavel_nome', (select p.nome from public.bemaviv_perfis p where p.id = c.responsavel_id),
      'pode_editar', public.bemaviv_pode_editar_contato(c.responsavel_id)
    ),
    'respostas', coalesce((
      select jsonb_agg(jsonb_build_object('secao', q.secao, 'texto', q.texto, 'tipo', q.tipo, 'valor', r.respostas -> q.id::text) order by q.ordem)
      from (select * from public.bemaviv_respostas where contato_id = c.id order by criado_em desc limit 1) r
      join public.bemaviv_pesquisa_perguntas q on q.pesquisa_id = r.pesquisa_id
      where r.respostas ? q.id::text
    ), '[]'::jsonb),
    'historico', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'tipo', a.tipo, 'anotacao', a.anotacao,
               'status_anterior', a.status_anterior, 'status_novo', a.status_novo,
               'proximo_contato_em', a.proximo_contato_em,
               'feito_por_nome', (select p.nome from public.bemaviv_perfis p where p.id = a.feito_por),
               'criado_em', a.criado_em) order by a.criado_em desc)
      from public.bemaviv_acompanhamentos a where a.contato_id = c.id
    ), '[]'::jsonb)
  ) into v_resultado;
  return v_resultado;
end;
$$;

-- Registra um contato feito com a pessoa e, se for o caso, muda a etapa e marca o próximo contato.
create or replace function public.bemaviv_registrar_acompanhamento(
  p_contato uuid,
  p_tipo text,
  p_anotacao text default null,
  p_novo_status text default null,
  p_proximo_contato timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.bemaviv_contatos;
  v_novo text := p_novo_status;
  v_id uuid;
  v_nota text := nullif(left(trim(coalesce(p_anotacao, '')), 1000), '');
begin
  select * into c from public.bemaviv_contatos where id = p_contato for update;
  if not found or not public.bemaviv_pode_editar_contato(c.responsavel_id) then
    raise exception 'sem_permissao';
  end if;
  if p_tipo not in ('whatsapp', 'ligacao', 'visita', 'apresentacao', 'outro') then
    raise exception 'dados_invalidos';
  end if;
  if v_novo is not null and v_novo not in ('novo', 'em_contato', 'agendado', 'apresentacao_feita',
       'cliente_colchao', 'cliente_acessorios', 'conscientizacao', 'descartado') then
    raise exception 'dados_invalidos';
  end if;

  -- Etapa automática quando a pessoa não escolheu uma.
  if v_novo is null then
    if p_tipo = 'apresentacao' and c.status in ('novo', 'em_contato', 'agendado') then
      v_novo := 'apresentacao_feita';
    elsif p_tipo in ('whatsapp', 'ligacao', 'visita') and c.status = 'novo' then
      v_novo := 'em_contato';
    end if;
  end if;
  if v_novo = c.status then
    v_novo := null;
  end if;

  insert into public.bemaviv_acompanhamentos (contato_id, tipo, anotacao, status_anterior, status_novo, proximo_contato_em, feito_por)
  values (p_contato, p_tipo, v_nota, case when v_novo is not null then c.status end, v_novo, p_proximo_contato, auth.uid())
  returning id into v_id;

  update public.bemaviv_contatos
  set status = coalesce(v_novo, status),
      proximo_contato_em = p_proximo_contato
  where id = p_contato;

  return v_id;
end;
$$;

-- Horários livres de um dia na agenda do responsável por este pré-cadastro (para remarcar).
create or replace function public.bemaviv_horarios_do_contato(p_contato uuid, p_data date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.bemaviv_contatos;
begin
  select * into c from public.bemaviv_contatos where id = p_contato;
  if not found or not public.bemaviv_pode_editar_contato(c.responsavel_id) then
    return '[]'::jsonb;
  end if;
  return public.bemaviv_horarios_agenda(c.responsavel_id, p_data, p_contato);
end;
$$;

-- Marca, troca ou cancela (p_inicio nulo) o agendamento, respeitando as regras da agenda.
create or replace function public.bemaviv_agendar_contato(p_contato uuid, p_inicio timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.bemaviv_contatos;
  v_novo text;
begin
  select * into c from public.bemaviv_contatos where id = p_contato for update;
  if not found or not public.bemaviv_pode_editar_contato(c.responsavel_id) then
    raise exception 'sem_permissao';
  end if;
  perform pg_advisory_xact_lock(hashtext('bemaviv_agenda:' || coalesce(c.responsavel_id::text, 'geral')));

  if p_inicio is null then
    v_novo := case when c.status = 'agendado' then 'em_contato' end;
    update public.bemaviv_contatos
    set agendado_para = null, status = coalesce(v_novo, status)
    where id = p_contato;
    insert into public.bemaviv_acompanhamentos (contato_id, tipo, anotacao, status_anterior, status_novo, feito_por)
    values (p_contato, 'agendamento', 'Agendamento cancelado.', case when v_novo is not null then c.status end, v_novo, auth.uid());
    return;
  end if;

  if not public.bemaviv_horario_livre(c.responsavel_id, p_inicio, p_contato) then
    raise exception 'horario_indisponivel';
  end if;
  v_novo := case when c.status in ('novo', 'em_contato') then 'agendado' end;
  update public.bemaviv_contatos
  set agendado_para = p_inicio, status = coalesce(v_novo, status)
  where id = p_contato;
  insert into public.bemaviv_acompanhamentos (contato_id, tipo, anotacao, status_anterior, status_novo, feito_por)
  values (p_contato, 'agendamento',
          'Agendado para ' || to_char(p_inicio at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI') || '.',
          case when v_novo is not null then c.status end, v_novo, auth.uid());
end;
$$;

revoke all on function public.bemaviv_pode_ver_contato(uuid) from public, anon;
revoke all on function public.bemaviv_pode_editar_contato(uuid) from public, anon;
revoke all on function public.bemaviv_listar_contatos() from public, anon;
revoke all on function public.bemaviv_obter_contato(uuid) from public, anon;
revoke all on function public.bemaviv_registrar_acompanhamento(uuid, text, text, text, timestamptz) from public, anon;
revoke all on function public.bemaviv_horarios_do_contato(uuid, date) from public, anon;
revoke all on function public.bemaviv_agendar_contato(uuid, timestamptz) from public, anon;
grant execute on function public.bemaviv_pode_ver_contato(uuid) to authenticated;
grant execute on function public.bemaviv_pode_editar_contato(uuid) to authenticated;
grant execute on function public.bemaviv_listar_contatos() to authenticated;
grant execute on function public.bemaviv_obter_contato(uuid) to authenticated;
grant execute on function public.bemaviv_registrar_acompanhamento(uuid, text, text, text, timestamptz) to authenticated;
grant execute on function public.bemaviv_horarios_do_contato(uuid, date) to authenticated;
grant execute on function public.bemaviv_agendar_contato(uuid, timestamptz) to authenticated;
