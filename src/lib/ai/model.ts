import { createGroq } from '@ai-sdk/groq';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModel } from 'ai';

/** OpenAI-compatible endpoint when an API key is given (Gemini, OpenRouter...), native Groq, otherwise Vercel AI Gateway. */
function build(id: string, baseURL?: string, apiKey?: string): LanguageModel {
  if (!apiKey) return id; // plain model string -> AI Gateway
  if (baseURL?.includes('api.groq.com')) return createGroq({ apiKey })(id); // native provider handles reasoning models
  return createOpenAICompatible({ name: 'clinic-ai', baseURL: baseURL || 'https://openrouter.ai/api/v1', apiKey }).chatModel(id);
}

/**
 * Provider chain, tried in order on error or rate limit (free tiers have small daily quotas):
 * AI_MODEL / AI_BASE_URL / AI_API_KEY, then AI_FALLBACK_*, AI_FALLBACK2_* ... AI_FALLBACK6_*
 * (each with _MODEL, _BASE_URL, _API_KEY; AI_MODEL_FALLBACK is accepted for the first fallback's model).
 */
export function getModels(): LanguageModel[] {
  const e = process.env;
  const list = [build(e.AI_MODEL || 'anthropic/claude-haiku-5.5', e.AI_BASE_URL, e.AI_API_KEY)];
  for (const p of ['AI_FALLBACK', 'AI_FALLBACK2', 'AI_FALLBACK3', 'AI_FALLBACK4', 'AI_FALLBACK5', 'AI_FALLBACK6']) {
    const model = e[`${p}_MODEL`] || (p === 'AI_FALLBACK' ? e.AI_MODEL_FALLBACK : undefined);
    if (model) list.push(build(model, e[`${p}_BASE_URL`] || e.AI_BASE_URL, e[`${p}_API_KEY`] || e.AI_API_KEY));
  }
  return list;
}
