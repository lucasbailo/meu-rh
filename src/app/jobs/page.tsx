import Link from "next/link"
import { ArrowLeft, Briefcase, Plus } from "lucide-react"
import { desc, eq, sql } from "drizzle-orm"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import { applications, jobs } from "@/db/schema"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default async function JobsPage() {
  await requireUser()

  const rows = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      description: jobs.description,
      requiredSkills: jobs.requiredSkills,
      seniority: jobs.seniority,
      status: jobs.status,
      createdAt: jobs.createdAt,
      candidateCount: sql<number>`count(${applications.id})::int`.as(
        "candidate_count",
      ),
    })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .groupBy(jobs.id)
    .orderBy(desc(jobs.createdAt))

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-6 md:p-10">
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

      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Vagas</h1>
          <p className="text-muted-foreground text-sm">
            {rows.length} vaga(s)
          </p>
        </div>
        <Link
          href="/jobs/new"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nova vaga
        </Link>
      </header>

      {rows.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed p-12 text-center">
          <Briefcase className="text-muted-foreground mx-auto mb-3 h-10 w-10" />
          <h2 className="text-base font-medium">Nenhuma vaga cadastrada</h2>
          <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-sm">
            Crie uma vaga para descrever requisitos e pedir à IA para ranquear
            seus candidatos por aderência.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <Link key={row.id} href={`/jobs/${row.id}`}>
              <Card className="hover:border-primary/40 hover:shadow-sm transition">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{row.title}</CardTitle>
                    <Badge
                      variant={row.status === "open" ? "secondary" : "outline"}
                      className={
                        row.status === "open"
                          ? "bg-emerald-100 text-emerald-700"
                          : ""
                      }
                    >
                      {row.status === "open" ? "Aberta" : "Fechada"}
                    </Badge>
                  </div>
                  {row.description && (
                    <CardDescription className="line-clamp-2">
                      {row.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="grid gap-2 text-xs">
                  <div className="flex flex-wrap gap-1">
                    {(row.requiredSkills ?? []).slice(0, 4).map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                    {(row.requiredSkills?.length ?? 0) > 4 && (
                      <Badge variant="outline">
                        +{(row.requiredSkills?.length ?? 0) - 4}
                      </Badge>
                    )}
                  </div>
                  <div className="text-muted-foreground flex items-center justify-between">
                    <span>
                      {row.seniority ? `Senioridade: ${row.seniority}` : "Qualquer senioridade"}
                    </span>
                    <span>
                      {row.candidateCount}{" "}
                      {row.candidateCount === 1
                        ? "candidato"
                        : "candidatos"}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    Criada em{" "}
                    {format(row.createdAt, "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
