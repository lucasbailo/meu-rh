import Link from "next/link"
import { notFound } from "next/navigation"
import { asc, desc, eq } from "drizzle-orm"
import { ArrowLeft } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import {
  applicationEvents,
  applications,
  candidates,
  jobs,
  profiles,
  resumeAnalyses,
} from "@/db/schema"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { KanbanBoard } from "./kanban-board"
import type { ApplicationCard, EventEntry, Stage } from "./types"

export default async function PipelinePage(props: {
  params: Promise<{ id: string }>
}) {
  await requireUser()
  const { id } = await props.params

  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1)
  if (!job) notFound()

  const rows = await db
    .select({
      applicationId: applications.id,
      stage: applications.stage,
      outcome: applications.outcome,
      matchScore: applications.matchScore,
      matchReasoning: applications.matchReasoning,
      notes: applications.notes,
      candidateId: candidates.id,
      candidateName: candidates.fullName,
      candidateEmail: candidates.email,
      skills: resumeAnalyses.skills,
      seniority: resumeAnalyses.seniorityEstimate,
      createdAt: applications.createdAt,
    })
    .from(applications)
    .innerJoin(candidates, eq(candidates.id, applications.candidateId))
    .leftJoin(resumeAnalyses, eq(resumeAnalyses.candidateId, candidates.id))
    .where(eq(applications.jobId, id))
    .orderBy(desc(applications.matchScore), asc(applications.createdAt))

  const events = await db
    .select({
      id: applicationEvents.id,
      applicationId: applicationEvents.applicationId,
      userId: applicationEvents.userId,
      userName: profiles.fullName,
      fromStage: applicationEvents.fromStage,
      toStage: applicationEvents.toStage,
      outcome: applicationEvents.outcome,
      note: applicationEvents.note,
      createdAt: applicationEvents.createdAt,
    })
    .from(applicationEvents)
    .innerJoin(
      applications,
      eq(applications.id, applicationEvents.applicationId),
    )
    .leftJoin(profiles, eq(profiles.id, applicationEvents.userId))
    .where(eq(applications.jobId, id))
    .orderBy(desc(applicationEvents.createdAt))

  const cards: ApplicationCard[] = rows.map((r) => ({
    applicationId: r.applicationId,
    candidateId: r.candidateId,
    candidateName: r.candidateName,
    candidateEmail: r.candidateEmail,
    stage: r.stage as Stage,
    outcome: r.outcome,
    matchScore: r.matchScore,
    matchReasoning: r.matchReasoning,
    notes: r.notes,
    skills: r.skills ?? [],
    seniority: r.seniority,
  }))

  const eventsByApplication = new Map<string, EventEntry[]>()
  for (const ev of events) {
    const list = eventsByApplication.get(ev.applicationId) ?? []
    list.push({
      id: ev.id,
      userName: ev.userName,
      fromStage: ev.fromStage,
      toStage: ev.toStage,
      outcome: ev.outcome,
      note: ev.note,
      createdAt: ev.createdAt.toISOString(),
    })
    eventsByApplication.set(ev.applicationId, list)
  }

  return (
    <main className="mx-auto w-full max-w-[1400px] flex-1 p-6 md:p-10">
      <Link
        href={`/jobs/${id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar para a vaga
      </Link>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Pipeline · {job.title}
          </h1>
          <p className="text-muted-foreground text-sm">
            Arraste os cards entre as colunas. {cards.length} candidato(s) na
            vaga.
          </p>
        </div>
        <Badge
          variant={job.status === "open" ? "secondary" : "outline"}
          className={
            job.status === "open" ? "bg-emerald-100 text-emerald-700" : ""
          }
        >
          {job.status === "open" ? "Aberta" : "Fechada"}
        </Badge>
      </header>

      <KanbanBoard
        cards={cards}
        eventsByApplication={Object.fromEntries(eventsByApplication)}
      />
    </main>
  )
}
