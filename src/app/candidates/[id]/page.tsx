import Link from "next/link"
import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArrowLeft, FileText } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import { candidates, resumeAnalyses, profiles } from "@/db/schema"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { buttonVariants } from "@/components/ui/button"
import { getSignedResumeUrl } from "@/lib/storage"
import { CandidateActions } from "./actions-bar"
import { PendingAutoRefresh } from "./pending-refresh"
import type {
  EducationItem,
  ExperienceItem,
  LanguageItem,
} from "@/lib/schemas/resume-types"

export default async function CandidateDetailPage(props: {
  params: Promise<{ id: string }>
}) {
  await requireUser()
  const { id } = await props.params

  const [row] = await db
    .select({
      candidate: candidates,
      analysis: resumeAnalyses,
      editor: profiles,
    })
    .from(candidates)
    .leftJoin(resumeAnalyses, eq(resumeAnalyses.candidateId, candidates.id))
    .leftJoin(profiles, eq(profiles.id, candidates.lastEditedBy))
    .where(eq(candidates.id, id))
    .limit(1)

  if (!row) notFound()
  const { candidate, analysis, editor } = row

  const signedUrl = await getSignedResumeUrl(candidate.resumeFilePath)

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-6 md:p-10">
      <Link
        href="/candidates"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar para candidatos
      </Link>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {candidate.fullName || "(sem nome)"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {candidate.email ?? "sem e-mail"} ·{" "}
            {candidate.phone ?? "sem telefone"}
          </p>
          {candidate.lastEditedAt && editor && (
            <p className="text-muted-foreground mt-1 text-xs">
              Editado manualmente por {editor.fullName} em{" "}
              {format(candidate.lastEditedAt, "dd/MM/yyyy HH:mm", {
                locale: ptBR,
              })}
            </p>
          )}
        </div>
        <CandidateActions
          candidateId={candidate.id}
          signedUrl={signedUrl}
          filename={candidate.originalFilename}
          canReanalyze={analysis?.status !== "pending"}
        />
      </header>

      {analysis?.status === "pending" && <PendingAutoRefresh />}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2 space-y-0">
            <FileText className="h-4 w-4" />
            <CardTitle className="text-base">Currículo</CardTitle>
          </CardHeader>
          <CardContent>
            {candidate.fileType === "pdf" ? (
              <iframe
                src={signedUrl}
                className="h-[640px] w-full rounded-md border"
                title="PDF do currículo"
              />
            ) : (
              <div className="rounded-md border p-4 text-sm">
                Arquivo DOCX — clique em{" "}
                <a
                  href={signedUrl}
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  baixar
                </a>{" "}
                para visualizar.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          {analysis?.status === "failed" && (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="text-destructive text-base">
                  A análise falhou
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                <p className="text-muted-foreground">
                  {summarizeError(analysis.errorMessage)}
                </p>
                <details className="text-muted-foreground mt-3 text-xs">
                  <summary className="cursor-pointer">Detalhes técnicos</summary>
                  <pre className="bg-muted mt-2 max-h-40 overflow-auto rounded p-2 text-[10px] whitespace-pre-wrap">
                    {analysis.errorMessage}
                  </pre>
                </details>
                <p className="mt-3">
                  Use o botão <strong>Reanalisar</strong> no topo para tentar
                  de novo.
                </p>
              </CardContent>
            </Card>
          )}

          {analysis?.status === "done" && (
            <>
              <SummaryCard
                summary={analysis.summary}
                seniority={analysis.seniorityEstimate}
                years={analysis.yearsOfExperience}
                modelUsed={analysis.modelUsed}
              />
              <SkillsCard skills={analysis.skills} />
              <ExperiencesCard
                experiences={analysis.experiences as ExperienceItem[]}
              />
              <EducationCard education={analysis.education as EducationItem[]} />
              <LanguagesCard languages={analysis.languages as LanguageItem[]} />
            </>
          )}

          {analysis?.status === "pending" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Analisando…</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm">
                A IA está extraindo as informações do currículo. Esta página
                atualiza sozinha quando terminar.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  )
}

function SummaryCard({
  summary,
  seniority,
  years,
  modelUsed,
}: {
  summary: string | null
  seniority: string | null
  years: number | null
  modelUsed: string | null
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Resumo</CardTitle>
        <div className="flex gap-2">
          {seniority && <Badge variant="outline">{seniority}</Badge>}
          {years !== null && (
            <Badge variant="outline">{years} anos exp.</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="text-sm leading-relaxed whitespace-pre-line">
        {summary || "—"}
        {modelUsed && (
          <p className="text-muted-foreground mt-3 text-xs">
            Analisado por {modelUsed}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function SkillsCard({ skills }: { skills: string[] | null }) {
  if (!skills?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Skills</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-1">
        {skills.map((s) => (
          <Badge key={s} variant="secondary">
            {s}
          </Badge>
        ))}
      </CardContent>
    </Card>
  )
}

function ExperiencesCard({ experiences }: { experiences: ExperienceItem[] }) {
  if (!experiences?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Experiências</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        {experiences.map((exp, idx) => {
          const subtitle = [exp.company, exp.period]
            .filter((s) => s && s.trim() !== "")
            .join(" · ")
          return (
            <div key={idx}>
              {exp.role && <p className="font-medium">{exp.role}</p>}
              {subtitle && (
                <p className="text-muted-foreground">{subtitle}</p>
              )}
              {exp.description && (
                <p className="mt-1 leading-relaxed">{exp.description}</p>
              )}
              {idx < experiences.length - 1 && <Separator className="mt-4" />}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function EducationCard({ education }: { education: EducationItem[] }) {
  if (!education?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Formação</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {education.map((ed, idx) => {
          const subtitle = [ed.institution, ed.year]
            .filter((s) => s && s.trim() !== "")
            .join(" · ")
          return (
            <div key={idx}>
              {ed.degree && <p className="font-medium">{ed.degree}</p>}
              {subtitle && (
                <p className="text-muted-foreground">{subtitle}</p>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function LanguagesCard({ languages }: { languages: LanguageItem[] }) {
  if (!languages?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Idiomas</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 text-sm">
        {languages.map((l, idx) => (
          <Badge key={idx} variant="outline">
            {l.language}
            {l.level ? ` — ${l.level}` : ""}
          </Badge>
        ))}
      </CardContent>
    </Card>
  )
}

function summarizeError(raw: string | null): string {
  if (!raw) return "Erro desconhecido durante a análise da IA."
  // Caso seja um array de issues do Zod (JSON), traduz para mensagem amigável
  try {
    const issues = JSON.parse(raw)
    if (Array.isArray(issues) && issues.length > 0 && issues[0].path) {
      const fields = Array.from(
        new Set(
          issues.map((i: { path?: unknown[] }) =>
            Array.isArray(i.path) ? i.path[0] : "?",
          ),
        ),
      ).join(", ")
      return `A IA devolveu dados incompletos para alguns campos (${fields}). Tente reanalisar — costuma resolver na segunda tentativa.`
    }
  } catch {
    // não era JSON — segue mensagem crua
  }
  return raw
}
