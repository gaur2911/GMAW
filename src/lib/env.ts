/**
 * Environment variables in one place.
 * Server-only values must never be imported into client components.
 */

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}

export const env = {
  // Public (also used in the browser)
  get supabaseUrl() {
    return req("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseAnonKey() {
    return req("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  },
  // Server only
  get serviceRoleKey() {
    return req("SUPABASE_SERVICE_ROLE_KEY");
  },
  get anthropicKey() {
    return req("ANTHROPIC_API_KEY");
  },
  // TEMPORARY: GROQ (start) -- remove this block and the three `groq` branches below after testing.
  get llmProvider(): "anthropic" | "groq" {
    return (process.env.LLM_PROVIDER || "anthropic").toLowerCase() === "groq" ? "groq" : "anthropic";
  },
  get groqKey() {
    return req("GROQ_API_KEY");
  },
  get groqBaseUrl() {
    return (process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/+$/, "");
  },
  /** Model used when a call attaches an image (reading the Analysis screen). Must accept images. */
  get groqVisionModel() {
    return process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";
  },
  // TEMPORARY: GROQ (end)
  get model() {
    if (this.llmProvider === "groq") return process.env.GROQ_MODEL || "openai/gpt-oss-120b"; // TEMPORARY: GROQ
    return process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
  },
  get fastModel() {
    if (this.llmProvider === "groq") return process.env.GROQ_FAST_MODEL || this.model; // TEMPORARY: GROQ
    return process.env.ANTHROPIC_FAST_MODEL || this.model;
  },
  get generationModel() {
    if (this.llmProvider === "groq") return process.env.GROQ_GENERATION_MODEL || this.model; // TEMPORARY: GROQ
    return process.env.ANTHROPIC_GENERATION_MODEL || this.model;
  },
  get embeddingProvider(): "voyage" | "openai" | "none" {
    const p = (process.env.EMBEDDING_PROVIDER || "voyage").toLowerCase();
    return p === "openai" || p === "none" ? p : "voyage";
  },
  get embeddingKey() {
    return process.env.EMBEDDING_API_KEY || "";
  },
  get embeddingModel() {
    return process.env.EMBEDDING_MODEL || "voyage-3";
  },
  get embeddingBaseUrl() {
    return process.env.EMBEDDING_BASE_URL || "";
  },
  get embeddingDim() {
    return Number(process.env.EMBEDDING_DIM || 1024);
  },
  get appBaseUrl() {
    return process.env.APP_BASE_URL || "http://localhost:3000";
  },
  get workerSecret() {
    return process.env.WORKER_SECRET || "";
  },
  /** How long one worker run may work before it hands over (keep below your host's function time limit). */
  get workerBudgetMs() {
    return Math.max(30, Number(process.env.WORKER_BUDGET_SECONDS || 240)) * 1000;
  },
  get studentEmailDomain() {
    return process.env.STUDENT_EMAIL_DOMAIN || "students.gmaw.local";
  },
};

/** Turns a roll number / username into the e-mail-shaped login Supabase Auth needs. */
export function usernameToEmail(username: string): string {
  const u = username.trim().toLowerCase();
  if (u.includes("@")) return u; // teachers log in with a real e-mail
  const slug = u.replace(/[^a-z0-9._-]/g, "-");
  return `${slug}@${env.studentEmailDomain}`;
}
