import { createClient, createAdminClient } from "@/lib/supabase/server"

const BUCKET = process.env.RESUME_BUCKET ?? "resumes"
const SIGN_URL_EXPIRES = 60 * 60

export function sanitizeFilename(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .toLowerCase()
}

export async function uploadResume(args: {
  buffer: ArrayBuffer
  filename: string
  contentType: string
}) {
  const supabase = await createClient()
  const safe = sanitizeFilename(args.filename)
  const path = `${crypto.randomUUID()}-${safe}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, args.buffer, {
      contentType: args.contentType,
      upsert: false,
    })
  if (error) throw new Error(`Falha no upload: ${error.message}`)

  return { path }
}

export async function getSignedResumeUrl(path: string) {
  const supabase = await createClient()
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGN_URL_EXPIRES)
  if (error || !data) throw new Error(`URL assinada falhou: ${error?.message}`)
  return data.signedUrl
}

export async function downloadResume(path: string) {
  const supabase = await createClient()
  const { data, error } = await supabase.storage.from(BUCKET).download(path)
  if (error || !data) throw new Error(`Download falhou: ${error?.message}`)
  return Buffer.from(await data.arrayBuffer())
}

export async function deleteResumeFile(path: string) {
  const supabase = await createAdminClient()
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) throw new Error(`Exclusão falhou: ${error.message}`)
}
