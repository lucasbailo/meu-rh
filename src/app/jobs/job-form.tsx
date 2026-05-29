"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SkillsInput } from "@/components/skills-input"
import {
  createJobAction,
  updateJobAction,
  type JobInput,
} from "./actions"

type Mode =
  | { mode: "create" }
  | { mode: "edit"; jobId: string; initial: JobInput }

export function JobForm(props: Mode) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const initial: JobInput =
    props.mode === "edit"
      ? props.initial
      : {
          title: "",
          description: "",
          requirements: "",
          requiredSkills: [],
          seniority: null,
        }

  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description ?? "")
  const [requirements, setRequirements] = useState(initial.requirements ?? "")
  const [requiredSkills, setRequiredSkills] = useState<string[]>(
    initial.requiredSkills ?? [],
  )
  const [seniority, setSeniority] = useState<string>(initial.seniority ?? "any")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const input: JobInput = {
        title,
        description,
        requirements,
        requiredSkills,
        seniority:
          seniority === "any" ? null : (seniority as JobInput["seniority"]),
      }
      const result =
        props.mode === "create"
          ? await createJobAction(input)
          : await updateJobAction(props.jobId, input)

      if (!result.ok) {
        toast.error("Não foi possível salvar", { description: result.error })
        return
      }
      toast.success(props.mode === "create" ? "Vaga criada" : "Vaga atualizada")
      router.push(`/jobs/${result.id}`)
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="title">Título da vaga *</Label>
        <Input
          id="title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Desenvolvedor Backend Pleno"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="O que a pessoa vai fazer no dia a dia, contexto do time, etc."
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="requirements">Requisitos</Label>
        <Textarea
          id="requirements"
          rows={4}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="O que o candidato precisa ter — formação, experiência, soft skills, etc."
        />
      </div>

      <div className="grid gap-2">
        <Label>Skills obrigatórias</Label>
        <SkillsInput value={requiredSkills} onChange={setRequiredSkills} />
        <p className="text-muted-foreground text-xs">
          Essas skills são usadas pela IA no matching.
        </p>
      </div>

      <div className="grid gap-2">
        <Label>Senioridade desejada</Label>
        <Select value={seniority} onValueChange={(v) => setSeniority(v ?? "any")}>
          <SelectTrigger>
            <SelectValue placeholder="Nenhuma" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Qualquer</SelectItem>
            <SelectItem value="junior">Júnior</SelectItem>
            <SelectItem value="pleno">Pleno</SelectItem>
            <SelectItem value="senior">Sênior</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={pending}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  )
}
