# nbemaviv

Sistema de **pesquisa de rua** e **cadastro em eventos (QR code)** da Bem Aviv.
React + Vite + TypeScript + Tailwind, Supabase (Auth + Postgres) e deploy na Vercel.

- Repositório: https://github.com/oleoslemos/nbemaviv
- Produção: https://nbemaviv.vercel.app
- Banco: projeto Supabase **bemaviv**

## Regras do projeto

- Toda tabela nova: nome em português com prefixo `bemaviv_` (ex.: `bemaviv_eventos`).
- Tabelas do sistema antigo continuam como `bem_aviv_*` (veja `docs/migracao-financeiro-ls.md`).
- Respostas da pesquisa ficam em `bemaviv_contatos` / `bemaviv_respostas`, separadas do sistema antigo.
  Só vão para `bem_aviv_clients` depois de aprovadas (`status = 'aprovado'` → `'sincronizado'`).
- O visitante do QR code nunca acessa tabelas: só chama funções do banco que validam o evento
  (ativo, dentro de `valido_de`/`valido_ate`, com vagas).

## Primeira configuração

1. **Instalar**
   ```bash
   npm install
   cp .env.example .env.local   # preencha URL e anon key do projeto bemaviv
   ```
2. **Banco**: no Supabase (projeto **bemaviv**) → SQL Editor, rode em ordem os arquivos de
   `supabase/migrations/` (`...0001` até `...0006`). Ou, com a CLI: `supabase db push`.
3. **Primeiro administrador**: crie o usuário em Authentication → Users e rode (trocando o e-mail):
   ```sql
   update public.bemaviv_perfis
   set papel = 'administrador', ativo = true
   where email = 'seu-email@exemplo.com';
   ```
   Novos usuários entram como `representante` **inativo** até um administrador liberar.
4. **Auth**: Authentication → URL Configuration → Site URL `https://nbemaviv.vercel.app`
   e, em Redirect URLs, adicione `http://localhost:5173/**`.
   Em Authentication → Sign In / Providers, **desligue "Allow new users to sign up"**: os usuários
   são criados só pelo administrador.
5. **Função de usuários** (cria usuário, gera link e faz login por nome de usuário):
   ```bash
   supabase functions deploy bemaviv-usuarios
   supabase secrets set APP_URL=https://nbemaviv.vercel.app
   ```
   (Sem a CLI: Supabase → Edge Functions → Deploy a new function, nome `bemaviv-usuarios`, colando
   `supabase/functions/bemaviv-usuarios/index.ts`.) A chave `service_role` já existe dentro da função;
   não precisa configurar nada no app.
6. **Rodar local**: `npm run dev`

## Eventos e QR code

- **Eventos** (menu): todos os usuários ativos veem a lista e o QR code; só o **administrador** cria, edita e pausa.
- Ao criar, o sistema gera o endereço `/e/<nome>-<código>` e o QR code, que dá para **baixar em PNG**, copiar o link ou **imprimir como cartaz**.
- O endereço não muda depois de criado (o QR já impresso continua valendo). Com cadastros feitos, a pesquisa do evento não pode ser trocada.
- Evento não é apagado: use **Pausar**. O QR code só aceita cadastros com o evento aberto (dentro da validade, ativo e com vagas).
- `VITE_APP_URL` define o endereço usado no QR code; sem ela, vale o endereço em que o painel está aberto.

## Como os usuários entram

1. O administrador abre **Usuários → Novo usuário** (nome, usuário, WhatsApp, e-mail e papel; todos obrigatórios).
   Nome é salvo em MAIÚSCULAS e usuário em minúsculas. Em **Editar** muda os dados; **Desativar** bloqueia o login
   e esconde a pessoa da lista (dá para reativar em "Mostrar desativados").
2. O sistema cria o usuário já liberado e mostra o botão **Enviar pelo WhatsApp** (mensagem pronta com o link).
3. A pessoa abre o link (`/definir-senha`, uso único), cria a senha e já entra.
4. Login em `/entrar` com **e-mail ou usuário** + senha. Link vencido: **Usuários → Novo link**.

## Publicar (Git + Vercel)

```bash
git init
git add .
git commit -m "config inicial"
git branch -M main
git remote add origin https://github.com/oleoslemos/nbemaviv.git
git push -u origin main
```

Na Vercel: importe o repositório, **Application Preset = Vite**, nome do projeto `nbemaviv`.
Em Environment Variables, cadastre `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_APP_URL`.
Use somente a chave **anon**. Nunca a `service_role`.

## Estrutura

```
src/                         app React (rotas: /e/:slug público, /entrar, /definir-senha, /painel, /usuarios)
supabase/functions/          função bemaviv-usuarios (criar usuário, novo link, login por usuário)
supabase/migrations/         esquema, RLS, funções públicas e dados iniciais
docs/                        migração do sistema antigo
```

## Tabelas

| Tabela | Para quê |
| --- | --- |
| `bemaviv_perfis` | Usuário (Supabase Auth) com usuário, WhatsApp e papel: administrador, distribuidor, representante |
| `bemaviv_eventos` | Evento: slug do QR code, validade, limite de cadastros e pesquisa escolhida |
| `bemaviv_pesquisas` / `bemaviv_pesquisa_perguntas` | Pesquisas editáveis (2 modelos já cadastrados) |
| `bemaviv_contatos` | Lista de contatos (origem `evento` ou `rua`) e status de aprovação |
| `bemaviv_respostas` | Respostas da pesquisa de cada contato (JSON) |
| `bemaviv_textos_lgpd` | Texto de consentimento versionado |

## Formulário público (QR code)

`/e/<endereço-do-evento>` é a página que a pessoa abre ao ler o QR code. Não exige login e funciona primeiro no celular.

1. **Início:** nome, local e validade do evento, e como o cadastro funciona.
2. **Seus dados:** nome, WhatsApp (com máscara), e-mail e data de nascimento. Menores de 18 anos são barrados.
3. **Endereço:** CEP (a rua, o bairro e a cidade vêm do ViaCEP) e localização por GPS, ambos opcionais.
4. **Pesquisa:** perguntas da pesquisa escolhida no evento (marcar uma ou várias, nota de 0 a 10, texto, data e hora).
5. **Confirmação:** resumo, texto da LGPD e aceite obrigatório. **Nada é enviado antes do aceite.**

O passo atual fica na barra de endereço (`?p=2`), então o botão "voltar" do celular volta um passo sem perder o que foi digitado.
Ao enviar, o banco recebe uma única chamada (`bemaviv_registrar_cadastro_publico`): contato e respostas juntos.
O mesmo WhatsApp não se cadastra duas vezes no mesmo evento, e um campo-isca invisível descarta robôs.

## Marca e instalação no celular

Logo oficial em `public/` (`logo.png`, `logo-simples.png`, `icone-folhas.png`) e ícones do app em `icon-192.png`, `icon-512.png` e
`apple-touch-icon.png`. O `manifest.webmanifest` permite instalar o sistema na tela inicial do celular.

## Próximas etapas

1. ~~Login e perfis (Supabase Auth)~~ feito
2. ~~Painel de eventos e QR code~~ feito
3. ~~Formulário público `/e/:slug` (CEP, GPS, LGPD e pesquisa)~~ feito
4. Lista de contatos e aprovação
5. Pesquisa de rua para usuários logados
6. Sincronização com `bem_aviv_clients`
