"use server"

import { after } from "next/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import {
  candidates,
  resumeAnalyses,
  type Candidate,
} from "@/db/schema"
import { requireUser } from "@/lib/supabase/auth"
import {
  uploadResume as putToBucket,
  downloadResume,
  deleteResumeFile,
} from "@/lib/storage"
import { analyzeResume } from "@/lib/ai/analyze"

const ACCEPTED_TYPES: Record<string, "pdf" | "docx"> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
}

const MAX_BYTES = 5 * 1024 * 1024

export type UploadResult =
  | { ok: true; candidateId: string }
  | { ok: false; error: string }

export async function uploadResumeAction(
  formData: FormData,
): Promise<UploadResult> {
  const user = await requireUser()
  const file = formData.get("file")
  if (!(file instanceof File)) return { ok: false, error: "Arquivo ausente" }

  const fileType = ACCEPTED_TYPES[file.type]
  if (!fileType)
    return { ok: false, error: "Tipo não suportado (use PDF ou DOCX)" }
  if (file.size > MAX_BYTES)
    return { ok: false, error: "Arquivo maior que 5 MB" }
  if (file.size === 0) return { ok: false, error: "Arquivo vazio" }

  const buffer = await file.arrayBuffer()

  const { path } = await putToBucket({
    buffer,
    filename: file.name,
    contentType: file.type,
  })

  const [candidate] = await db
    .insert(candidates)
    .values({
      fullName: file.name.replace(/\.[^.]+$/, ""),
      resumeFilePath: path,
      originalFilename: file.name,
      fileType,
    })
    .returning()

  await db.insert(resumeAnalyses).values({
    candidateId: candidate.id,
    status: "pending",
  })

  after(async () => {
    await runAnalysis(candidate.id, user.profile.id)
  })

  revalidatePath("/candidates")
  return { ok: true, candidateId: candidate.id }
}

async function runAnalysis(candidateId: string, userId: string) {
  try {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.id, candidateId))
      .limit(1)
    if (!candidate) return

    const buffer = await downloadResume(candidate.resumeFilePath)

    const { data, provider, model } = await analyzeResume({
      buffer,
      fileType: candidate.fileType,
      userId,
    })

    await db
      .update(candidates)
      .set({
        fullName: data.fullName || candidate.fullName,
        email: data.email,
        phone: data.phone,
      })
      .where(eq(candidates.id, candidateId))

    await db
      .update(resumeAnalyses)
      .set({
        status: "done",
        summary: data.summary,
        education: data.education,
        experiences: data.experiences,
        skills: data.skills,
        languages: data.languages,
        seniorityEstimate: data.seniorityEstimate,
        yearsOfExperience: data.yearsOfExperience,
        rawModelResponse: data,
        modelUsed: `${provider}:${model}`,
        analyzedAt: new Date(),
        errorMessage: null,
      })
      .where(eq(resumeAnalyses.candidateId, candidateId))
  } catch (err) {
    console.error("[runAnalysis] falhou:", err)
    await db
      .update(resumeAnalyses)
      .set({
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message : "Erro desconhecido na análise",
      })
      .where(eq(resumeAnalyses.candidateId, candidateId))
  }
}

export async function reanalyzeCandidateAction(candidateId: string) {
  const user = await requireUser()
  await db
    .update(resumeAnalyses)
    .set({ status: "pending", errorMessage: null })
    .where(eq(resumeAnalyses.candidateId, candidateId))
  after(async () => {
    await runAnalysis(candidateId, user.profile.id)
  })
  revalidatePath(`/candidates/${candidateId}`)
  revalidatePath("/candidates")
}

export async function deleteCandidateAction(candidateId: string) {
  await requireUser()
  const [candidate] = await db
    .select()
    .from(candidates)
    .where(eq(candidates.id, candidateId))
    .limit(1)
  if (!candidate) redirect("/candidates")

  try {
    await deleteResumeFile(candidate.resumeFilePath)
  } catch (err) {
    console.warn("[delete] falha ao remover do bucket:", err)
  }
  await db.delete(candidates).where(eq(candidates.id, candidateId))
  revalidatePath("/candidates")
  redirect("/candidates")
}

export type ManualEditInput = {
  candidateId: string
  fullName?: string
  email?: string | null
  phone?: string | null
  summary?: string | null
  skills?: string[]
  tags?: string[]
}

export async function updateCandidateAction(input: ManualEditInput) {
  const user = await requireUser()

  const candidatePatch: Partial<Candidate> = {
    lastEditedBy: user.profile.id,
    lastEditedAt: new Date(),
  }
  if (input.fullName !== undefined) candidatePatch.fullName = input.fullName
  if (input.email !== undefined) candidatePatch.email = input.email
  if (input.phone !== undefined) candidatePatch.phone = input.phone
  if (input.tags !== undefined) candidatePatch.tags = input.tags

  await db
    .update(candidates)
    .set(candidatePatch)
    .where(eq(candidates.id, input.candidateId))

  if (input.summary !== undefined || input.skills !== undefined) {
    const patch: Record<string, unknown> = {}
    if (input.summary !== undefined) patch.summary = input.summary
    if (input.skills !== undefined) patch.skills = input.skills
    await db
      .update(resumeAnalyses)
      .set(patch)
      .where(eq(resumeAnalyses.candidateId, input.candidateId))
  }

  revalidatePath(`/candidates/${input.candidateId}`)
  revalidatePath("/candidates")
}

export async function getSignedResumeUrlAction(candidateId: string) {
  await requireUser()
  const [candidate] = await db
    .select({ path: candidates.resumeFilePath })
    .from(candidates)
    .where(eq(candidates.id, candidateId))
    .limit(1)
  if (!candidate) throw new Error("Candidato não encontrado")
  const { getSignedResumeUrl } = await import("@/lib/storage")
  return getSignedResumeUrl(candidate.path)
}

