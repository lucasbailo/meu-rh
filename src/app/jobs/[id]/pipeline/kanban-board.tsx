"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  STAGE_META,
  type ApplicationCard,
  type EventEntry,
  type Outcome,
  type Stage,
} from "./types"
import { KanbanCard, DragPreview } from "./kanban-card"
import { FinalizeDialog } from "./finalize-dialog"
import { CardDetailDialog } from "./card-detail-dialog"
import { moveApplicationStageAction } from "./actions"

export function KanbanBoard({
  cards: initialCards,
  eventsByApplication,
}: {
  cards: ApplicationCard[]
  eventsByApplication: Record<string, EventEntry[]>
}) {
  const router = useRouter()
  const [cards, setCards] = useState(initialCards)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const [finalizeFor, setFinalizeFor] = useState<{
    card: ApplicationCard
    previousStage: Stage
  } | null>(null)
  const [detailFor, setDetailFor] = useState<ApplicationCard | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )

  const byStage = useMemo(() => {
    const m: Record<Stage, ApplicationCard[]> = {
      new: [],
      screening: [],
      interview_scheduled: [],
      interview_done: [],
      waiting_feedback: [],
      finalized: [],
    }
    for (const c of cards) m[c.stage].push(c)
    return m
  }, [cards])

  const activeCard = activeId
    ? cards.find((c) => c.applicationId === activeId) ?? null
    : null

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id))
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null)
    const { active, over } = e
    if (!over) return
    const applicationId = String(active.id)
    const toStage = String(over.id) as Stage

    const card = cards.find((c) => c.applicationId === applicationId)
    if (!card || card.stage === toStage) return

    if (toStage === "finalized") {
      setFinalizeFor({ card, previousStage: card.stage })
      return
    }

    moveCard(card, toStage)
  }

  function moveCard(card: ApplicationCard, toStage: Stage, outcome?: Outcome, note?: string) {
    const before = card.stage
    setCards((prev) =>
      prev.map((c) =>
        c.applicationId === card.applicationId
          ? {
              ...c,
              stage: toStage,
              outcome: toStage === "finalized" ? (outcome ?? "pending") : c.outcome,
            }
          : c,
      ),
    )

    startTransition(async () => {
      const res = await moveApplicationStageAction({
        applicationId: card.applicationId,
        toStage,
        outcome,
        note,
      })
      if (!res.ok) {
        toast.error("Falha ao mover", { description: res.error })
        setCards((prev) =>
          prev.map((c) =>
            c.applicationId === card.applicationId ? { ...c, stage: before } : c,
          ),
        )
        return
      }
      router.refresh()
    })
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-6">
          {STAGE_META.map((col) => (
            <Column
              key={col.stage}
              stage={col.stage}
              title={col.title}
              hint={col.hint}
              cards={byStage[col.stage]}
              onOpenDetail={(card) => setDetailFor(card)}
            />
          ))}
        </div>
        <DragOverlay>
          {activeCard ? <DragPreview card={activeCard} /> : null}
        </DragOverlay>
      </DndContext>

      <FinalizeDialog
        target={finalizeFor}
        onCancel={() => setFinalizeFor(null)}
        onConfirm={(outcome, note) => {
          if (!finalizeFor) return
          const card = finalizeFor.card
          setFinalizeFor(null)
          moveCard(card, "finalized", outcome, note)
        }}
      />

      <CardDetailDialog
        card={detailFor}
        events={detailFor ? eventsByApplication[detailFor.applicationId] ?? [] : []}
        onClose={() => setDetailFor(null)}
        pending={pending}
      />
    </>
  )
}

function Column({
  stage,
  title,
  hint,
  cards,
  onOpenDetail,
}: {
  stage: Stage
  title: string
  hint: string
  cards: ApplicationCard[]
  onOpenDetail: (card: ApplicationCard) => void
}) {
  const { setNodeRef, isOver } = useDroppableColumn(stage)
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "bg-muted/30 flex min-h-[300px] flex-col gap-2 rounded-lg border p-2 transition",
        isOver && "border-primary bg-primary/5",
      )}
    >
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide">
            {title}
          </h3>
          <p className="text-muted-foreground text-[10px]">{hint}</p>
        </div>
        <Badge variant="outline" className="text-xs">
          {cards.length}
        </Badge>
      </div>
      <div className="flex flex-col gap-2">
        {cards.map((card) => (
          <KanbanCard
            key={card.applicationId}
            card={card}
            onOpenDetail={() => onOpenDetail(card)}
          />
        ))}
      </div>
    </div>
  )
}

// Hook isolado para evitar usar useDroppable fora do DndContext
import { useDroppable } from "@dnd-kit/core"
function useDroppableColumn(stage: Stage) {
  return useDroppable({ id: stage })
}
