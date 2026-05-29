import Link from "next/link"
import { ArrowLeft, Activity, AlertTriangle } from "lucide-react"
import { desc, sql } from "drizzle-orm"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import { aiUsageLog, profiles } from "@/db/schema"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// Limites do free tier (jan/2026 — confirme em ai.google.dev/gemini-api/docs/rate-limits
// e console.groq.com/settings/limits caso o Google/Groq atualizem)
const GEMINI_DAILY_LIMIT = 1500
const GEMINI_RPM_LIMIT = 15
const GROQ_DAILY_LIMIT = 1000
const GROQ_RPM_LIMIT = 30

export default async function AIUsagePage() {
  await requireUser()

  const [totals] = await db
    .select({
      today: sql<number>`count(*) filter (where date_trunc('day', ${aiUsageLog.createdAt}) = date_trunc('day', now()))::int`,
      todaySuccess: sql<number>`count(*) filter (where date_trunc('day', ${aiUsageLog.createdAt}) = date_trunc('day', now()) and ${aiUsageLog.succeeded} = true)::int`,
      todayFail: sql<number>`count(*) filter (where date_trunc('day', ${aiUsageLog.createdAt}) = date_trunc('day', now()) and ${aiUsageLog.succeeded} = false)::int`,
      week: sql<number>`count(*) filter (where ${aiUsageLog.createdAt} > now() - interval '7 days')::int`,
      month: sql<number>`count(*) filter (where ${aiUsageLog.createdAt} > now() - interval '30 days')::int`,
      total: sql<number>`count(*)::int`,
      todayGemini: sql<number>`count(*) filter (where date_trunc('day', ${aiUsageLog.createdAt}) = date_trunc('day', now()) and ${aiUsageLog.provider} = 'gemini')::int`,
      todayGroq: sql<number>`count(*) filter (where date_trunc('day', ${aiUsageLog.createdAt}) = date_trunc('day', now()) and ${aiUsageLog.provider} = 'groq')::int`,
      lastMinGemini: sql<number>`count(*) filter (where ${aiUsageLog.createdAt} > now() - interval '1 minute' and ${aiUsageLog.provider} = 'gemini')::int`,
      lastMinGroq: sql<number>`count(*) filter (where ${aiUsageLog.createdAt} > now() - interval '1 minute' and ${aiUsageLog.provider} = 'groq')::int`,
    })
    .from(aiUsageLog)

  const byProvider = await db
    .select({
      provider: aiUsageLog.provider,
      model: aiUsageLog.model,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${aiUsageLog.succeeded} = true)::int`,
    })
    .from(aiUsageLog)
    .where(sql`${aiUsageLog.createdAt} > now() - interval '30 days'`)
    .groupBy(aiUsageLog.provider, aiUsageLog.model)
    .orderBy(desc(sql`count(*)`))

  const byOperation = await db
    .select({
      operation: aiUsageLog.operation,
      total: sql<number>`count(*)::int`,
      success: sql<number>`count(*) filter (where ${aiUsageLog.succeeded} = true)::int`,
    })
    .from(aiUsageLog)
    .where(sql`${aiUsageLog.createdAt} > now() - interval '30 days'`)
    .groupBy(aiUsageLog.operation)
    .orderBy(desc(sql`count(*)`))

  const recent = await db
    .select({
      id: aiUsageLog.id,
      createdAt: aiUsageLog.createdAt,
      provider: aiUsageLog.provider,
      model: aiUsageLog.model,
      operation: aiUsageLog.operation,
      succeeded: aiUsageLog.succeeded,
      userName: profiles.fullName,
    })
    .from(aiUsageLog)
    .leftJoin(profiles, sql`${profiles.id} = ${aiUsageLog.userId}`)
    .orderBy(desc(aiUsageLog.createdAt))
    .limit(30)

  const todayGeminiPct = Math.round((totals.todayGemini / GEMINI_DAILY_LIMIT) * 100)
  const todayGroqPct = Math.round((totals.todayGroq / GROQ_DAILY_LIMIT) * 100)
  const geminiAlert = todayGeminiPct >= 80
  const groqAlert = todayGroqPct >= 80

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-6 md:p-10">
      <Link
        href="/settings"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Activity className="h-6 w-6" />
          Uso da IA
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Histórico de chamadas ao Gemini e Groq, com taxa de sucesso e
          ocupação da cota gratuita.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Chamadas hoje</CardDescription>
            <CardTitle className="text-3xl">{totals.today}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {totals.todaySuccess} sucesso ·{" "}
            <span
              className={
                totals.todayFail > 0 ? "text-destructive" : ""
              }
            >
              {totals.todayFail} falha(s)
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Últimos 7 dias</CardDescription>
            <CardTitle className="text-3xl">{totals.week}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Total acumulado: {totals.total}
          </CardContent>
        </Card>

        <QuotaCard
          provider="Gemini 2.0 Flash"
          today={totals.todayGemini}
          dailyLimit={GEMINI_DAILY_LIMIT}
          lastMin={totals.lastMinGemini}
          rpmLimit={GEMINI_RPM_LIMIT}
          pct={todayGeminiPct}
          alert={geminiAlert}
        />

        <QuotaCard
          provider="Groq Llama 3.3 70B"
          today={totals.todayGroq}
          dailyLimit={GROQ_DAILY_LIMIT}
          lastMin={totals.lastMinGroq}
          rpmLimit={GROQ_RPM_LIMIT}
          pct={todayGroqPct}
          alert={groqAlert}
          subtitle="Fallback automático"
        />
      </div>

      <Separator className="my-8" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Por provider (últimos 30 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byProvider.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Sem chamadas ainda.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider / Modelo</TableHead>
                    <TableHead className="text-right">Chamadas</TableHead>
                    <TableHead className="text-right">Sucesso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byProvider.map((row, idx) => {
                    const rate = row.total > 0 ? Math.round((row.success / row.total) * 100) : 0
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">
                          {row.provider}
                          <span className="text-muted-foreground ml-2 text-xs">
                            {row.model}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {row.total}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="outline"
                            className={
                              rate >= 95
                                ? "bg-emerald-100 text-emerald-700"
                                : rate >= 80
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-rose-100 text-rose-700"
                            }
                          >
                            {rate}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Por operação (últimos 30 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byOperation.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Sem chamadas ainda.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Operação</TableHead>
                    <TableHead className="text-right">Chamadas</TableHead>
                    <TableHead className="text-right">Sucesso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byOperation.map((row, idx) => {
                    const rate = row.total > 0 ? Math.round((row.success / row.total) * 100) : 0
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">
                          {labelForOperation(row.operation)}
                        </TableCell>
                        <TableCell className="text-right">
                          {row.total}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="outline"
                            className={
                              rate >= 95
                                ? "bg-emerald-100 text-emerald-700"
                                : rate >= 80
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-rose-100 text-rose-700"
                            }
                          >
                            {rate}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Últimas 30 chamadas</CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Sem chamadas ainda. Anexe um currículo ou faça matching de uma
              vaga para começar a popular esta tabela.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Operação</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Disparado por</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs">
                        {format(row.createdAt, "dd/MM HH:mm:ss", {
                          locale: ptBR,
                        })}
                      </TableCell>
                      <TableCell className="text-xs">
                        {labelForOperation(row.operation)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {row.provider}
                        <span className="text-muted-foreground ml-2">
                          {row.model}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        {row.userName ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.succeeded ? (
                          <Badge
                            variant="outline"
                            className="bg-emerald-100 text-emerald-700"
                          >
                            OK
                          </Badge>
                        ) : (
                          <Badge variant="destructive">Falha</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}

function labelForOperation(op: string) {
  if (op === "analyze_resume") return "Análise de currículo"
  if (op === "match_candidate") return "Match vaga ↔ candidato"
  return op
}

function QuotaCard({
  provider,
  today,
  dailyLimit,
  lastMin,
  rpmLimit,
  pct,
  alert,
  subtitle,
}: {
  provider: string
  today: number
  dailyLimit: number
  lastMin: number
  rpmLimit: number
  pct: number
  alert: boolean
  subtitle?: string
}) {
  const rpmHot = lastMin >= rpmLimit * 0.8
  return (
    <Card className={alert ? "border-amber-400" : undefined}>
      <CardHeader>
        <CardDescription>
          Cota {provider}
          {subtitle && (
            <span className="text-muted-foreground ml-1 text-[10px]">
              · {subtitle}
            </span>
          )}
        </CardDescription>
        <CardTitle className="text-3xl">
          {today} / {dailyLimit}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 text-xs">
        <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
          <div
            className={
              alert ? "h-full bg-amber-500" : "h-full bg-emerald-500"
            }
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
        <div className="text-muted-foreground flex items-center justify-between">
          <span>
            {pct}% do limite diário gratuito
            {alert && (
              <span className="text-amber-700 font-medium ml-1 inline-flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
              </span>
            )}
          </span>
          <span className={rpmHot ? "font-medium text-amber-700" : ""}>
            {lastMin}/{rpmLimit} RPM
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
