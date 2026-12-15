import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModel } from 'ai';

/** OpenAI-compatible endpoint when AI_API_KEY is set (OpenRouter, Groq, Gemini...), otherwise Vercel AI Gateway. */
function build(id: string): LanguageModel {
  if (process.env.AI_API_KEY) {
    return createOpenAICompatible({
      name: 'clinic-ai',
      baseURL: process.env.AI_BASE_URL || 'https://openrouter.ai/api/v1',
      apiKey: process.env.AI_API_KEY,
    }).chatModel(id);
  }
  return id; // plain model string -> AI Gateway
}

/** Primary model first, then the optional fallback (used once on provider error). */
export function getModels(): LanguageModel[] {
  const primary = process.env.AI_MODEL || 'anthropic/claude-haiku-5.5';
  const list = [build(primary)];
  if (process.env.AI_MODEL_FALLBACK) list.push(build(process.env.AI_MODEL_FALLBACK));
  return list;
}
