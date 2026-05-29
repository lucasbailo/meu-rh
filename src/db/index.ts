import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as schema from "./schema"
import { getPgOptions } from "./connection-options"

type DB = ReturnType<typeof drizzle<typeof schema>>

let _db: DB | null = null

function init(): DB {
  const { options } = getPgOptions()
  const client = postgres({ ...options, max: 10 })
  return drizzle(client, { schema, casing: "snake_case" })
}

export const db = new Proxy({} as DB, {
  get(_target, prop, receiver) {
    if (!_db) _db = init()
    const value = Reflect.get(_db, prop, receiver)
    return typeof value === "function" ? value.bind(_db) : value
  },
})

export { schema }
