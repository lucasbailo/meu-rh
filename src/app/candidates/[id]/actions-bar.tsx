"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Download, RotateCw, Trash2 } from "lucide-react"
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
  deleteCandidateAction,
  reanalyzeCandidateAction,
} from "../actions"

export function CandidateActions({
  candidateId,
  signedUrl,
  filename,
  canReanalyze,
}: {
  candidateId: string
  signedUrl: string
  filename: string
  canReanalyze: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)

  function reanalyze() {
    startTransition(async () => {
      await reanalyzeCandidateAction(candidateId)
      toast.success("Análise reenviada")
      router.refresh()
    })
  }

  function remove() {
    startTransition(async () => {
      try {
        await deleteCandidateAction(candidateId)
      } catch {
        // redirect lança no fim — ignorar
      }
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={signedUrl}
        download={filename}
        target="_blank"
        rel="noreferrer"
        className="inline-flex"
      >
        <Button variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" />
          Baixar
        </Button>
      </a>
      <Button
        variant="outline"
        size="sm"
        onClick={reanalyze}
        disabled={pending || !canReanalyze}
      >
        <RotateCw className="mr-2 h-4 w-4" />
        Reanalisar
      </Button>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogTrigger render={<Button variant="destructive" size="sm" />}>
          <Trash2 className="mr-2 h-4 w-4" />
          Excluir
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir candidato?</DialogTitle>
            <DialogDescription>
              O currículo e toda a análise serão removidos permanentemente. Esta
              ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setConfirmOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={remove}
              disabled={pending}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
