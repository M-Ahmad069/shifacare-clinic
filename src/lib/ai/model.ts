import { createGroq } from '@ai-sdk/groq';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModel } from 'ai';

/** OpenAI-compatible endpoint when an API key is given (OpenRouter, Groq, Gemini...), otherwise Vercel AI Gateway. */
function build(id: string, baseURL?: string, apiKey?: string): LanguageModel {
  if (!apiKey) return id; // plain model string -> AI Gateway
  if (baseURL?.includes('api.groq.com')) return createGroq({ apiKey })(id); // native provider handles reasoning models
  return createOpenAICompatible({ name: 'clinic-ai', baseURL: baseURL || 'https://openrouter.ai/api/v1', apiKey }).chatModel(id);
}

/**
 * Primary model first, then the optional fallback (tried once on provider error or rate limit).
 * The fallback may use a different provider via AI_FALLBACK_BASE_URL / AI_FALLBACK_API_KEY.
 */
export function getModels(): LanguageModel[] {
  const e = process.env;
  const list = [build(e.AI_MODEL || 'anthropic/claude-haiku-5.5', e.AI_BASE_URL, e.AI_API_KEY)];
  if (e.AI_MODEL_FALLBACK) list.push(build(e.AI_MODEL_FALLBACK, e.AI_FALLBACK_BASE_URL || e.AI_BASE_URL, e.AI_FALLBACK_API_KEY || e.AI_API_KEY));
  return list;
}
