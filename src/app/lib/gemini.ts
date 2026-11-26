import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  httpOptions: { apiVersion: 'v1beta' },
});

const MODELS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash'];

export async function generateWithFallback(contents: string, config: any) {
  let lastError: any;
  for (const modelName of MODELS) {
    try {
      return await ai.models.generateContent({
        model: modelName,
        contents,
        config,
      });
    } catch (err: any) {
      lastError = err;
      if (err?.status === 429 || String(err?.message).includes('429')) {
        console.warn(`Quota exceeded on ${modelName}, switching to next model...`);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
