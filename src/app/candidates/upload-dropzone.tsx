"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { uploadResumeAction } from "./actions"
import { cn } from "@/lib/utils"

type FileStatus = "queued" | "uploading" | "done" | "error"
type QueueItem = {
  id: string
  file: File
  status: FileStatus
  error?: string
}

const ACCEPT = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
}

export function UploadDropzone({ onClose }: { onClose?: () => void }) {
  const router = useRouter()
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const addFiles = useCallback((files: File[]) => {
    setQueue((prev) => [
      ...prev,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        file,
        status: "queued" as FileStatus,
      })),
    ])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: addFiles,
    accept: ACCEPT,
    maxSize: 5 * 1024 * 1024,
    disabled: isProcessing,
    // Evita NotAllowedError com arquivos sync-only (OneDrive/Drive/iCloud)
    // e melhora compatibilidade entre browsers.
    useFsAccessApi: false,
    onError: (err) => {
      // Alguns navegadores (Edge/Chrome no Windows) entregam o item como
      // FileSystemFileHandle quando o arquivo está em pasta sincronizada (OneDrive).
      // Nesse caso react-dropzone falha silenciosamente — silenciamos o ruído
      // no console e avisamos o usuário com um toast amigável.
      if (err.name === "NotAllowedError") {
        toast.error("Arquivo bloqueado pelo navegador", {
          description:
            "Costuma acontecer com arquivos do OneDrive/Drive que ainda não foram baixados. Marque como 'manter neste dispositivo' ou use o botão para selecionar manualmente.",
        })
        return
      }
      toast.error("Falha ao ler o arquivo", { description: err.message })
    },
  })

  async function process() {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      for (const item of queue.filter((q) => q.status === "queued")) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "uploading" } : q,
          ),
        )
        const formData = new FormData()
        formData.append("file", item.file)
        const result = await uploadResumeAction(formData)
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? result.ok
                ? { ...q, status: "done" }
                : { ...q, status: "error", error: result.error }
              : q,
          ),
        )
      }
      const total = queue.length
      const successCount = queue.filter((q) => q.status !== "error").length
      toast.success(
        `${successCount}/${total} currículo(s) enviado(s)`,
        { description: "A análise da IA roda em background." },
      )
      router.refresh()
    } finally {
      setIsProcessing(false)
    }
  }

  function reset() {
    setQueue([])
    onClose?.()
  }

  const hasQueued = queue.some((q) => q.status === "queued")
  const allDone = queue.length > 0 && queue.every((q) => q.status === "done")

  return (
    <div className="grid gap-4">
      <div
        {...getRootProps()}
        className={cn(
          "rounded-lg border-2 border-dashed p-8 text-center transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25",
          isProcessing && "opacity-50 pointer-events-none",
        )}
      >
        <input {...getInputProps()} />
        <Upload className="text-muted-foreground mx-auto mb-2 h-8 w-8" />
        <p className="text-sm font-medium">
          {isDragActive
            ? "Solte os arquivos aqui"
            : "Arraste PDFs/DOCXs ou clique para selecionar"}
        </p>
        <p className="text-muted-foreground mt-1 text-xs">
          Até 5 MB por arquivo
        </p>
      </div>

      {queue.length > 0 && (
        <ul className="grid gap-2">
          {queue.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-md border p-2 text-sm"
            >
              <FileText className="text-muted-foreground h-4 w-4 flex-none" />
              <span
                className="min-w-0 flex-1 truncate"
                title={item.file.name}
              >
                {item.file.name}
              </span>
              <div className="flex flex-none items-center gap-1">
                {item.status === "queued" && (
                  <span className="text-muted-foreground text-xs">na fila</span>
                )}
                {item.status === "uploading" && (
                  <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
                )}
                {item.status === "done" && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                )}
                {item.status === "error" && (
                  <span
                    className="text-destructive flex max-w-[140px] items-center gap-1 truncate text-xs"
                    title={item.error}
                  >
                    <AlertCircle className="h-4 w-4 flex-none" />
                    <span className="truncate">{item.error}</span>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={reset} disabled={isProcessing}>
          {allDone ? "Fechar" : "Cancelar"}
        </Button>
        <Button onClick={process} disabled={!hasQueued || isProcessing}>
          {isProcessing ? "Enviando..." : `Enviar ${queue.filter((q) => q.status === "queued").length}`}
        </Button>
      </div>
    </div>
  )
}
