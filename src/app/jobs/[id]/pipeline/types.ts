export type Stage =
  | "new"
  | "screening"
  | "interview_scheduled"
  | "interview_done"
  | "waiting_feedback"
  | "finalized"

export type Outcome = "pending" | "approved" | "rejected"

export type ApplicationCard = {
  applicationId: string
  candidateId: string
  candidateName: string
  candidateEmail: string | null
  stage: Stage
  outcome: Outcome
  matchScore: number | null
  matchReasoning: string | null
  notes: string
  skills: string[]
  seniority: string | null
}

export type EventEntry = {
  id: string
  userName: string | null
  fromStage: Stage | null
  toStage: Stage | null
  outcome: Outcome | null
  note: string | null
  createdAt: string
}

export const STAGE_META: Array<{
  stage: Stage
  title: string
  hint: string
}> = [
  { stage: "new", title: "Novos", hint: "Recém-vinculados à vaga" },
  { stage: "screening", title: "Triagem", hint: "Em análise inicial" },
  {
    stage: "interview_scheduled",
    title: "Entrevista agendada",
    hint: "Reunião marcada",
  },
  { stage: "interview_done", title: "Entrevistado", hint: "Aguardando decisão" },
  { stage: "waiting_feedback", title: "Aguardando retorno", hint: "Em pausa" },
  { stage: "finalized", title: "Finalizado", hint: "Aprovado ou rejeitado" },
]

export const STAGE_LABEL: Record<Stage, string> = Object.fromEntries(
  STAGE_META.map((s) => [s.stage, s.title]),
) as Record<Stage, string>
