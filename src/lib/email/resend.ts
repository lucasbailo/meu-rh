import { Resend } from "resend"

let cached: Resend | null = null

function getClient() {
  if (cached) return cached
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error("RESEND_API_KEY não definida")
  cached = new Resend(key)
  return cached
}

export async function sendEmail(args: {
  to: string | string[]
  subject: string
  html: string
  text?: string
}) {
  const from = process.env.RESEND_FROM_EMAIL
  if (!from) throw new Error("RESEND_FROM_EMAIL não definido")
  const client = getClient()
  return client.emails.send({
    from,
    to: args.to,
    subject: args.subject,
    html: args.html,
    text: args.text,
  })
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL)
}
