export const RESUME_ANALYSIS_PROMPT = `Você é um assistente do setor de RH que analisa currículos.
A partir do texto/PDF do currículo a seguir, extraia as informações solicitadas.

REGRAS GERAIS:
- Responda SEMPRE em português do Brasil, mesmo que o currículo esteja em outro idioma.
- "seniorityEstimate" deve ser exatamente: "junior", "pleno" ou "senior".
- "yearsOfExperience" é a soma aproximada de anos de experiência profissional relevante (use 0 se não houver).
- "summary" deve ter no máximo 3 parágrafos curtos.
- Retorne APENAS um objeto JSON válido, sem markdown, sem comentários, sem texto antes ou depois.

QUANDO UMA INFORMAÇÃO NÃO ESTIVER NO CURRÍCULO:
- Para "email" e "phone": use null.
- Para QUALQUER OUTRO CAMPO STRING (institution, period, description, level, etc.):
  use string vazia "" — NUNCA use null nesses campos.
- Para listas: use [] vazio se não houver dados.
- NÃO invente informações que não estão no currículo.

Estrutura esperada:
{
  "fullName": string,
  "email": string | null,
  "phone": string | null,
  "summary": string,
  "education": [{ "degree": string, "institution": string, "year": string }],
  "experiences": [{ "company": string, "role": string, "period": string, "description": string }],
  "skills": string[],
  "languages": [{ "language": string, "level": string }],
  "seniorityEstimate": "junior" | "pleno" | "senior",
  "yearsOfExperience": number
}`

export function buildMatchPrompt(args: {
  jobTitle: string
  jobDescription: string
  jobRequirements: string
  requiredSkills: string[]
  jobSeniority: string | null
  candidateSummary: string
  candidateSkills: string[]
  candidateSeniority: string | null
  candidateYears: number | null
}) {
  return `Você é um especialista em recrutamento.
Avalie a aderência do candidato à vaga e retorne um score de 0 a 100 com justificativa.

VAGA: ${args.jobTitle}
Descrição: ${args.jobDescription}
Requisitos: ${args.jobRequirements}
Skills obrigatórias: ${args.requiredSkills.join(", ") || "(não informadas)"}
Senioridade desejada: ${args.jobSeniority ?? "não informada"}

CANDIDATO:
Senioridade estimada: ${args.candidateSeniority ?? "não estimada"}
Anos de experiência: ${args.candidateYears ?? "não informado"}
Skills: ${args.candidateSkills.join(", ") || "(não informadas)"}
Resumo: ${args.candidateSummary}

Retorne APENAS um JSON válido (sem markdown):
{ "matchScore": number 0-100, "reasoning": string em português, máximo 2 parágrafos }`
}
