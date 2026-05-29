import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { requireUser } from "@/lib/supabase/auth"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { JobForm } from "../job-form"

export default async function NewJobPage() {
  await requireUser()
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-6 md:p-10">
      <Link
        href="/jobs"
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
          <CardTitle>Nova vaga</CardTitle>
          <CardDescription>
            Descreva a vaga com clareza — a IA usa esses campos para ranquear os
            candidatos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <JobForm mode="create" />
        </CardContent>
      </Card>
    </main>
  )
}
