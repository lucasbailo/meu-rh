import Link from "next/link"
import { ArrowLeft, FileText } from "lucide-react"
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import { candidates, resumeAnalyses } from "@/db/schema"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { UploadDialog } from "./upload-dialog"
import { CandidateFilters } from "./filters"

type SP = {
  q?: string
  seniority?: string
  status?: string
}

export default async function CandidatesPage(props: {
  searchParams: Promise<SP>
}) {
  await requireUser()
  const sp = await props.searchParams

  const conditions: SQL[] = []
  if (sp.q) {
    const term = `%${sp.q}%`
    const skillsMatch = sql`exists (select 1 from unnest(${resumeAnalyses.skills}) s where s ilike ${term})`
    conditions.push(
      or(
        ilike(candidates.fullName, term),
        ilike(candidates.email, term),
        skillsMatch,
      )!,
    )
  }
  if (sp.seniority && sp.seniority !== "all") {
    conditions.push(
      eq(
        resumeAnalyses.seniorityEstimate,
        sp.seniority as "junior" | "pleno" | "senior",
      ),
    )
  }
  if (sp.status && sp.status !== "all") {
    conditions.push(
      eq(
        resumeAnalyses.status,
        sp.status as "pending" | "done" | "failed",
      ),
    )
  }

  const rows = await db
    .select({
      id: candidates.id,
      fullName: candidates.fullName,
      email: candidates.email,
      fileType: candidates.fileType,
      createdAt: candidates.createdAt,
      analysisStatus: resumeAnalyses.status,
      skills: resumeAnalyses.skills,
      seniority: resumeAnalyses.seniorityEstimate,
      yearsOfExperience: resumeAnalyses.yearsOfExperience,
    })
    .from(candidates)
    .leftJoin(resumeAnalyses, eq(resumeAnalyses.candidateId, candidates.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(candidates.createdAt))
    .limit(100)

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-6 md:p-10">
      <Link
        href="/"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Candidatos</h1>
          <p className="text-muted-foreground text-sm">
            {rows.length} resultado(s)
          </p>
        </div>
        <UploadDialog />
      </header>

      <div className="mb-4">
        <CandidateFilters />
      </div>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead>Senioridade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Recebido em</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="cursor-pointer">
                  <TableCell className="font-medium">
                    <Link
                      href={`/candidates/${row.id}`}
                      className="hover:underline"
                    >
                      {row.fullName || "(sem nome)"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(row.skills ?? []).slice(0, 3).map((s) => (
                        <Badge key={s} variant="secondary">
                          {s}
                        </Badge>
                      ))}
                      {(row.skills?.length ?? 0) > 3 && (
                        <Badge variant="outline">
                          +{(row.skills?.length ?? 0) - 3}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {row.seniority ? (
                      <Badge variant="outline">{row.seniority}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.analysisStatus} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right text-xs">
                    {format(row.createdAt, "dd/MM/yyyy HH:mm", {
                      locale: ptBR,
                    })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  )
}

function EmptyState() {
  return (
    <div className="rounded-lg border-2 border-dashed p-12 text-center">
      <FileText className="text-muted-foreground mx-auto mb-3 h-10 w-10" />
      <h2 className="text-base font-medium">Nenhum currículo ainda</h2>
      <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-sm">
        Use o botão <strong>Anexar currículos</strong> no topo para enviar PDFs
        ou DOCXs. A IA vai analisar automaticamente.
      </p>
    </div>
  )
}

function StatusBadge({
  status,
}: {
  status: "pending" | "done" | "failed" | null
}) {
  if (status === "done")
    return (
      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
        Pronto
      </Badge>
    )
  if (status === "failed") return <Badge variant="destructive">Erro</Badge>
  if (status === "pending")
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Analisando…
      </Badge>
    )
  return <Badge variant="outline">—</Badge>
}
