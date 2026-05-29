import type { Options } from "postgres"

/**
 * Retorna as opções de conexão do Postgres como objeto, evitando o problema
 * de URL-encoding quando a senha contém caracteres como `*`, `@`, `#`, `/`.
 *
 * 2 modos:
 * 1. DATABASE_URL completa.
 * 2. DATABASE_URL com placeholder + DATABASE_PASSWORD separada — a senha
 *    é injetada após o parsing da URL, sem precisar de encoding.
 */
export function getPgOptions(): { url: string; options: Options<{}> } {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL não definida")

  const parsed = new URL(url)
  const explicitPassword = process.env.DATABASE_PASSWORD

  const options: Options<{}> = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username),
    password: explicitPassword ?? decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, "") || "postgres",
    prepare: false,
    ssl: "require",
  }

  return { url, options }
}
