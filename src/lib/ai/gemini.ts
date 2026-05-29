import { GoogleGenerativeAI } from "@google/generative-ai"
import { RESUME_ANALYSIS_PROMPT } from "./prompts"

const MODEL = "gemini-2.0-flash"

function getClient() {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY
  if (!key) throw new Error("GOOGLE_GENERATIVE_AI_API_KEY não definida")
  return new GoogleGenerativeAI(key)
}

export const GEMINI_MODEL = MODEL

export async function analyzeResumePdfWithGemini(pdfBuffer: Buffer) {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json" },
  })

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: "application/pdf",
        data: pdfBuffer.toString("base64"),
      },
    },
    { text: RESUME_ANALYSIS_PROMPT },
  ])

  return result.response.text()
}

export async function analyzeResumeTextWithGemini(text: string) {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json" },
  })

  const result = await model.generateContent([
    { text: RESUME_ANALYSIS_PROMPT },
    { text: `\n\nCURRÍCULO:\n${text}` },
  ])

  return result.response.text()
}

export async function runJsonPromptWithGemini(prompt: string) {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json" },
  })

  const result = await model.generateContent([{ text: prompt }])
  return result.response.text()
}
