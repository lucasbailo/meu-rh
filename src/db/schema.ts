import { sql } from "drizzle-orm"
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

export const userRole = pgEnum("user_role", ["admin", "recruiter"])
export const seniorityLevel = pgEnum("seniority_level", [
  "junior",
  "pleno",
  "senior",
])
export const jobStatus = pgEnum("job_status", ["open", "closed"])
export const fileType = pgEnum("file_type", ["pdf", "docx"])
export const analysisStatus = pgEnum("analysis_status", [
  "pending",
  "done",
  "failed",
])
export const applicationStage = pgEnum("application_stage", [
  "new",
  "screening",
  "interview_scheduled",
  "interview_done",
  "waiting_feedback",
  "finalized",
])
export const applicationOutcome = pgEnum("application_outcome", [
  "pending",
  "approved",
  "rejected",
])

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: userRole("role").notNull().default("recruiter"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const candidateTags = pgTable("candidate_tags", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  color: text("color").notNull().default("#94a3b8"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const candidates = pgTable("candidates", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull().default(""),
  email: text("email"),
  phone: text("phone"),
  resumeFilePath: text("resume_file_path").notNull(),
  originalFilename: text("original_filename").notNull(),
  fileType: fileType("file_type").notNull(),
  assignedTo: uuid("assigned_to").references(() => profiles.id, {
    onDelete: "set null",
  }),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  lastEditedBy: uuid("last_edited_by").references(() => profiles.id, {
    onDelete: "set null",
  }),
  lastEditedAt: timestamp("last_edited_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const resumeAnalyses = pgTable("resume_analyses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: uuid("candidate_id")
    .notNull()
    .unique()
    .references(() => candidates.id, { onDelete: "cascade" }),
  status: analysisStatus("status").notNull().default("pending"),
  summary: text("summary"),
  education: jsonb("education").notNull().default(sql`'[]'::jsonb`),
  experiences: jsonb("experiences").notNull().default(sql`'[]'::jsonb`),
  skills: text("skills").array().notNull().default(sql`'{}'::text[]`),
  languages: jsonb("languages").notNull().default(sql`'[]'::jsonb`),
  seniorityEstimate: seniorityLevel("seniority_estimate"),
  yearsOfExperience: integer("years_of_experience"),
  rawModelResponse: jsonb("raw_model_response"),
  errorMessage: text("error_message"),
  modelUsed: text("model_used"),
  analyzedAt: timestamp("analyzed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  requirements: text("requirements").notNull().default(""),
  requiredSkills: text("required_skills").array().notNull().default(sql`'{}'::text[]`),
  seniority: seniorityLevel("seniority"),
  status: jobStatus("status").notNull().default("open"),
  createdBy: uuid("created_by").references(() => profiles.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const applications = pgTable("applications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: uuid("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  jobId: uuid("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  stage: applicationStage("stage").notNull().default("new"),
  outcome: applicationOutcome("outcome").notNull().default("pending"),
  matchScore: integer("match_score"),
  matchReasoning: text("match_reasoning"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const applicationEvents = pgTable("application_events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => profiles.id, {
    onDelete: "set null",
  }),
  fromStage: applicationStage("from_stage"),
  toStage: applicationStage("to_stage"),
  outcome: applicationOutcome("outcome"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const aiUsageLog = pgTable("ai_usage_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => profiles.id, {
    onDelete: "set null",
  }),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  operation: text("operation").notNull(),
  estimatedTokens: integer("estimated_tokens"),
  succeeded: boolean("succeeded").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type Profile = typeof profiles.$inferSelect
export type Candidate = typeof candidates.$inferSelect
export type ResumeAnalysis = typeof resumeAnalyses.$inferSelect
export type Job = typeof jobs.$inferSelect
export type Application = typeof applications.$inferSelect
export type ApplicationEvent = typeof applicationEvents.$inferSelect
export type CandidateTag = typeof candidateTags.$inferSelect
