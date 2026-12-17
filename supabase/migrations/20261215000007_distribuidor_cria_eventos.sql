-- nbemaviv — distribuidor também cria eventos
-- Regra: administrador gerencia todos os eventos; distribuidor cria eventos e
-- edita/pausa apenas os que ele mesmo criou. Representante só consulta.
-- Os cadastros feitos pelo QR code de um evento ficam com quem criou o evento
-- (bemaviv_contatos.responsavel_id = bemaviv_eventos.criado_por).

create policy "eventos: distribuidor cria os seus" on public.bemaviv_eventos
  for insert to authenticated
  with check (
    public.bemaviv_papel_atual() = 'distribuidor'
    and criado_por = auth.uid()
  );

create policy "eventos: distribuidor edita os seus" on public.bemaviv_eventos
  for update to authenticated
  using (
    public.bemaviv_papel_atual() = 'distribuidor'
    and criado_por = auth.uid()
  )
  with check (
    public.bemaviv_papel_atual() = 'distribuidor'
    and criado_por = auth.uid()
  );

-- A lista passa a informar quem criou cada evento (a tela usa isso para
-- mostrar "Editar" só a quem pode). Mudou o formato de retorno, por isso
-- a função é recriada.
drop function if exists public.bemaviv_listar_eventos();

create function public.bemaviv_listar_eventos()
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
  situacao text,
  criado_por uuid,
  criado_por_nome text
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
    public.bemaviv_situacao_evento(e),
    e.criado_por,
    pf.nome
  from public.bemaviv_eventos e
  join public.bemaviv_pesquisas p on p.id = e.pesquisa_id
  left join public.bemaviv_perfis pf on pf.id = e.criado_por
  where public.bemaviv_papel_atual() is not null
  order by e.valido_de desc, e.criado_em desc;
$$;

revoke all on function public.bemaviv_listar_eventos() from public, anon;
grant execute on function public.bemaviv_listar_eventos() to authenticated;
