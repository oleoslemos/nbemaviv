-- nbemaviv — lista de eventos para o painel
-- Devolve cada evento com a situação atual e o total de cadastros.
-- É função (e não consulta direta) porque quem não é administrador só enxerga os
-- próprios contatos, e o total do evento precisa contar todos. Só usuários ativos executam.

create or replace function public.bemaviv_listar_eventos()
returns table (
  id uuid,
  nome text,
  slug text,
  descricao text,
  local text,
  pesquisa_id uuid,
  pesquisa_nome text,
  valido_de timestamptz,
  valido_ate timestamptz,
  ativo boolean,
  limite_cadastros integer,
  total_cadastros bigint,
  situacao text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.id, e.nome, e.slug, e.descricao, e.local,
    e.pesquisa_id, p.nome,
    e.valido_de, e.valido_ate, e.ativo, e.limite_cadastros,
    (select count(*) from public.bemaviv_contatos c where c.evento_id = e.id),
    public.bemaviv_situacao_evento(e)
  from public.bemaviv_eventos e
  join public.bemaviv_pesquisas p on p.id = e.pesquisa_id
  where public.bemaviv_papel_atual() is not null
  order by e.valido_de desc, e.criado_em desc;
$$;

revoke all on function public.bemaviv_listar_eventos() from public, anon;
grant execute on function public.bemaviv_listar_eventos() to authenticated;
