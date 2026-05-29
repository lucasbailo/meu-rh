"use client"

import { useTransition } from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function CandidateFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [, startTransition] = useTransition()

  function set(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value && value !== "all") next.set(key, value)
    else next.delete(key)
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`)
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Input
        defaultValue={params.get("q") ?? ""}
        placeholder="Buscar por nome, e-mail ou skill..."
        className="max-w-sm"
        onChange={(e) => set("q", e.target.value || null)}
      />
      <Select
        value={params.get("seniority") ?? "all"}
        onValueChange={(v) => set("seniority", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Senioridade" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas senioridades</SelectItem>
          <SelectItem value="junior">Júnior</SelectItem>
          <SelectItem value="pleno">Pleno</SelectItem>
          <SelectItem value="senior">Sênior</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={params.get("status") ?? "all"}
        onValueChange={(v) => set("status", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Status da análise" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos status</SelectItem>
          <SelectItem value="pending">Analisando</SelectItem>
          <SelectItem value="done">Pronto</SelectItem>
          <SelectItem value="failed">Erro</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
