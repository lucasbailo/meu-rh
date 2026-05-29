import Groq from "groq-sdk"
import { RESUME_ANALYSIS_PROMPT } from "./prompts"

const MODEL = "llama-3.3-70b-versatile"

function getClient() {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error("GROQ_API_KEY não definida")
  return new Groq({ apiKey: key })
}

export const GROQ_MODEL = MODEL

export async function analyzeResumeTextWithGroq(text: string) {
  const client = getClient()
  const response = await client.chat.completions.create({
    model: MODEL,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: RESUME_ANALYSIS_PROMPT },
      { role: "user", content: text },
    ],
  })
  return response.choices[0]?.message.content ?? ""
}

export async function runJsonPromptWithGroq(prompt: string) {
  const client = getClient()
  const response = await client.chat.completions.create({
    model: MODEL,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  })
  return response.choices[0]?.message.content ?? ""
}
