import { config } from "dotenv"
config({ path: ".env.local" })
config({ path: ".env" })

import prompts from "prompts"
import { createClient } from "@supabase/supabase-js"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import { eq } from "drizzle-orm"
import WebSocket from "ws"
import * as schema from "../db/schema"
import { profiles } from "../db/schema"
import { getPgOptions } from "../db/connection-options"

// Node 20 não tem WebSocket nativo; o supabase-js precisa para o RealtimeClient.
// @ts-expect-error - polyfill global
if (typeof globalThis.WebSocket === "undefined") globalThis.WebSocket = WebSocket

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const dbUrl = process.env.DATABASE_URL

  if (!supabaseUrl || !serviceKey || !dbUrl) {
    console.error(
      "Faltam variáveis: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL",
    )
    process.exit(1)
  }

  const answers = await prompts(
    [
      {
        type: "text",
        name: "email",
        message: "E-mail do admin:",
        validate: (v: string) => (v.includes("@") ? true : "E-mail inválido"),
      },
      {
        type: "text",
        name: "fullName",
        message: "Nome completo:",
        validate: (v: string) => (v.length > 0 ? true : "Obrigatório"),
      },
      {
        type: "password",
        name: "password",
        message: "Senha (mínimo 8 caracteres):",
        validate: (v: string) => (v.length >= 8 ? true : "Mínimo 8 caracteres"),
      },
    ],
    {
      onCancel: () => {
        console.log("Cancelado.")
        process.exit(1)
      },
    },
  )

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { options } = getPgOptions()
  const client = postgres({ ...options, max: 1 })
  const db = drizzle(client, { schema, casing: "snake_case" })

  const { data, error } = await supabase.auth.admin.createUser({
    email: answers.email,
    password: answers.password,
    email_confirm: true,
    user_metadata: { full_name: answers.fullName },
  })

  if (error || !data.user) {
    console.error("Erro ao criar usuário no Supabase Auth:", error?.message)
    await client.end()
    process.exit(1)
  }

  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, data.user.id))
    .limit(1)

  if (existing.length === 0) {
    await db.insert(profiles).values({
      id: data.user.id,
      email: answers.email,
      fullName: answers.fullName,
      role: "admin",
      active: true,
    })
  } else {
    await db
      .update(profiles)
      .set({ role: "admin", active: true, fullName: answers.fullName })
      .where(eq(profiles.id, data.user.id))
  }

  await client.end()
  console.log(`\n✅ Admin criado: ${answers.email}`)
  console.log("Faça login em /login com a senha que você acabou de definir.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
