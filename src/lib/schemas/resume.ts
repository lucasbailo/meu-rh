import { z } from "zod"

export const seniorityEnum = z.enum(["junior", "pleno", "senior"])

// String que aceita null/undefined e normaliza para "".
// Útil para campos que a IA pode legitimamente não preencher
// quando a informação não está no currículo.
const softStr = z.preprocess(
  (v) => (v === null || v === undefined ? "" : v),
  z.string(),
)

export const educationItemSchema = z.object({
  degree: softStr.describe("Nível ou nome do curso/diploma"),
  institution: softStr.describe("Nome da instituição"),
  year: softStr.describe("Ano de conclusão ou período"),
})

export const experienceItemSchema = z.object({
  company: softStr,
  role: softStr,
  period: softStr.describe("Ex.: '2020-2023' ou 'Jan/2022 - atual'"),
  description: softStr.describe("Resumo das responsabilidades"),
})

export const languageItemSchema = z.object({
  language: softStr,
  level: softStr.describe("Ex.: básico, intermediário, avançado, fluente, nativo"),
})

export const resumeAnalysisSchema = z.object({
  fullName: softStr,
  email: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.string().nullable(),
  ),
  phone: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.string().nullable(),
  ),
  summary: softStr.describe(
    "Resumo do candidato em até 3 parágrafos, em português.",
  ),
  education: z.array(educationItemSchema),
  experiences: z.array(experienceItemSchema),
  skills: z.array(z.string()),
  languages: z.array(languageItemSchema),
  seniorityEstimate: seniorityEnum,
  yearsOfExperience: z.number().int().min(0),
})

export type ResumeAnalysisData = z.infer<typeof resumeAnalysisSchema>

export const jobMatchSchema = z.object({
  matchScore: z.number().int().min(0).max(100),
  reasoning: z.string().describe("Justificativa do score, em português, máximo 2 parágrafos"),
})

export type JobMatchData = z.infer<typeof jobMatchSchema>
