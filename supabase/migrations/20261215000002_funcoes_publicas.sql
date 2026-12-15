-- nbemaviv — funções chamadas pelo formulário público (QR code)
-- O visitante anônimo NÃO acessa tabelas. Só executa estas duas funções,
-- que validam o evento (ativo, dentro da validade e com vagas) antes de gravar.

-- Situação do evento: aberto | inativo | nao_iniciado | encerrado | lotado
create or replace function public.bemaviv_situacao_evento(p_evento public.bemaviv_eventos)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total integer;
begin
  if not p_evento.ativo then
    return 'inativo';
  end if;
  if now() < p_evento.valido_de then
    return 'nao_iniciado';
  end if;
  if now() > p_evento.valido_ate then
    return 'encerrado';
  end if;
  if p_evento.limite_cadastros is not null then
    select count(*) into v_total
    from public.bemaviv_contatos
    where evento_id = p_evento.id;
    if v_total >= p_evento.limite_cadastros then
      return 'lotado';
    end if;
  end if;
  return 'aberto';
end;
$$;

revoke all on function public.bemaviv_situacao_evento(public.bemaviv_eventos) from public, anon, authenticated;

-- Dados que o formulário público precisa para se montar
create or replace function public.bemaviv_obter_evento_publico(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_evento public.bemaviv_eventos;
  v_situacao text;
  v_lgpd public.bemaviv_textos_lgpd;
  v_pesquisa public.bemaviv_pesquisas;
  v_perguntas jsonb;
begin
  select * into v_evento
  from public.bemaviv_eventos
  where slug = lower(trim(coalesce(p_slug, '')));

  if not found then
    return jsonb_build_object('encontrado', false);
  end if;

  v_situacao := public.bemaviv_situacao_evento(v_evento);
  if v_situacao <> 'aberto' then
    return jsonb_build_object(
      'encontrado', true,
      'aberto', false,
      'situacao', v_situacao,
      'nome', v_evento.nome
    );
  end if;

  select * into v_lgpd from public.bemaviv_textos_lgpd where ativo limit 1;
  select * into v_pesquisa from public.bemaviv_pesquisas where id = v_evento.pesquisa_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'ordem', q.ordem,
        'secao', q.secao,
        'texto', q.texto,
        'tipo', q.tipo,
        'opcoes', q.opcoes,
        'obrigatoria', q.obrigatoria
      ) order by q.ordem
    ),
    '[]'::jsonb
  )
  into v_perguntas
  from public.bemaviv_pesquisa_perguntas q
  where q.pesquisa_id = v_evento.pesquisa_id;

  return jsonb_build_object(
    'encontrado', true,
    'aberto', true,
    'situacao', 'aberto',
    'nome', v_evento.nome,
    'descricao', v_evento.descricao,
    'local', v_evento.local,
    'valido_ate', v_evento.valido_ate,
    'pesquisa', jsonb_build_object('id', v_pesquisa.id, 'nome', v_pesquisa.nome),
    'perguntas', v_perguntas,
    'lgpd', jsonb_build_object('versao', v_lgpd.versao, 'texto', v_lgpd.texto)
  );
end;
$$;

-- Grava o cadastro feito pelo QR code (contato + respostas) numa única chamada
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

revoke all on function public.bemaviv_obter_evento_publico(text) from public;
revoke all on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) from public;
grant execute on function public.bemaviv_obter_evento_publico(text) to anon, authenticated;
grant execute on function public.bemaviv_registrar_cadastro_publico(text, jsonb, jsonb) to anon, authenticated;
