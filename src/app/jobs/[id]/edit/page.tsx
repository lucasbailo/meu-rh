import Link from "next/link"
import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { ArrowLeft } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { db } from "@/db"
import { jobs } from "@/db/schema"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { JobForm } from "../../job-form"
import type { JobInput } from "../../actions"

export default async function EditJobPage(props: {
  params: Promise<{ id: string }>
}) {
  await requireUser()
  const { id } = await props.params
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1)
  if (!job) notFound()

  const initial: JobInput = {
    title: job.title,
    description: job.description,
    requirements: job.requirements,
    requiredSkills: job.requiredSkills,
    seniority: job.seniority,
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-6 md:p-10">
      <Link
        href={`/jobs/${id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-4",
        })}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Editar vaga</CardTitle>
          <CardDescription>
            Alterações nos requisitos / skills afetam apenas matchings futuros —
            scores já calculados permanecem como estão.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <JobForm mode="edit" jobId={id} initial={initial} />
        </CardContent>
      </Card>
    </main>
  )
}
