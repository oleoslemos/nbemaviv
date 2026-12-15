-- nbemaviv — dados iniciais: texto de LGPD e as duas pesquisas
-- Pode ser executado mais de uma vez sem duplicar.

-- ---------------------------------------------------------------------------
-- Texto padrão de LGPD (versão 1). Revise com seu advogado antes de usar.
-- ---------------------------------------------------------------------------
insert into public.bemaviv_textos_lgpd (versao, texto, ativo)
values (
  1,
  $lgpd$Autorizo a Bem Aviv (distribuidor independente EKO'7) a coletar e tratar meus dados pessoais (nome, nome social, WhatsApp, e-mail, data de nascimento, endereço e localização) e as informações de saúde e bem-estar que eu responder nesta pesquisa, que são dados pessoais sensíveis, nos termos da Lei nº 13.709/2018 (LGPD).

Finalidade: entrar em contato comigo por WhatsApp, telefone ou e-mail, agendar a consultoria gratuita de ergonomia do sono, apresentar produtos e serviços e enviar comunicações relacionadas.

Compartilhamento: meus dados poderão ser compartilhados com a EKO'7 e com a equipe de distribuição, somente para essa finalidade. Eles não serão vendidos.

Meus direitos: posso, a qualquer momento, pedir acesso, correção, anonimização, portabilidade ou eliminação dos meus dados, ou revogar este consentimento, falando com quem me atendeu.$lgpd$,
  true
)
on conflict (versao) do nothing;

-- ---------------------------------------------------------------------------
-- Pesquisas
-- ---------------------------------------------------------------------------
do $$
declare
  v_id uuid;
begin
  -- 1) Saúde, Sono e Longevidade (versão nova, método CIS)
  if not exists (select 1 from public.bemaviv_pesquisas where slug = 'saude-sono-longevidade') then
    insert into public.bemaviv_pesquisas (nome, slug, descricao)
    values (
      'Saúde, Sono e Longevidade',
      'saude-sono-longevidade',
      'Diagnóstico PPS (Método CIS) e convite para a consultoria gratuita de ergonomia do sono.'
    )
    returning id into v_id;

    insert into public.bemaviv_pesquisa_perguntas (pesquisa_id, ordem, secao, texto, tipo, opcoes, obrigatoria)
    values
      (v_id, 1, 'Sintomas e qualidade de vida',
       'Marque os que você ou seu cônjuge apresentam', 'multipla',
       '["Dores na Coluna / Ciático","Pressão Alta ou Baixa","Dores de Cabeça / Enxaqueca","Fibromialgia / Dores Articulares","Problemas de Circulação","Insônia / Cansaço ao Acordar","Estresse / Ansiedade","Alergias Respiratórias / Rinite"]'::jsonb,
       false),
      (v_id, 2, 'Diagnóstico e PPS (Método CIS)',
       'De 0 a 10, qual nota você dá para a qualidade do seu sono e sua disposição ao acordar?', 'nota',
       '[]'::jsonb, true),
      (v_id, 3, 'Diagnóstico e PPS (Método CIS)',
       'Há quanto tempo você convive com esses desconfortos?', 'unica',
       '["Menos de 1 ano","De 1 a 5 anos","Mais de 5 anos"]'::jsonb, false),
      (v_id, 4, 'Diagnóstico e PPS (Método CIS)',
       'O quanto isso tem impedido você de ter mais energia com sua família ou no trabalho?', 'unica',
       '["Pouco","Moderadamente","Muito"]'::jsonb, false),
      (v_id, 5, 'Ergonomia e tecnologia',
       'Idade do seu sistema de descanso (colchão) atual', 'unica',
       '["0 a 3 anos","3 a 5 anos","Mais de 5 anos"]'::jsonb, false),
      (v_id, 6, 'Ergonomia e tecnologia',
       'Seu colchão possui tecnologias integradas (Magnetismo / IVL)?', 'unica',
       '["Sim","Não","Não sei informar"]'::jsonb, false),
      (v_id, 7, 'Convite e agendamento',
       'Deseja receber nossa consultoria presencial gratuita?', 'unica',
       '["Sim, tenho interesse","Agora não"]'::jsonb, true),
      (v_id, 8, 'Convite e agendamento',
       'Melhor dia e horário', 'data_hora',
       '[]'::jsonb, false);
  end if;

  -- 2) Saúde e Bem-estar (versão do papel, porta a porta)
  if not exists (select 1 from public.bemaviv_pesquisas where slug = 'saude-bem-estar') then
    insert into public.bemaviv_pesquisas (nome, slug, descricao)
    values (
      'Saúde e Bem-estar',
      'saude-bem-estar',
      'Pesquisa curta de sintomas, idade do colchão e agendamento.'
    )
    returning id into v_id;

    insert into public.bemaviv_pesquisa_perguntas (pesquisa_id, ordem, secao, texto, tipo, opcoes, obrigatoria)
    values
      (v_id, 1, 'Colchão',
       'A quanto tempo tem o seu colchão?', 'texto',
       '[]'::jsonb, false),
      (v_id, 2, 'Colchão',
       'Mag e IVL?', 'texto',
       '[]'::jsonb, false),
      (v_id, 3, 'Sintomas',
       'Quais destes sintomas você ou seu cônjuge sentem ou têm?', 'multipla',
       '["Dores na coluna ou nervo ciático","Pressão Alta ou Baixa","Dores de cabeça","Distúrbio do sono","Estresse","Processos alérgicos respiratórios","Problemas de circulação","Disfunção intestinal","Fibromialgia","Artrite, artrose, osteoporose e/ou reumatismo"]'::jsonb,
       false),
      (v_id, 4, 'Agendamento',
       'Melhor período', 'unica',
       '["Manhã","Tarde","Noite"]'::jsonb, false),
      (v_id, 5, 'Agendamento',
       'Dia e hora', 'data_hora',
       '[]'::jsonb, false);
  end if;
end;
$$;
