import { db } from "@/db"
import { aiUsageLog } from "@/db/schema"
import { resumeAnalysisSchema, jobMatchSchema } from "@/lib/schemas/resume"
import { extractResumeText } from "./extract-text"
import {
  GEMINI_MODEL,
  analyzeResumePdfWithGemini,
  analyzeResumeTextWithGemini,
  runJsonPromptWithGemini,
} from "./gemini"
import {
  GROQ_MODEL,
  analyzeResumeTextWithGroq,
  runJsonPromptWithGroq,
} from "./groq"
import { buildMatchPrompt } from "./prompts"

type Provider = "gemini" | "groq"

async function logUsage(args: {
  provider: Provider
  model: string
  operation: string
  succeeded: boolean
  userId?: string | null
}) {
  try {
    await db.insert(aiUsageLog).values({
      provider: args.provider,
      model: args.model,
      operation: args.operation,
      succeeded: args.succeeded,
      userId: args.userId ?? null,
    })
  } catch {
    // logging não deve quebrar fluxo principal
  }
}

function parseJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim()
  return JSON.parse(cleaned) as T
}

export async function analyzeResume(args: {
  buffer: Buffer
  fileType: "pdf" | "docx"
  userId?: string | null
}) {
  try {
    const raw =
      args.fileType === "pdf"
        ? await analyzeResumePdfWithGemini(args.buffer)
        : await analyzeResumeTextWithGemini(
            await extractResumeText(args.buffer, args.fileType),
          )
    const json = parseJson(raw)
    const parsed = resumeAnalysisSchema.parse(json)
    await logUsage({
      provider: "gemini",
      model: GEMINI_MODEL,
      operation: "analyze_resume",
      succeeded: true,
      userId: args.userId,
    })
    return { data: parsed, provider: "gemini" as Provider, model: GEMINI_MODEL }
  } catch (err) {
    await logUsage({
      provider: "gemini",
      model: GEMINI_MODEL,
      operation: "analyze_resume",
      succeeded: false,
      userId: args.userId,
    })
    console.warn("[ai] Gemini falhou, tentando Groq:", err)
  }

  const text = await extractResumeText(args.buffer, args.fileType)
  const raw = await analyzeResumeTextWithGroq(text)
  const parsed = resumeAnalysisSchema.parse(parseJson(raw))
  await logUsage({
    provider: "groq",
    model: GROQ_MODEL,
    operation: "analyze_resume",
    succeeded: true,
    userId: args.userId,
  })
  return { data: parsed, provider: "groq" as Provider, model: GROQ_MODEL }
}

export async function matchCandidateToJob(args: {
  jobTitle: string
  jobDescription: string
  jobRequirements: string
  requiredSkills: string[]
  jobSeniority: string | null
  candidateSummary: string
  candidateSkills: string[]
  candidateSeniority: string | null
  candidateYears: number | null
  userId?: string | null
}) {
  const prompt = buildMatchPrompt(args)
  try {
    const raw = await runJsonPromptWithGemini(prompt)
    const parsed = jobMatchSchema.parse(parseJson(raw))
    await logUsage({
      provider: "gemini",
      model: GEMINI_MODEL,
      operation: "match_candidate",
      succeeded: true,
      userId: args.userId,
    })
    return { data: parsed, provider: "gemini" as Provider, model: GEMINI_MODEL }
  } catch (err) {
    await logUsage({
      provider: "gemini",
      model: GEMINI_MODEL,
      operation: "match_candidate",
      succeeded: false,
      userId: args.userId,
    })
    console.warn("[ai] match Gemini falhou, tentando Groq:", err)
  }

  const raw = await runJsonPromptWithGroq(prompt)
  const parsed = jobMatchSchema.parse(parseJson(raw))
  await logUsage({
    provider: "groq",
    model: GROQ_MODEL,
    operation: "match_candidate",
    succeeded: true,
    userId: args.userId,
  })
  return { data: parsed, provider: "groq" as Provider, model: GROQ_MODEL }
}
