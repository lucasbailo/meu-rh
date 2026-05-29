import Link from "next/link"
import { requireUser } from "@/lib/supabase/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Briefcase, FileText, Settings } from "lucide-react"
import { LogoutButton } from "@/components/logout-button"

export default async function HomePage() {
  const user = await requireUser()

  const sections: Array<{
    href: string
    title: string
    description: string
    icon: React.ReactNode
    adminOnly?: boolean
  }> = [
    {
      href: "/candidates",
      title: "Candidatos",
      description: "Anexar, listar e analisar currículos",
      icon: <FileText className="h-5 w-5" />,
    },
    {
      href: "/jobs",
      title: "Vagas",
      description: "Cadastrar vagas e fazer matching com candidatos",
      icon: <Briefcase className="h-5 w-5" />,
    },
    {
      href: "/settings/users",
      title: "Usuários",
      description: "Convidar recrutadores e gerenciar acesso",
      icon: <Users className="h-5 w-5" />,
      adminOnly: true,
    },
    {
      href: "/settings",
      title: "Configurações",
      description: "Tags, notificações e LGPD",
      icon: <Settings className="h-5 w-5" />,
    },
  ]

  const visible = sections.filter(
    (s) => !s.adminOnly || user.profile.role === "admin",
  )

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-6 md:p-10">
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Meu RH</h1>
          <p className="text-muted-foreground mt-1">
            Olá, {user.profile.fullName}{" "}
            <Badge variant="secondary" className="ml-1 align-middle">
              {user.profile.role}
            </Badge>
          </p>
        </div>
        <LogoutButton />
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="hover:border-primary/40 hover:shadow-sm transition">
              <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                <div className="rounded-md bg-muted p-2">{s.icon}</div>
                <CardTitle className="text-base">{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm">
                {s.description}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <p className="text-muted-foreground mt-12 text-xs">
        Versão inicial. As telas internas serão implementadas nas próximas fases
        — veja{" "}
        <code className="font-mono">analise-curriculo.md</code> na raiz do
        repositório.
      </p>
    </main>
  )
}
