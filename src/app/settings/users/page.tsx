import { requireAdmin } from "@/lib/supabase/auth"
import { ComingSoon } from "@/components/coming-soon"

export default async function UsersPage() {
  await requireAdmin()
  return (
    <ComingSoon
      title="Usuários"
      phase="Fase 6 — em desenvolvimento"
      description="Aqui o admin vai convidar novos recrutadores (via magic link do Supabase), trocar papéis (admin / recruiter) e desativar acessos sem perder o histórico."
    />
  )
}
