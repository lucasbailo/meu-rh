import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import WebSocket from "ws"

// Node < 22 não tem WebSocket nativo. Polyfill para o RealtimeClient do supabase-js.
if (typeof globalThis.WebSocket === "undefined") {
  // @ts-expect-error - polyfill global
  globalThis.WebSocket = WebSocket
}

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // chamado de Server Component — middleware/proxy cuidará da atualização
          }
        },
      },
    },
  )
}

export async function createAdminClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {
          // service role não persiste sessão
        },
      },
    },
  )
}
