# 💸 Gastos

Aplicativo pessoal e familiar de controle de gastos, estilo Apple, feito em Next.js (PWA instalável no iPhone, Android e computador).

## O que ele faz

- **Lançamento de todas as formas**: formulário rápido, **foto de nota/cupom** (a IA lê valor, estabelecimento e categoria), **chat em linguagem natural** ("almoço 54 no Fogo de Chão ontem, crédito Nubank em 2x"), **voz** (microfone) e **importação de extrato** (CSV/OFX do banco, com categorização automática e detecção de duplicatas).
- **Receitas e saldo do mês**, **orçamentos por categoria** com barras de progresso, **contas recorrentes/assinaturas** lançadas automaticamente, **cartões de crédito** com fatura (fechamento/vencimento) e **parcelamentos**.
- **Relatórios**: gastos por categoria (rosca), evolução de 6 meses, comparativos, gastos por pessoa, **insights de IA** e exportação **CSV/PDF**.
- **Família**: cada pessoa com seu login, lançando na mesma "casa", com identificação de quem gastou (requer Supabase).
- **Tema claro/escuro automático**, interface 100% em português, valores em R$.

## Modos de funcionamento

| Modo | Como ativa | Dados |
|---|---|---|
| **Local** (padrão) | Nenhuma configuração | Ficam no aparelho (localStorage). Sem login, sem sincronização. |
| **Nuvem + família** | Configurar Supabase (abaixo) | Sincronizados entre aparelhos, login por e-mail/senha, casa compartilhada. |

A IA (foto, chat, importação, insights) é independente do modo — basta a chave da Anthropic.

## Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## 1) Ativar a IA (foto de nota, chat, insights)

1. Crie uma chave em https://console.anthropic.com → **API Keys**.
2. Copie `.env.local.example` para `.env.local` e preencha:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```
3. Reinicie o `npm run dev` (ou republique na Vercel com a variável configurada).

Custo típico: alguns centavos por nota fotografada/conversa.

## 2) Ativar nuvem + família (Supabase)

1. Crie um projeto gratuito em https://supabase.com.
2. No painel do projeto: **SQL Editor** → cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
3. Em **Project Settings → API**, copie a **URL** e a **anon public key** para o `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. (Recomendado) Em **Authentication → Providers → Email**, desative *Confirm email* para o cadastro ser imediato. Se deixar ativado, o app orienta o usuário a confirmar o e-mail antes do primeiro login.
5. Reinicie o app. Aparecerá a tela de login: crie sua conta escolhendo **Criar nova casa**. Sua família entra com **Entrar numa casa** + o código de convite (em Ajustes → Família).

## 3) Publicar na Vercel (para instalar no celular)

1. Suba o projeto para um repositório GitHub (ou use `vercel` CLI).
2. Em https://vercel.com → **New Project** → importe o repositório (framework: Next.js, sem configuração extra).
3. Em **Settings → Environment Variables**, adicione: `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (e opcionalmente `ANTHROPIC_MODEL`).
4. Deploy. O endereço `https://seu-app.vercel.app` já é um PWA.

### Instalar no iPhone
Abra o endereço no **Safari** → botão **Compartilhar** → **Adicionar à Tela de Início**.

### Instalar no Android
Abra no **Chrome** → menu ⋮ → **Instalar aplicativo**.

## Backup

Em **Ajustes → Exportar dados** você baixa um CSV de todos os lançamentos ou um backup completo em JSON. No modo local, faça isso periodicamente (os dados vivem só no navegador do aparelho).

## Estrutura

```
src/
  app/            páginas (App Router) e rotas de IA em app/api/ai/*
  components/     ui/ (design system iOS), add/ (fluxos de lançamento),
                  dashboard/, transactions/, reports/, settings/, auth/
  lib/            types, format (R$/datas), defaults (categorias),
                  data/ (repos local e nuvem), state/ (contexts), ai (cliente IA)
supabase/schema.sql   esquema do banco (tabelas, RLS, RPCs)
scripts/gen-icons.mjs gera os ícones do PWA (npm run icons)
```
