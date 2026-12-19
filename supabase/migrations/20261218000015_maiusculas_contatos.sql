-- nbemaviv — todo texto do cadastro do contato fica em MAIÚSCULAS no banco
-- (nome, nome social, rua, número, complemento, bairro, cidade, UF, ponto de referência e indicação).
-- O e-mail continua sempre em minúsculas.
-- Vale para qualquer origem do cadastro (QR code, pesquisa de rua ou digitado à mão).
-- Não altera os registros que já existem: só vale para novos cadastros e para alterações.

create or replace function public.bemaviv_normalizar_contato()
returns trigger
language plpgsql
as $$
declare
  v_ajusta constant text := '\s+';
begin
  new.nome := upper(regexp_replace(trim(new.nome), v_ajusta, ' ', 'g'));
  new.nome_social := nullif(upper(regexp_replace(trim(coalesce(new.nome_social, '')), v_ajusta, ' ', 'g')), '');
  new.email := nullif(lower(trim(coalesce(new.email, ''))), '');
  new.logradouro := nullif(upper(regexp_replace(trim(coalesce(new.logradouro, '')), v_ajusta, ' ', 'g')), '');
  new.numero := nullif(upper(trim(coalesce(new.numero, ''))), '');
  new.complemento := nullif(upper(regexp_replace(trim(coalesce(new.complemento, '')), v_ajusta, ' ', 'g')), '');
  new.bairro := nullif(upper(regexp_replace(trim(coalesce(new.bairro, '')), v_ajusta, ' ', 'g')), '');
  new.cidade := nullif(upper(regexp_replace(trim(coalesce(new.cidade, '')), v_ajusta, ' ', 'g')), '');
  new.uf := nullif(upper(trim(coalesce(new.uf, ''))), '');
  new.ponto_referencia := nullif(upper(regexp_replace(trim(coalesce(new.ponto_referencia, '')), v_ajusta, ' ', 'g')), '');
  new.referencia := nullif(upper(regexp_replace(trim(coalesce(new.referencia, '')), v_ajusta, ' ', 'g')), '');
  return new;
end;
$$;

drop trigger if exists bemaviv_contatos_normalizar on public.bemaviv_contatos;
create trigger bemaviv_contatos_normalizar
  before insert or update of nome, nome_social, email, logradouro, numero, complemento,
                              bairro, cidade, uf, ponto_referencia, referencia
  on public.bemaviv_contatos
  for each row execute function public.bemaviv_normalizar_contato();
