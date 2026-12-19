-- nbemaviv — CPF (opcional) e data de nascimento obrigatória no cadastro público
--  1. bemaviv_contatos ganha a coluna cpf (só os 11 números).
--  2. bemaviv_cpf_valido: confere os dígitos verificadores.
--  3. O cadastro pelo QR code passa a exigir a data de nascimento e a validar o CPF, quando informado.
--     (A função abaixo é a da migration 0012, com apenas essas três mudanças.)

alter table public.bemaviv_contatos add column if not exists cpf text;
alter table public.bemaviv_contatos drop constraint if exists bemaviv_contatos_cpf_formato;
alter table public.bemaviv_contatos
  add constraint bemaviv_contatos_cpf_formato check (cpf is null or cpf ~ '^[0-9]{11}$');

create or replace function public.bemaviv_cpf_valido(p_cpf text)
returns boolean
language plpgsql
immutable
as $$
declare
  d text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  soma int;
  resto int;
  i int;
begin
  if length(d) <> 11 or d ~ '^(\d)\1{10}$' then
    return false;
  end if;

  soma := 0;
  for i in 1..9 loop
    soma := soma + substr(d, i, 1)::int * (11 - i);
  end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  if resto <> substr(d, 10, 1)::int then
    return false;
  end if;

  soma := 0;
  for i in 1..10 loop
    soma := soma + substr(d, i, 1)::int * (12 - i);
  end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  return resto = substr(d, 11, 1)::int;
end;
$$;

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
  v_cpf text;
  v_nascimento date;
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

  -- Data de nascimento é obrigatória.
  if nullif(trim(coalesce(p_contato ->> 'data_nascimento', '')), '') is null then
    raise exception 'nascimento_obrigatorio';
  end if;
  if (p_contato ->> 'data_nascimento') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'nascimento_invalido';
  end if;
  begin
    v_nascimento := (p_contato ->> 'data_nascimento')::date;
  exception
    when others then
      raise exception 'nascimento_invalido';
  end;
  if v_nascimento > current_date or v_nascimento < date '1900-01-01' then
    raise exception 'nascimento_invalido';
  end if;

  -- CPF é opcional; se vier preenchido, precisa ser válido.
  v_cpf := nullif(regexp_replace(coalesce(p_contato ->> 'cpf', ''), '\D', '', 'g'), '');
  if v_cpf is not null and not public.bemaviv_cpf_valido(v_cpf) then
    raise exception 'cpf_invalido';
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
      nome, nome_social, whatsapp, email, cpf, data_nascimento,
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
      v_cpf,
      v_nascimento,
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
