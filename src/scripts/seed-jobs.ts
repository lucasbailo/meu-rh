import { config } from "dotenv"
config({ path: ".env.local" })
config({ path: ".env" })

import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import { desc, eq, inArray } from "drizzle-orm"
import * as schema from "../db/schema"
import { jobs, profiles } from "../db/schema"
import { getPgOptions } from "../db/connection-options"

const seeds = [
  {
    title: "Desenvolvedor(a) .NET Pleno",
    description: `Desenvolvedor(a) backend para o time de plataforma, trabalhando em APIs REST de alta performance que sustentam o produto principal.
Stack atual: .NET 8, ASP.NET Core, EF Core, SQL Server, Azure (AKS, Service Bus). Time multidisciplinar, squad ágil.`,
    requirements: `- Experiência sólida com C# e ASP.NET Core
- Domínio de Entity Framework Core e SQL Server
- Experiência construindo APIs RESTful
- Boas práticas de Clean Architecture / SOLID / testes unitários
- Familiaridade com Git e CI/CD
- Inglês técnico para leitura
- Desejável: experiência com mensageria (RabbitMQ/Service Bus) e Azure`,
    requiredSkills: [
      "C#",
      ".NET",
      "ASP.NET Core",
      "Entity Framework",
      "SQL Server",
      "REST API",
      "Git",
    ],
    seniority: "pleno" as const,
  },
  {
    title: "Analista Financeiro Pleno",
    description: `Analista financeiro para a área de FP&A (Planning & Analysis), apoiando o fechamento mensal, orçamento e projeções de fluxo de caixa.
Reporte direto ao Gerente Financeiro; interação frequente com Contabilidade, Controladoria e BU.`,
    requirements: `- Formação em Administração, Economia, Contábeis ou Engenharia
- Experiência prévia em FP&A, controladoria ou auditoria
- Domínio de Excel avançado (PROCV, dinâmicas, Power Query)
- Conhecimento sólido em DRE, balanço patrimonial e fluxo de caixa
- Experiência com Power BI para construção de dashboards
- Desejável: vivência com SAP (FI/CO) e modelagem financeira
- Inglês intermediário`,
    requiredSkills: [
      "Excel avançado",
      "Power BI",
      "DRE",
      "Fluxo de caixa",
      "Análise de balanços",
      "SAP",
    ],
    seniority: "pleno" as const,
  },
  {
    title: "Consultor(a) Comercial",
    description: `Consultor(a) comercial responsável por prospectar, qualificar e fechar negócios B2B no mercado de software de gestão.
Ciclo de vendas consultivo (45 a 90 dias), interação direta com decisores de média e grande empresa, metas mensais de receita recorrente (MRR).`,
    requirements: `- Experiência comprovada em vendas B2B consultivas (preferencialmente SaaS)
- Domínio de prospecção ativa (cold call, LinkedIn, e-mail) e qualificação por BANT/SPIN
- Histórico de bater meta nos últimos 12 meses
- Excelente comunicação verbal e escrita; postura consultiva
- Domínio de CRM (HubSpot, Pipedrive ou Salesforce)
- Disponibilidade para reuniões presenciais em SP eventualmente
- Desejável: rede de contatos em RH, financeiro ou operações`,
    requiredSkills: [
      "Vendas B2B",
      "SaaS",
      "CRM",
      "Prospecção ativa",
      "HubSpot",
      "Negociação",
      "SPIN Selling",
    ],
    seniority: "pleno" as const,
  },
  {
    title: "Assistente Jurídico(a) — Advocacia",
    description: `Assistente jurídico(a) para escritório de advocacia full-service, atuação multidisciplinar com foco em cível, trabalhista e tributário.
Suporte direto aos sócios e advogados sêniores nas demandas do dia a dia.`,
    requirements: `- Cursando Direito (a partir do 5º semestre) ou recém-formado(a)
- Experiência prévia em estágio ou assistência jurídica (mínimo 6 meses)
- Domínio de elaboração de petições simples, contratos e pareceres
- Familiaridade com PJe, e-SAJ, Projudi e demais sistemas de tribunais
- Boa redação jurídica e organização de prazos processuais
- Pacote Office (Word, Excel, Outlook) intermediário
- Desejável: OAB ativa, conhecimento em LGPD`,
    requiredSkills: [
      "Direito Civil",
      "Direito Trabalhista",
      "PJe",
      "e-SAJ",
      "Redação jurídica",
      "Petições",
      "Pacote Office",
    ],
    seniority: "junior" as const,
  },
  {
    title: "Analista de Recursos Humanos Pleno",
    description: `Analista de RH generalista, responsável por todo o ciclo de pessoas: recrutamento, seleção, onboarding, folha, benefícios e desligamento.
Atua em equipe pequena com forte parceria com lideranças de área. Bom espaço para influência em cultura organizacional.`,
    requirements: `- Formação em Psicologia, Administração ou áreas afins
- Experiência prévia em RH generalista (recrutamento + DP)
- Domínio de processos de R&S (triagem, entrevista por competências, fechamento)
- Conhecimento de legislação trabalhista (CLT) e rotinas de DP
- Experiência com ferramentas de ATS (Gupy, Kenoby ou similares)
- Excel intermediário para folha e indicadores
- Desejável: vivência com cultura organizacional e clima`,
    requiredSkills: [
      "Recrutamento e Seleção",
      "Entrevista por competências",
      "ATS",
      "Gupy",
      "CLT",
      "Folha de pagamento",
      "Excel",
    ],
    seniority: "pleno" as const,
  },
]

async function main() {
  const { options } = getPgOptions()
  const client = postgres({ ...options, max: 1 })
  const db = drizzle(client, { schema, casing: "snake_case" })

  const [admin] = await db
    .select({ id: profiles.id, fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.role, "admin"))
    .orderBy(desc(profiles.createdAt))
    .limit(1)

  if (!admin) {
    console.error("Nenhum admin encontrado. Rode `npm run seed:admin` antes.")
    await client.end()
    process.exit(1)
  }

  const titles = seeds.map((s) => s.title)
  const existing = await db
    .select({ title: jobs.title })
    .from(jobs)
    .where(inArray(jobs.title, titles))
  const existingSet = new Set(existing.map((e) => e.title))

  const toInsert = seeds.filter((s) => !existingSet.has(s.title))

  if (toInsert.length === 0) {
    console.log("Todas as vagas do seed já existem. Nada a fazer.")
    await client.end()
    return
  }

  console.log(
    `Inserindo ${toInsert.length} vaga(s) com createdBy=${admin.fullName}` +
      ` (pulando ${existingSet.size} já existente(s))...`,
  )

  for (const job of toInsert) {
    const [inserted] = await db
      .insert(jobs)
      .values({ ...job, createdBy: admin.id })
      .returning({ id: jobs.id, title: jobs.title })
    console.log(`  ✓ ${inserted.title} (${inserted.id})`)
  }

  await client.end()
  console.log("\nFeito. Acesse /jobs para ver as vagas criadas.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
