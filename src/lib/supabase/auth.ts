import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "./server"
import { db } from "@/db"
import { profiles, type Profile } from "@/db/schema"
import { eq } from "drizzle-orm"

export type SessionUser = {
  authId: string
  email: string
  profile: Profile
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1)

  if (!profile || !profile.active) return null

  return {
    authId: user.id,
    email: user.email ?? profile.email,
    profile,
  }
})

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  return user
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser()
  if (user.profile.role !== "admin") redirect("/")
  return user
}
