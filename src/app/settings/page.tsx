import Link from "next/link"
import { ArrowLeft, Activity, Tag, Bell, Shield, Users } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default async function SettingsPage() {
  const user = await requireUser()

  const items: Array<{
    href: string
    title: string
    description: string
    icon: React.ReactNode
    adminOnly?: boolean
    soon?: boolean
  }> = [
    {
      href: "/settings/ai-usage",
      title: "Uso da IA",
      description:
        "Chamadas ao Gemini/Groq, taxa de sucesso e ocupação da cota gratuita.",
      icon: <Activity className="h-5 w-5" />,
    },
    {
      href: "/settings/users",
      title: "Usuários",
      description: "Convidar recrutadores, mudar papéis e desativar acessos.",
      icon: <Users className="h-5 w-5" />,
      adminOnly: true,
    },
    {
      href: "/settings",
      title: "Tags de candidatos",
      description: "Catálogo de tags compartilhado (com cores e autocomplete).",
      icon: <Tag className="h-5 w-5" />,
      soon: true,
    },
    {
      href: "/settings",
      title: "Notificações por e-mail",
      description: "Quais eventos disparam e-mail (atribuição, entrevista, falhas).",
      icon: <Bell className="h-5 w-5" />,
      soon: true,
    },
    {
      href: "/settings",
      title: "LGPD",
      description: "Revisão de currículos sem movimentação há 12+ meses.",
      icon: <Shield className="h-5 w-5" />,
      soon: true,
    },
  ]

  const visible = items.filter(
    (it) => !it.adminOnly || user.profile.role === "admin",
  )

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 p-6 md:p-10">
      <Link
        href="/"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground text-sm">
          Ajustes do sistema.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((item, idx) => {
          const inner = (
            <Card
              className={
                item.soon
                  ? "opacity-60"
                  : "hover:border-primary/40 hover:shadow-sm transition"
              }
            >
              <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                <div className="bg-muted rounded-md p-2">{item.icon}</div>
                <div className="flex-1">
                  <CardTitle className="text-base">
                    {item.title}
                    {item.soon && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        em breve
                      </Badge>
                    )}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{item.description}</CardDescription>
              </CardContent>
            </Card>
          )
          return item.soon ? (
            <div key={idx}>{inner}</div>
          ) : (
            <Link key={idx} href={item.href}>
              {inner}
            </Link>
          )
        })}
      </div>
    </main>
  )
}
