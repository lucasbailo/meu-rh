"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { applications, applicationEvents } from "@/db/schema"
import { requireUser } from "@/lib/supabase/auth"

const VALID_STAGES = [
  "new",
  "screening",
  "interview_scheduled",
  "interview_done",
  "waiting_feedback",
  "finalized",
] as const
type Stage = (typeof VALID_STAGES)[number]
type Outcome = "pending" | "approved" | "rejected"

export type MoveStageResult =
  | { ok: true }
  | { ok: false; error: string; needsOutcome?: boolean }

export async function moveApplicationStageAction(input: {
  applicationId: string
  toStage: Stage
  outcome?: Outcome
  note?: string
}): Promise<MoveStageResult> {
  const user = await requireUser()
  if (!VALID_STAGES.includes(input.toStage)) {
    return { ok: false, error: "Estágio inválido" }
  }

  const [current] = await db
    .select({
      id: applications.id,
      jobId: applications.jobId,
      stage: applications.stage,
      outcome: applications.outcome,
    })
    .from(applications)
    .where(eq(applications.id, input.applicationId))
    .limit(1)

  if (!current) return { ok: false, error: "Candidatura não encontrada" }
  if (current.stage === input.toStage) return { ok: true }

  // Finalizar exige outcome
  if (input.toStage === "finalized" && !input.outcome) {
    return {
      ok: false,
      error: "É necessário informar o resultado para finalizar",
      needsOutcome: true,
    }
  }

  const nextOutcome: Outcome =
    input.toStage === "finalized"
      ? (input.outcome ?? "pending")
      : input.toStage === "new"
        ? "pending"
        : current.outcome

  await db
    .update(applications)
    .set({
      stage: input.toStage,
      outcome: nextOutcome,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, input.applicationId))

  await db.insert(applicationEvents).values({
    applicationId: input.applicationId,
    userId: user.profile.id,
    fromStage: current.stage,
    toStage: input.toStage,
    outcome: input.toStage === "finalized" ? input.outcome : null,
    note: input.note ?? null,
  })

  revalidatePath(`/jobs/${current.jobId}/pipeline`)
  revalidatePath(`/jobs/${current.jobId}`)
  return { ok: true }
}

export async function updateApplicationNotesAction(input: {
  applicationId: string
  notes: string
}) {
  await requireUser()
  const [current] = await db
    .select({ jobId: applications.jobId })
    .from(applications)
    .where(eq(applications.id, input.applicationId))
    .limit(1)
  if (!current) return
  await db
    .update(applications)
    .set({ notes: input.notes, updatedAt: new Date() })
    .where(eq(applications.id, input.applicationId))
  revalidatePath(`/jobs/${current.jobId}/pipeline`)
}
