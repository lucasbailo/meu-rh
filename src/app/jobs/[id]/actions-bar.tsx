"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Sparkles, ToggleLeft, ToggleRight, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  deleteJobAction,
  runMatchingAction,
  toggleJobStatusAction,
} from "../actions"

export function JobActionsBar({
  jobId,
  status,
  eligibleCount,
  pendingMatching,
}: {
  jobId: string
  status: "open" | "closed"
  eligibleCount: number
  pendingMatching: number
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirmDelete, setConfirmDelete] = useState(false)

  function runMatching() {
    startTransition(async () => {
      const res = await runMatchingAction(jobId)
      if (res.enqueued === 0) {
        toast.info("Nada para analisar", {
          description: "Não há candidatos elegíveis sem matching nesta vaga.",
        })
      } else {
        toast.success(`${res.enqueued} candidato(s) na fila`, {
          description: "A IA está calculando o match em background.",
        })
      }
      router.refresh()
    })
  }

  function toggleStatus() {
    startTransition(async () => {
      await toggleJobStatusAction(jobId)
      toast.success(status === "open" ? "Vaga fechada" : "Vaga reaberta")
      router.refresh()
    })
  }

  function remove() {
    startTransition(async () => {
      try {
        await deleteJobAction(jobId)
      } catch {
        // redirect lança no fim
      }
    })
  }

  const disabledMatching =
    pending || (eligibleCount === 0 && pendingMatching === 0)

  return (
    <>
      <Button
        size="sm"
        onClick={runMatching}
        disabled={disabledMatching}
        title={
          eligibleCount === 0
            ? "Nenhum candidato elegível"
            : `${eligibleCount} candidato(s) prontos para análise`
        }
      >
        <Sparkles className="mr-2 h-4 w-4" />
        Analisar candidatos
        {eligibleCount > 0 && (
          <span className="bg-primary-foreground/20 ml-2 rounded-full px-1.5 py-0.5 text-xs">
            {eligibleCount}
          </span>
        )}
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={toggleStatus}
        disabled={pending}
      >
        {status === "open" ? (
          <>
            <ToggleRight className="mr-2 h-4 w-4" />
            Fechar
          </>
        ) : (
          <>
            <ToggleLeft className="mr-2 h-4 w-4" />
            Reabrir
          </>
        )}
      </Button>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogTrigger render={<Button variant="destructive" size="sm" />}>
          <Trash2 className="mr-2 h-4 w-4" />
          Excluir
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir vaga?</DialogTitle>
            <DialogDescription>
              A vaga e todas as candidaturas vinculadas (com histórico de
              estágios) serão removidas. Os currículos dos candidatos não são
              afetados.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button variant="destructive" onClick={remove} disabled={pending}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
