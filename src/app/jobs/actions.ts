"use server"

import { after } from "next/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { and, eq, notExists } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import {
  applications,
  candidates,
  jobs,
  resumeAnalyses,
} from "@/db/schema"
import { requireUser } from "@/lib/supabase/auth"
import { matchCandidateToJob } from "@/lib/ai/analyze"

const seniorityEnum = z.enum(["junior", "pleno", "senior"])
const jobInputSchema = z.object({
  title: z.string().min(2, "Título obrigatório (mínimo 2 chars)"),
  description: z.string().default(""),
  requirements: z.string().default(""),
  requiredSkills: z.array(z.string()).default([]),
  seniority: seniorityEnum.nullable().default(null),
})

export type JobInput = z.infer<typeof jobInputSchema>

export type JobActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string }

export async function createJobAction(
  input: JobInput,
): Promise<JobActionResult> {
  const user = await requireUser()
  const parsed = jobInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }
  const [job] = await db
    .insert(jobs)
    .values({
      ...parsed.data,
      createdBy: user.profile.id,
    })
    .returning({ id: jobs.id })
  revalidatePath("/jobs")
  return { ok: true, id: job.id }
}

export async function updateJobAction(
  jobId: string,
  input: JobInput,
): Promise<JobActionResult> {
  await requireUser()
  const parsed = jobInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }
  await db
    .update(jobs)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(jobs.id, jobId))
  revalidatePath("/jobs")
  revalidatePath(`/jobs/${jobId}`)
  return { ok: true, id: jobId }
}

export async function toggleJobStatusAction(jobId: string) {
  await requireUser()
  const [job] = await db
    .select({ status: jobs.status })
    .from(jobs)
    .where(eq(jobs.id, jobId))
    .limit(1)
  if (!job) return
  const next = job.status === "open" ? "closed" : "open"
  await db
    .update(jobs)
    .set({ status: next, updatedAt: new Date() })
    .where(eq(jobs.id, jobId))
  revalidatePath("/jobs")
  revalidatePath(`/jobs/${jobId}`)
}

export async function deleteJobAction(jobId: string) {
  await requireUser()
  await db.delete(jobs).where(eq(jobs.id, jobId))
  revalidatePath("/jobs")
  redirect("/jobs")
}

export type RunMatchingResult = {
  enqueued: number
  skippedAnalyzed: number
}

export async function runMatchingAction(
  jobId: string,
): Promise<RunMatchingResult> {
  const user = await requireUser()

  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1)
  if (!job) throw new Error("Vaga não encontrada")

  // candidatos com análise concluída que ainda não têm application com essa vaga
  const eligible = await db
    .select({
      id: candidates.id,
      summary: resumeAnalyses.summary,
      skills: resumeAnalyses.skills,
      seniority: resumeAnalyses.seniorityEstimate,
      years: resumeAnalyses.yearsOfExperience,
    })
    .from(candidates)
    .innerJoin(
      resumeAnalyses,
      and(
        eq(resumeAnalyses.candidateId, candidates.id),
        eq(resumeAnalyses.status, "done"),
      ),
    )
    .where(
      notExists(
        db
          .select({ x: applications.id })
          .from(applications)
          .where(
            and(
              eq(applications.candidateId, candidates.id),
              eq(applications.jobId, jobId),
            ),
          ),
      ),
    )

  if (eligible.length === 0) {
    return { enqueued: 0, skippedAnalyzed: 0 }
  }

  // cria as applications já como `new` com match_score=null (pendente de IA)
  const inserted = await db
    .insert(applications)
    .values(
      eligible.map((c) => ({
        candidateId: c.id,
        jobId,
        stage: "new" as const,
      })),
    )
    .returning({ id: applications.id, candidateId: applications.candidateId })

  // dispara o matching em background
  after(async () => {
    for (const row of inserted) {
      const cand = eligible.find((e) => e.id === row.candidateId)
      if (!cand) continue
      try {
        const { data } = await matchCandidateToJob({
          jobTitle: job.title,
          jobDescription: job.description,
          jobRequirements: job.requirements,
          requiredSkills: job.requiredSkills,
          jobSeniority: job.seniority,
          candidateSummary: cand.summary ?? "",
          candidateSkills: cand.skills ?? [],
          candidateSeniority: cand.seniority,
          candidateYears: cand.years,
          userId: user.profile.id,
        })
        await db
          .update(applications)
          .set({
            matchScore: data.matchScore,
            matchReasoning: data.reasoning,
            updatedAt: new Date(),
          })
          .where(eq(applications.id, row.id))
      } catch (err) {
        console.error("[matching] falhou para application", row.id, err)
      }
    }
  })

  revalidatePath(`/jobs/${jobId}`)
  return { enqueued: inserted.length, skippedAnalyzed: 0 }
}

export async function removeApplicationAction(applicationId: string) {
  await requireUser()
  const [app] = await db
    .select({ jobId: applications.jobId })
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1)
  if (!app) return
  await db.delete(applications).where(eq(applications.id, applicationId))
  revalidatePath(`/jobs/${app.jobId}`)
}

