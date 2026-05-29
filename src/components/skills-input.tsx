"use client"

import { useState, type KeyboardEvent } from "react"
import { X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

export function SkillsInput({
  value,
  onChange,
  placeholder = "Digite uma skill e tecle Enter",
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState("")

  function add(raw: string) {
    const clean = raw.trim()
    if (!clean) return
    if (value.includes(clean)) {
      setDraft("")
      return
    }
    onChange([...value, clean])
    setDraft("")
  }

  function remove(skill: string) {
    onChange(value.filter((s) => s !== skill))
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      add(draft)
      return
    }
    if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="grid gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map((s) => (
            <Badge key={s} variant="secondary" className="gap-1">
              {s}
              <button
                type="button"
                onClick={() => remove(s)}
                className="hover:text-destructive"
                aria-label={`Remover ${s}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => add(draft)}
        placeholder={placeholder}
      />
    </div>
  )
}
