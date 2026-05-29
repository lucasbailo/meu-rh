import Link from "next/link"
import { ArrowLeft, Construction } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function ComingSoon({
  title,
  phase,
  description,
}: {
  title: string
  phase: string
  description: string
}) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6 md:p-10">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-6" })}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Link>

      <Card>
        <CardHeader className="flex flex-row items-center gap-3 space-y-0">
          <div className="bg-muted rounded-md p-2">
            <Construction className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{phase}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          {description}
        </CardContent>
      </Card>
    </main>
  )
}
