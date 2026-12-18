-- nbemaviv — excluir pré-cadastro (pré-venda) e padronização dos dados
--  1. Excluir: o administrador exclui qualquer pré-cadastro; o responsável exclui os seus,
--     desde que a pessoa ainda não tenha virado cliente (cliente de colchão ou de acessórios).
--     O histórico de acompanhamento e as respostas da pesquisa são apagados junto.
--  2. Nome e nome social sempre em MAIÚSCULAS e e-mail sempre em minúsculas, em qualquer
--     origem do cadastro (QR code, pesquisa de rua ou digitado à mão).

-- 1) Excluir -------------------------------------------------------------------
create or replace function public.bemaviv_excluir_contato(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contato public.bemaviv_contatos;
begin
  select * into v_contato from public.bemaviv_contatos where id = p_id;
  if not found then
    raise exception 'contato_nao_encontrado';
  end if;

  if not public.bemaviv_pode_editar_contato(v_contato.responsavel_id) then
    raise exception 'sem_permissao';
  end if;

  if v_contato.status in ('cliente_colchao', 'cliente_acessorios') and not public.bemaviv_eh_admin() then
    raise exception 'cliente_so_admin';
  end if;

  delete from public.bemaviv_contatos where id = p_id;
end;
$$;

revoke all on function public.bemaviv_excluir_contato(uuid) from public;
grant execute on function public.bemaviv_excluir_contato(uuid) to authenticated;

-- 2) Padronização --------------------------------------------------------------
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

-- Ajusta os pré-cadastros que já existem.
update public.bemaviv_contatos set nome = nome;
