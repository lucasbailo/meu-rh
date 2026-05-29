import { extractText as unpdfExtractText, getDocumentProxy } from "unpdf"
import mammoth from "mammoth"

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer))
  const { text } = await unpdfExtractText(pdf, { mergePages: true })
  return Array.isArray(text) ? text.join("\n") : text
}

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const { value } = await mammoth.extractRawText({ buffer })
  return value
}

export async function extractResumeText(
  buffer: Buffer,
  fileType: "pdf" | "docx",
): Promise<string> {
  if (fileType === "pdf") return extractTextFromPdf(buffer)
  return extractTextFromDocx(buffer)
}
