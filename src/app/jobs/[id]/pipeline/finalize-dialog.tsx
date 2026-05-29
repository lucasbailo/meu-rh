"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle2, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ApplicationCard, Outcome, Stage } from "./types"

export function FinalizeDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: { card: ApplicationCard; previousStage: Stage } | null
  onCancel: () => void
  onConfirm: (outcome: Outcome, note: string) => void
}) {
  const [outcome, setOutcome] = useState<"approved" | "rejected" | null>(null)
  const [note, setNote] = useState("")

  useEffect(() => {
    if (target) {
      setOutcome(null)
      setNote("")
    }
  }, [target])

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Finalizar candidatura</DialogTitle>
          <DialogDescription>
            {target?.card.candidateName} —{" "}
            <span>resultado obrigatório para finalizar.</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2">
            <OutcomeButton
              label="Aprovar"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="emerald"
              selected={outcome === "approved"}
              onClick={() => setOutcome("approved")}
            />
            <OutcomeButton
              label="Rejeitar"
              icon={<XCircle className="h-4 w-4" />}
              tone="rose"
              selected={outcome === "rejected"}
              onClick={() => setOutcome("rejected")}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="finalize-note">Nota (opcional)</Label>
            <Textarea
              id="finalize-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: contratado para o time de plataforma; ofertou abaixo da faixa..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            disabled={!outcome}
            onClick={() => outcome && onConfirm(outcome, note)}
          >
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function OutcomeButton({
  label,
  icon,
  tone,
  selected,
  onClick,
}: {
  label: string
  icon: React.ReactNode
  tone: "emerald" | "rose"
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 rounded-md border p-3 text-sm transition",
        selected && tone === "emerald" && "border-emerald-500 bg-emerald-50",
        selected && tone === "rose" && "border-rose-500 bg-rose-50",
        !selected && "hover:bg-muted",
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  )
}
