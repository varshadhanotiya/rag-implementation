import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  AI_MODE: z.enum(["openai", "local"]).default("openai"),
  OPENAI_API_KEY: z.string().default(""),
  EMBEDDING_MODEL: z.string().min(1).default("text-embedding-3-small"),
  CHAT_MODEL: z.string().min(1).default("gpt-4o-mini")
});

const env = envSchema.parse(process.env);

export const config = {
  port: env.PORT,
  aiMode: env.AI_MODE,
  openAiApiKey: env.OPENAI_API_KEY,
  embeddingModel: env.EMBEDDING_MODEL,
  chatModel: env.CHAT_MODEL
};
