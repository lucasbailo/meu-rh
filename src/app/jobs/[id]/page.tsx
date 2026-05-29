import Link from "next/link"
import { notFound } from "next/navigation"
import { and, asc, desc, eq, sql } from "drizzle-orm"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArrowLeft, KanbanSquare, Pencil } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import {
  applications,
  candidates,
  jobs,
  resumeAnalyses,
} from "@/db/schema"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { JobActionsBar } from "./actions-bar"
import { PendingAutoRefresh } from "@/app/candidates/[id]/pending-refresh"

export default async function JobDetailPage(props: {
  params: Promise<{ id: string }>
}) {
  await requireUser()
  const { id } = await props.params

  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1)
  if (!job) notFound()

  const ranked = await db
    .select({
      applicationId: applications.id,
      candidateId: candidates.id,
      candidateName: candidates.fullName,
      candidateEmail: candidates.email,
      stage: applications.stage,
      matchScore: applications.matchScore,
      matchReasoning: applications.matchReasoning,
      seniority: resumeAnalyses.seniorityEstimate,
      skills: resumeAnalyses.skills,
      createdAt: applications.createdAt,
    })
    .from(applications)
    .innerJoin(candidates, eq(candidates.id, applications.candidateId))
    .leftJoin(resumeAnalyses, eq(resumeAnalyses.candidateId, candidates.id))
    .where(eq(applications.jobId, id))
    .orderBy(
      sql`${applications.matchScore} IS NULL`,
      desc(applications.matchScore),
      asc(applications.createdAt),
    )

  const pendingMatching = ranked.filter((r) => r.matchScore === null).length
  const totalAnalyzedCandidates = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(candidates)
    .innerJoin(
      resumeAnalyses,
      and(
        eq(resumeAnalyses.candidateId, candidates.id),
        eq(resumeAnalyses.status, "done"),
      ),
    )
  const eligibleCount =
    (totalAnalyzedCandidates[0]?.c ?? 0) -
    ranked.filter((r) => r.matchScore !== null).length -
    pendingMatching

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-6 md:p-10">
      <Link
        href="/jobs"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {job.title}
            </h1>
            <Badge
              variant={job.status === "open" ? "secondary" : "outline"}
              className={
                job.status === "open"
                  ? "bg-emerald-100 text-emerald-700"
                  : ""
              }
            >
              {job.status === "open" ? "Aberta" : "Fechada"}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {job.seniority ? `Senioridade: ${job.seniority}` : "Qualquer senioridade"}{" "}
            · Criada em{" "}
            {format(job.createdAt, "dd/MM/yyyy", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/jobs/${id}/pipeline`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <KanbanSquare className="mr-2 h-4 w-4" />
            Pipeline
          </Link>
          <Link
            href={`/jobs/${id}/edit`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </Link>
          <JobActionsBar
            jobId={id}
            status={job.status}
            eligibleCount={Math.max(0, eligibleCount)}
            pendingMatching={pendingMatching}
          />
        </div>
      </header>

      {pendingMatching > 0 && <PendingAutoRefresh />}

      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vaga</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            {job.description && (
              <div>
                <p className="text-muted-foreground text-xs uppercase">
                  Descrição
                </p>
                <p className="mt-1 whitespace-pre-line">{job.description}</p>
              </div>
            )}
            {job.requirements && (
              <>
                <Separator />
                <div>
                  <p className="text-muted-foreground text-xs uppercase">
                    Requisitos
                  </p>
                  <p className="mt-1 whitespace-pre-line">{job.requirements}</p>
                </div>
              </>
            )}
            {job.requiredSkills.length > 0 && (
              <>
                <Separator />
                <div>
                  <p className="text-muted-foreground text-xs uppercase">
                    Skills obrigatórias
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {job.requiredSkills.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Candidatos ({ranked.length})
              </CardTitle>
              {pendingMatching > 0 && (
                <Badge variant="outline" className="text-muted-foreground">
                  {pendingMatching} em análise
                </Badge>
              )}
            </div>
            <CardDescription>
              Ranqueados pelo match score atribuído pela IA.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {ranked.length === 0 ? (
              <EmptyMatches eligibleCount={Math.max(0, eligibleCount)} />
            ) : (
              ranked.map((r) => <CandidateRow key={r.applicationId} row={r} />)
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function CandidateRow({
  row,
}: {
  row: {
    applicationId: string
    candidateId: string
    candidateName: string
    candidateEmail: string | null
    stage: string
    matchScore: number | null
    matchReasoning: string | null
    seniority: string | null
    skills: string[] | null
  }
}) {
  return (
    <Link
      href={`/candidates/${row.candidateId}`}
      className="hover:bg-muted/50 grid gap-1 rounded-md border p-3 transition"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">
            {row.candidateName || "(sem nome)"}
          </p>
          {row.candidateEmail && (
            <p className="text-muted-foreground truncate text-xs">
              {row.candidateEmail}
            </p>
          )}
        </div>
        <ScoreBadge score={row.matchScore} />
      </div>
      {row.matchReasoning && (
        <p className="text-muted-foreground line-clamp-2 text-xs">
          {row.matchReasoning}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1 text-xs">
        {row.seniority && <Badge variant="outline">{row.seniority}</Badge>}
        {(row.skills ?? []).slice(0, 4).map((s) => (
          <Badge key={s} variant="secondary">
            {s}
          </Badge>
        ))}
      </div>
    </Link>
  )
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Analisando…
      </Badge>
    )
  }
  const tone =
    score >= 80
      ? "bg-emerald-100 text-emerald-700"
      : score >= 60
        ? "bg-amber-100 text-amber-700"
        : "bg-rose-100 text-rose-700"
  return <Badge className={tone}>{score}</Badge>
}

function EmptyMatches({ eligibleCount }: { eligibleCount: number }) {
  return (
    <div className="text-muted-foreground rounded-md border-2 border-dashed p-6 text-center text-sm">
      Nenhum candidato vinculado a esta vaga ainda.
      {eligibleCount > 0 ? (
        <p className="mt-1">
          Há <strong>{eligibleCount}</strong> candidato(s) com análise pronta —
          clique em <strong>Analisar candidatos</strong> para ranquear.
        </p>
      ) : (
        <p className="mt-1">
          Anexe currículos primeiro em{" "}
          <Link href="/candidates" className="underline">
            Candidatos
          </Link>
          .
        </p>
      )}
    </div>
  )
}
