-- nbemaviv — pesquisa "Saúde e Bem-estar": as duas perguntas do colchão
-- passam de texto livre para escolha de uma opção.
-- Respostas já gravadas continuam como estão (ficam no cadastro como texto).

update public.bemaviv_pesquisa_perguntas q
set tipo = 'unica',
    opcoes = '["0 a 3 anos","3 a 5 anos","Mais de 5 anos"]'::jsonb
from public.bemaviv_pesquisas p
where q.pesquisa_id = p.id
  and p.slug = 'saude-bem-estar'
  and q.texto = 'A quanto tempo tem o seu colchão?';

update public.bemaviv_pesquisa_perguntas q
set tipo = 'unica',
    opcoes = '["Tem os dois","Só Mag","Só IVL","Nenhum","Não sei"]'::jsonb
from public.bemaviv_pesquisas p
where q.pesquisa_id = p.id
  and p.slug = 'saude-bem-estar'
  and q.texto = 'Mag e IVL?';
