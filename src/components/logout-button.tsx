"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export function LogoutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    startTransition(() => {
      router.replace("/login")
      router.refresh()
    })
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      disabled={pending}
    >
      <LogOut className="mr-2 h-4 w-4" />
      Sair
    </Button>
  )
}
