-- nbemaviv — exclusão de eventos
-- Regra: administrador exclui qualquer evento; distribuidor exclui apenas os
-- que ele mesmo criou. Representante não exclui.
-- Os cadastros recebidos NÃO são apagados: bemaviv_contatos.evento_id tem
-- "on delete set null", então a pessoa continua na lista de contatos
-- (com origem "evento"), apenas sem o vínculo com o evento excluído.
-- O administrador já tem a policy "eventos: admin gerencia" (for all),
-- que cobre o delete.

create policy "eventos: distribuidor exclui os seus" on public.bemaviv_eventos
  for delete to authenticated
  using (
    public.bemaviv_papel_atual() = 'distribuidor'
    and criado_por = auth.uid()
  );
