-- nbemaviv — regras de agendamento da pesquisa
--
-- Regras (valem por responsável, isto é, por quem criou o evento):
--   * horários a partir das 08:00, de hora em hora, até as 20:00;
--   * intervalo mínimo de 3 horas entre dois agendamentos
--     (marcou 10:00 -> o próximo só a partir das 13:00; o anterior, até 07:00);
--   * no máximo 30 dias à frente, contados da data do preenchimento;
--   * não se marca horário que já passou (antecedência mínima de 60 minutos);
--   * horário de Brasília (America/Sao_Paulo).
-- Para mudar qualquer regra, altere só a função bemaviv_regras_agenda().
-- A tela do formulário lê as regras e os horários livres das funções abaixo.

create or replace function public.bemaviv_regras_agenda()
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'inicio', '08:00',
    'fim', '20:00',
    'passo_minutos', 60,
    'intervalo_horas', 3,
    'dias_max', 30,
    'antecedencia_minutos', 60,
    'fuso', 'America/Sao_Paulo'
  );
$$;

-- Diz se o horário pode ser marcado para este responsável.
create or replace function public.bemaviv_horario_livre(p_responsavel uuid, p_inicio timestamptz)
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
  -- dentro do expediente e na grade de horários
  if v_minutos < v_ini or v_minutos > v_fim or (v_minutos - v_ini) % v_passo <> 0 then
    return false;
  end if;
  -- não passou e não passa de 30 dias
  if p_inicio < now() + make_interval(mins => (r ->> 'antecedencia_minutos')::int) then
    return false;
  end if;
  if v_local::date > v_hoje + (r ->> 'dias_max')::int then
    return false;
  end if;
  -- intervalo mínimo em relação aos agendamentos já feitos
  return not exists (
    select 1
    from public.bemaviv_respostas resp
    join public.bemaviv_contatos c on c.id = resp.contato_id
    join public.bemaviv_pesquisa_perguntas q on q.pesquisa_id = resp.pesquisa_id and q.tipo = 'data_hora'
    where c.responsavel_id is not distinct from p_responsavel
      and (resp.respostas ->> q.id::text) ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}'
      and abs(extract(epoch from ((resp.respostas ->> q.id::text)::timestamptz - p_inicio))) < extract(epoch from v_intervalo)
  );
end;
$$;

-- Horários livres de um dia para o evento (formulário público).
create or replace function public.bemaviv_horarios_disponiveis(p_slug text, p_data date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb := public.bemaviv_regras_agenda();
  v_evento public.bemaviv_eventos;
  v_fuso text := r ->> 'fuso';
  v_ini int := (split_part(r ->> 'inicio', ':', 1))::int * 60 + (split_part(r ->> 'inicio', ':', 2))::int;
  v_fim int := (split_part(r ->> 'fim', ':', 1))::int * 60 + (split_part(r ->> 'fim', ':', 2))::int;
  v_min int;
  v_horarios jsonb := '[]'::jsonb;
begin
  select * into v_evento from public.bemaviv_eventos where slug = lower(trim(coalesce(p_slug, '')));
  if not found or p_data is null or public.bemaviv_situacao_evento(v_evento) <> 'aberto' then
    return v_horarios;
  end if;

  v_min := v_ini;
  while v_min <= v_fim loop
    if public.bemaviv_horario_livre(
         v_evento.criado_por,
         (p_data + make_interval(mins => v_min)) at time zone v_fuso
       ) then
      v_horarios := v_horarios || to_jsonb(to_char(make_interval(mins => v_min), 'HH24:MI'));
    end if;
    v_min := v_min + (r ->> 'passo_minutos')::int;
  end loop;
  return v_horarios;
end;
$$;

revoke all on function public.bemaviv_horario_livre(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.bemaviv_regras_agenda() from public;
revoke all on function public.bemaviv_horarios_disponiveis(text, date) from public;
grant execute on function public.bemaviv_regras_agenda() to anon, authenticated;
grant execute on function public.bemaviv_horarios_disponiveis(text, date) to anon, authenticated;

-- Cadastro público: agora também confere a agenda (erro horario_indisponivel).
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

  if p_respostas <> '{}'::jsonb then
    insert into public.bemaviv_respostas (contato_id, pesquisa_id, respostas)
    values (v_id, v_evento.pesquisa_id, p_respostas);
  end if;

  return v_id;
end;
$$;

revoke all on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) from public;
grant execute on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) to anon, authenticated;
