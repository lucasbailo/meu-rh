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

## Próximas fases

Veja a seção 7 de `analise-curriculo.md`. Em ordem:

1. ✅ Base (auth, layout, infra) — **esta fase**
2. ⏳ Upload de PDF/DOCX + listagem (RF-02, RF-03, RF-04)
3. ⏳ Análise por IA (RF-05) + edição manual (RF-13)
4. ⏳ Vagas + matching (RF-06, RF-07)
5. ⏳ Kanban do pipeline (RF-08, RF-09)
6. ⏳ Tags (RF-12), dashboard (RF-11), gerenciamento de usuários (RF-10), e-mails (RF-14)
