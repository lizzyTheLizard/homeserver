import { createGroq } from '@ai-sdk/groq'
import type { GroqLanguageModelChatOptions } from '@ai-sdk/groq'
import { Output, generateText } from 'ai'
import { config } from '@/app/shared/config'

const GROQ_MODEL = 'openai/gpt-oss-120b'
const groqOptions = { parallelToolCalls: false, reasoningEffort: 'low', reasoningFormat: 'hidden' } satisfies GroqLanguageModelChatOptions

/** Sends a system prompt and a user message to the model and returns its JSON answer as text. */
export async function completeJson(system: string, user: string): Promise<string> {
  const model = createGroq({ apiKey: config.AI.API_KEY })(GROQ_MODEL)
  const result = await generateText({
    messages: [
      { content: system, role: 'system' },
      { content: user, role: 'user' },
    ],
    model,
    output: Output.json(),
    providerOptions: { groq: groqOptions },
    temperature: 0,
  })
  return result.text
}
