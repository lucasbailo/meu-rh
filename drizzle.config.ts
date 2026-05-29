import { config } from "dotenv"
import { defineConfig } from "drizzle-kit"

config({ path: ".env.local" })
config({ path: ".env" })

function getCredentials() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL não definida")
  const parsed = new URL(url)
  const explicitPassword = process.env.DATABASE_PASSWORD
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username),
    password: explicitPassword ?? decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, "") || "postgres",
    ssl: "require" as const,
  }
}

export default defineConfig({
  out: "./src/db/migrations",
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: getCredentials(),
  casing: "snake_case",
  verbose: true,
  strict: true,
})
