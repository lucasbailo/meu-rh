# Meu RH

Sistema de gestão e análise de currículos com IA. Stack: **Next.js 16** (App Router) + **Supabase** (Auth + Postgres + Storage) + **Drizzle ORM** + **Gemini 2.0 Flash** (com fallback para Groq Llama 3.3 70B) + **Resend** para e-mail.

A especificação completa está em [`../analise-curriculo.md`](../analise-curriculo.md).

## Pré-requisitos

- Node.js 20.9+ (Next 16 exige).
- Conta gratuita no [Supabase](https://supabase.com), [Google AI Studio](https://aistudio.google.com/apikey), [Groq](https://console.groq.com/keys) e [Resend](https://resend.com).

## Setup

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis
cp .env.example .env.local
# Preencha .env.local com as chaves do seu projeto Supabase, Gemini, Groq e Resend.

# 3. Criar as tabelas no banco
npm run db:push
# (ou: npm run db:generate && npm run db:migrate para usar migrations versionadas)

# 4. No SQL Editor do Supabase, executar src/db/rls.sql
#    Antes, crie o bucket "resumes" em Storage -> New bucket (private).

# 5. Criar o primeiro admin (interativo)
npm run seed:admin

# 6. Subir o dev server
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) e faça login com o admin criado.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (Turbopack default) |
| `npm run build` | Build de produção |
| `npm run typecheck` | Type-check sem emitir |
| `npm run db:generate` | Gera SQL de migration a partir do schema Drizzle |
| `npm run db:migrate` | Aplica migrations pendentes |
| `npm run db:push` | Sincroniza schema direto no banco (dev) |
| `npm run db:studio` | Drizzle Studio (UI do banco) |
| `npm run seed:admin` | Cria o primeiro admin interativamente |

## Estrutura

```
src/
├── app/                  # App Router (páginas, rotas, route handlers)
│   ├── auth/callback/    # exchange do magic link do Supabase
│   ├── login/            # tela de login (e-mail + senha)
│   ├── layout.tsx
│   └── page.tsx          # dashboard inicial
├── components/
│   └── ui/               # componentes shadcn/ui
├── db/
│   ├── schema.ts         # tabelas Drizzle (profiles, candidates, jobs, ...)
│   ├── rls.sql           # políticas Row Level Security do Supabase
│   └── migrations/       # gerado por drizzle-kit
├── lib/
│   ├── supabase/         # client (browser), server, auth helpers
│   ├── ai/               # Gemini, Groq, parser PDF/DOCX, prompts, analyze()
│   ├── email/            # Resend
│   └── schemas/          # schemas Zod compartilhados
├── scripts/
│   └── seed-admin.ts
└── proxy.ts              # antigo middleware.ts (renomeado no Next 16)
```

## Status das fases

Detalhes completos na seção 7 de `../analise-curriculo.md`.

- ✅ **Fase 1 — Base** (auth, proxy, layout, dashboard, seed:admin)
- ✅ **Fase 2 — Upload + análise por IA** (RF-02 upload em lote PDF/DOCX, RF-03 listagem com filtros, RF-04 detalhe com preview PDF, RF-05 Gemini + Groq fallback)
- ✅ **Fase 3 — Vagas e matching** (RF-06 CRUD de vagas com chips de skills, RF-07 ranking IA com score 0–100, seed:jobs com 5 vagas variadas)
- ✅ **Fase 4 — Pipeline Kanban** (RF-08 drag & drop em 6 colunas com a11y, RF-09 timeline de eventos + notas)
- 🚧 **Fase 5 — Polimento** (em andamento)
  - ✅ Dashboard de uso da IA `/settings/ai-usage` (cotas Gemini + Groq, RPM, breakdown)
  - ✅ `/settings` como menu de subseções
  - ✅ Schema Zod tolerante a `null` + UI de erro amigável
  - ⏳ RF-10 Gerenciamento de usuários (admin convidar via magic link)
  - ⏳ RF-11 Dashboard inicial com métricas (recharts)
  - ⏳ RF-12 Tags personalizadas com autocomplete
  - ⏳ RF-13 Edição manual da análise da IA
  - ⏳ RF-14 Notificações por e-mail (Resend + React Email)
  - ⏳ LGPD — retenção via `pg_cron` + exportação JSON
