-- nbemaviv — pesquisa "Saúde e Bem-estar": ajustes das perguntas do colchão.
--  1. "A quanto tempo tem o seu colchão?" vira escolha de uma opção (faixas de tempo).
--  2. "Mag e IVL?" vira duas perguntas Sim/Não, com os nomes por extenso:
--       - Conhece as tecnologias de Magnetismo e Infravermelho Longo?
--       - Seu colchão atual tem estas tecnologias?
-- Respostas já gravadas continuam como estão (ficam no cadastro como foram salvas).
-- Pode rodar mais de uma vez: se a pergunta antiga não existir mais, não faz nada.

do $$
declare
  v_pesquisa uuid;
  v_conhece  uuid;
begin
  select id into v_pesquisa from public.bemaviv_pesquisas where slug = 'saude-bem-estar';
  if v_pesquisa is null then
    return;
  end if;

  update public.bemaviv_pesquisa_perguntas
  set tipo = 'unica',
      opcoes = '["Menos de 1 ano","De 1 a 3 anos","De 3 a 5 anos","De 5 a 10 anos"]'::jsonb
  where pesquisa_id = v_pesquisa
    and texto = 'A quanto tempo tem o seu colchão?';

  select id into v_conhece
  from public.bemaviv_pesquisa_perguntas
  where pesquisa_id = v_pesquisa and texto = 'Mag e IVL?';

  if v_conhece is not null then
    -- Abre espaço na ordem (passa pelo negativo para não bater na regra de ordem única).
    update public.bemaviv_pesquisa_perguntas
    set ordem = -(ordem + 1)
    where pesquisa_id = v_pesquisa
      and ordem > (select ordem from public.bemaviv_pesquisa_perguntas where id = v_conhece);

    update public.bemaviv_pesquisa_perguntas
    set ordem = -ordem
    where pesquisa_id = v_pesquisa and ordem < 0;

    update public.bemaviv_pesquisa_perguntas
    set texto = 'Você conhece as tecnologias de Magnetismo e Infravermelho Longo?',
        tipo = 'unica',
        opcoes = '["Sim","Não"]'::jsonb
    where id = v_conhece;

    insert into public.bemaviv_pesquisa_perguntas (pesquisa_id, ordem, secao, texto, tipo, opcoes, obrigatoria)
    select pesquisa_id, ordem + 1, secao,
           'Seu colchão atual tem estas tecnologias?', 'unica', '["Sim","Não"]'::jsonb, obrigatoria
    from public.bemaviv_pesquisa_perguntas
    where id = v_conhece;
  end if;
end;
$$;
