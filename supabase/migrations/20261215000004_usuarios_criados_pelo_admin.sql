-- nbemaviv — usuários criados pelo administrador
-- Acrescenta nome de usuário (login alternativo ao e-mail) e WhatsApp (envio do link de acesso).
-- Pode ser executado mais de uma vez.

alter table public.bemaviv_perfis
  add column if not exists usuario text,
  add column if not exists whatsapp text;

alter table public.bemaviv_perfis drop constraint if exists bemaviv_perfis_usuario_formato;
alter table public.bemaviv_perfis
  add constraint bemaviv_perfis_usuario_formato
  check (usuario is null or usuario ~ '^[a-z0-9._-]{3,30}$');

-- WhatsApp sempre com DDI 55 + DDD + número, só dígitos (12 ou 13 dígitos).
alter table public.bemaviv_perfis drop constraint if exists bemaviv_perfis_whatsapp_formato;
alter table public.bemaviv_perfis
  add constraint bemaviv_perfis_whatsapp_formato
  check (whatsapp is null or whatsapp ~ '^55[0-9]{10,11}$');

create unique index if not exists bemaviv_perfis_usuario_unico
  on public.bemaviv_perfis (usuario)
  where usuario is not null;
