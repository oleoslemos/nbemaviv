-- nbemaviv — padroniza os dados do perfil direto no banco
--   nome      → MAIÚSCULAS, sem espaços sobrando
--   usuario   → minúsculas
--   email     → minúsculas
--   whatsapp  → só dígitos
-- Vale para qualquer insert/update, venha de onde vier. Pode ser executado mais de uma vez.

create or replace function public.bemaviv_normalizar_perfil()
returns trigger
language plpgsql
as $$
begin
  new.nome := upper(regexp_replace(btrim(new.nome), '\s+', ' ', 'g'));
  new.usuario := nullif(lower(btrim(new.usuario)), '');
  new.email := nullif(lower(btrim(new.email)), '');
  new.whatsapp := nullif(regexp_replace(coalesce(new.whatsapp, ''), '\D', '', 'g'), '');
  return new;
end;
$$;

drop trigger if exists bemaviv_perfis_normalizar on public.bemaviv_perfis;
create trigger bemaviv_perfis_normalizar
  before insert or update on public.bemaviv_perfis
  for each row execute function public.bemaviv_normalizar_perfil();

-- Padroniza quem já existe (o gatilho acima faz o trabalho).
update public.bemaviv_perfis set nome = nome;
