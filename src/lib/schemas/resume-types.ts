import type { z } from "zod"
import type {
  educationItemSchema,
  experienceItemSchema,
  languageItemSchema,
} from "./resume"

export type EducationItem = z.infer<typeof educationItemSchema>
export type ExperienceItem = z.infer<typeof experienceItemSchema>
export type LanguageItem = z.infer<typeof languageItemSchema>
