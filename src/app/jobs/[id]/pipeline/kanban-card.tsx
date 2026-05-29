"use client"

import { useDraggable } from "@dnd-kit/core"
import { MoreHorizontal, GripVertical } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ApplicationCard } from "./types"

export function KanbanCard({
  card,
  onOpenDetail,
}: {
  card: ApplicationCard
  onOpenDetail: () => void
}) {
  const { setNodeRef, attributes, listeners, transform, isDragging } =
    useDraggable({ id: card.applicationId })

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "bg-card group/card grid gap-1 rounded-md border p-2 text-xs shadow-sm",
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex min-w-0 items-start gap-1">
          <button
            {...listeners}
            {...attributes}
            className="text-muted-foreground hover:text-foreground -ml-1 cursor-grab active:cursor-grabbing"
            aria-label="Arrastar"
            type="button"
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <p className="line-clamp-2 min-w-0 font-medium leading-tight">
            {card.candidateName || "(sem nome)"}
          </p>
        </div>
        <ScoreBadge score={card.matchScore} />
      </div>

      {card.seniority && (
        <p className="text-muted-foreground pl-4 text-[10px]">
          {card.seniority}
          {card.outcome === "approved" ? " · aprovado" : ""}
          {card.outcome === "rejected" ? " · rejeitado" : ""}
        </p>
      )}

      {card.skills.length > 0 && (
        <div className="flex flex-wrap gap-0.5 pl-4">
          {card.skills.slice(0, 3).map((s) => (
            <Badge key={s} variant="secondary" className="px-1 py-0 text-[10px]">
              {s}
            </Badge>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onOpenDetail}
        className="text-muted-foreground hover:text-foreground ml-auto flex items-center gap-1 text-[10px]"
      >
        <MoreHorizontal className="h-3 w-3" />
        detalhes
      </button>
    </div>
  )
}

export function DragPreview({ card }: { card: ApplicationCard }) {
  return (
    <div className="bg-card grid w-64 gap-1 rounded-md border p-2 text-xs shadow-lg ring-1 ring-primary/40">
      <div className="flex items-start justify-between gap-1">
        <p className="line-clamp-2 font-medium leading-tight">
          {card.candidateName || "(sem nome)"}
        </p>
        <ScoreBadge score={card.matchScore} />
      </div>
    </div>
  )
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null)
    return (
      <Badge variant="outline" className="text-[10px]">
        —
      </Badge>
    )
  const tone =
    score >= 80
      ? "bg-emerald-100 text-emerald-700"
      : score >= 60
        ? "bg-amber-100 text-amber-700"
        : "bg-rose-100 text-rose-700"
  return <Badge className={cn(tone, "px-1.5 py-0 text-[10px]")}>{score}</Badge>
}
