# Contexto do projeto (para qualquer conta do Claude)

Cole este arquivo (ou envie o zip do projeto) no início de uma conversa nova. Ele substitui a "memória",
que não é compartilhada entre contas.

## O que é
Sistema da Bem Aviv (distribuidor EKO'7, Florianópolis): pesquisa de rua (porta a porta) e cadastro em eventos
por QR code. Sem funções financeiras. Stack e passos de instalação: veja `README.md`.

## Regras fixas
- Tabelas novas: português, prefixo `bemaviv_`. Sistema antigo: `bem_aviv_*` (ver `docs/migracao-financeiro-ls.md`).
- Visitante do QR code nunca acessa tabelas: só funções do banco.
- Só chave `anon` no app. `service_role` só dentro de Edge Functions.
- Cadastro de usuário: nome em MAIÚSCULAS, usuário em minúsculas, WhatsApp com máscara (48) 9 9153-1493, e-mail obrigatório.
- Usuário desativado não aparece na lista (só em "Mostrar desativados") e não consegue entrar.
- Usuários são sempre criados pelo administrador; link de acesso enviado por WhatsApp; login por e-mail ou usuário.
- Código limpo, reaproveitado, boas práticas de UX/UI. Textos da tela em português.

## Onde estamos
- Etapa 1 pronta: login, perfis, papéis.
- Cadastro de usuários pelo administrador (tela + função `bemaviv-usuarios`): implementado, com editar e desativar; migrations até a 0005.
- Etapa 2 (painel de eventos + QR code): implementada; migration 0006. Falta testar com dados reais.
- Formulário público do QR code (`/e/:slug`): implementado em passos (dados, endereço com CEP e GPS, pesquisa, LGPD). Logo oficial aplicada.
- Próximas: lista de contatos e aprovação, pesquisa de rua, sincronização. Pendente: revisão jurídica do texto de LGPD.
- Redesenho visual (17/12/2026): identidade Bem Aviv (azul #0d5aae, verde #6caf1d, verde claro #96c660, azul claro #80add7, fundo #e5eef2; só tema claro), fonte Plus Jakarta Sans, ícones lucide-react, menu lateral no computador e barra inferior no celular, telas divididas por rota. Tokens em `tailwind.config.js` e componentes em `src/index.css` e `src/components/ui.tsx`. O símbolo em `src/components/Marca.tsx` é provisório: trocar pelo logo oficial.
- Eventos: administrador e distribuidor criam; distribuidor edita/pausa só os próprios (migration 0007). Representante só consulta.
- Redesenho das tabelas: adiado pelo Leonardo (ainda não sabe o que ajustar).

## Fluxo com mais de uma conta
1. A fonte da verdade é o repositório no GitHub (oleoslemos/nbemaviv), não o chat.
2. Ao terminar uma sessão: baixe o zip entregue, faça commit e atualize "Onde estamos" acima.
3. Ao começar em outra conta: envie o zip atual (ou este arquivo) e diga qual é a tarefa.
