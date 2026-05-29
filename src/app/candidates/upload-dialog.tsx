"use client"

import { useState } from "react"
import { Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { UploadDropzone } from "./upload-dropzone"

export function UploadDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Upload className="mr-2 h-4 w-4" />
        Anexar currículos
      </DialogTrigger>
      <DialogContent className="w-full max-w-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Anexar currículos</DialogTitle>
          <DialogDescription>
            PDF ou DOCX, até 5 MB cada. A IA analisa em background — pode levar
            alguns segundos por arquivo.
          </DialogDescription>
        </DialogHeader>
        <UploadDropzone onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
