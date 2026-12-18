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
- Etapa 1 pronta: login, perfis, papéis, página de teste do evento.
- Cadastro de usuários pelo administrador (tela + função `bemaviv-usuarios`): implementado, com editar e desativar; migrations até a 0005.
- Etapa 2 (painel de eventos + QR code): implementada; migration 0006. Falta testar com dados reais.
- Próximas: formulário público do evento (hoje `/e/:slug` é só uma página de teste), pesquisa de rua, aprovação/sincronização.
- Redesenho visual (17/12/2026): identidade Bem Aviv (azul #0d5aae, verde #6caf1d, verde claro #96c660, azul claro #80add7, fundo #e5eef2; só tema claro), fonte Plus Jakarta Sans, ícones lucide-react, menu lateral no computador e barra inferior no celular, telas divididas por rota. Tokens em `tailwind.config.js` e componentes em `src/index.css` e `src/components/ui.tsx`. O símbolo em `src/components/Marca.tsx` é provisório: trocar pelo logo oficial.
- Eventos: administrador e distribuidor criam; distribuidor edita/pausa só os próprios (migration 0007). Representante só consulta.
- Redesenho das tabelas: adiado pelo Leonardo (ainda não sabe o que ajustar).

## Fluxo com mais de uma conta
1. A fonte da verdade é o repositório no GitHub (oleoslemos/nbemaviv), não o chat.
2. Ao terminar uma sessão: baixe o zip entregue, faça commit e atualize "Onde estamos" acima.
3. Ao começar em outra conta: envie o zip atual (ou este arquivo) e diga qual é a tarefa.

## Visual (17/12)
- Referência de projeto: tela 1920x1080. `html` usa 16px e cai para 14px a partir de 1024px (`src/index.css`), então todo o `rem` escala junto.
- Direção: leve e sutil. Cartões brancos com borda fina, sombras suaves, títulos `font-semibold`, sem degradês fortes.
- Logo oficial em `public/logo-bem-aviv.png` (fundo transparente) e folhas em `public/folhas.png`. Use `<Marca />` e `<Folhas />`. Ícones do app e favicon são PNG (`icone-*.png`).

## Pré-cadastro e acompanhamento (18/12)
- Quem responde o formulário vira PRÉ-CADASTRO (`bemaviv_contatos`), ainda não é cliente. Etapas (`status`): novo > em_contato > agendado > apresentacao_feita > cliente_colchao | cliente_acessorios | conscientizacao | descartado.
- Histórico de contatos em `bemaviv_acompanhamentos` (tipo, anotação, etapa, próximo contato, quem fez). Tela `/contatos` e `/contatos/:id`; painel mostra "Para contatar hoje".
- Agenda (regras em `bemaviv_regras_agenda()`): 08h às 20h, de hora em hora, 3h de intervalo entre agendamentos do mesmo responsável, até 30 dias, horário de Brasília. Fonte da verdade: `bemaviv_contatos.agendado_para`.
- Acesso: administrador e distribuidor veem todos os pré-cadastros; representante só os seus. Só o responsável (dono do evento) ou o administrador altera. Tudo passa por funções `security definer` (migration 0012).
- Falta: aviso automático por WhatsApp (precisa de API do WhatsApp), aprovação/sincronização com `bem_aviv_clients`, pesquisa de rua.
