"use client"

import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { toast } from "sonner"
import { ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  STAGE_LABEL,
  type ApplicationCard,
  type EventEntry,
  type Stage,
} from "./types"
import { updateApplicationNotesAction } from "./actions"

export function CardDetailDialog({
  card,
  events,
  onClose,
  pending,
}: {
  card: ApplicationCard | null
  events: EventEntry[]
  onClose: () => void
  pending: boolean
}) {
  const router = useRouter()
  const [notes, setNotes] = useState(card?.notes ?? "")
  const [saving, startTransition] = useTransition()

  useEffect(() => {
    setNotes(card?.notes ?? "")
  }, [card])

  if (!card) return null

  function save() {
    if (!card) return
    startTransition(async () => {
      await updateApplicationNotesAction({
        applicationId: card.applicationId,
        notes,
      })
      toast.success("Notas salvas")
      router.refresh()
    })
  }

  return (
    <Dialog
      open={Boolean(card)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {card.candidateName || "(sem nome)"}
            <Link
              href={`/candidates/${card.candidateId}`}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Abrir candidato"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </DialogTitle>
          <DialogDescription>
            {card.candidateEmail ?? "sem e-mail"} ·{" "}
            <Badge variant="outline" className="ml-1 align-middle">
              {STAGE_LABEL[card.stage]}
            </Badge>
            {card.matchScore !== null && (
              <>
                {" "}·{" "}
                <span className="text-xs">match {card.matchScore}</span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {card.matchReasoning && (
          <div className="text-sm">
            <p className="text-muted-foreground text-xs uppercase">
              Análise da IA
            </p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">
              {card.matchReasoning}
            </p>
          </div>
        )}

        <Separator />

        <div className="grid gap-2">
          <Label htmlFor="card-notes">Notas do recrutador</Label>
          <Textarea
            id="card-notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Impressões, próximos passos, decisões..."
          />
          <div className="flex justify-end">
            <Button size="sm" onClick={save} disabled={saving || pending}>
              {saving ? "Salvando..." : "Salvar notas"}
            </Button>
          </div>
        </div>

        <Separator />

        <div>
          <p className="text-muted-foreground text-xs uppercase">Histórico</p>
          {events.length === 0 ? (
            <p className="text-muted-foreground mt-1 text-sm">
              Nenhuma movimentação ainda.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 text-sm">
              {events.map((ev) => (
                <li key={ev.id} className="rounded-md border p-2">
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    {ev.fromStage && (
                      <Badge variant="outline">
                        {STAGE_LABEL[ev.fromStage as Stage] ?? ev.fromStage}
                      </Badge>
                    )}
                    <span className="text-muted-foreground">→</span>
                    {ev.toStage && (
                      <Badge>
                        {STAGE_LABEL[ev.toStage as Stage] ?? ev.toStage}
                      </Badge>
                    )}
                    {ev.outcome && (
                      <Badge
                        variant="outline"
                        className={
                          ev.outcome === "approved"
                            ? "bg-emerald-100 text-emerald-700"
                            : ev.outcome === "rejected"
                              ? "bg-rose-100 text-rose-700"
                              : ""
                        }
                      >
                        {ev.outcome}
                      </Badge>
                    )}
                  </div>
                  {ev.note && (
                    <p className="mt-1 whitespace-pre-line text-muted-foreground text-xs">
                      {ev.note}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-1 text-[10px]">
                    {ev.userName ?? "—"} ·{" "}
                    {format(new Date(ev.createdAt), "dd/MM/yyyy HH:mm", {
                      locale: ptBR,
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
