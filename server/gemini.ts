import { GoogleGenAI } from "@google/genai";

const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

export interface GeminiRequestOptions {
    useWebSearch?: boolean;
}

export async function askGemini(
    message: string,
    options: GeminiRequestOptions = {},
): Promise<string> {
    if (!geminiApiKey) {
        throw new Error("GEMINI_API_KEY is missing from the environment.");
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const tools = options.useWebSearch
        ? [{ type: "google_search" as const }]
        : undefined;

    const interaction = await ai.interactions.create({
        model: geminiModel,
        input: message,
        system_instruction:
            "You are a helpful LEGO expert. Give the direct answer first, then only the most useful supporting details. Keep responses concise: use 2 to 4 short paragraphs or at most 5 bullets. Avoid repeating the conclusion. Be clear about the difference between confirmed information, reported information, and rumors.",
        generation_config: {
            max_output_tokens: 400,
        },
        tools,
    });

    return interaction.output_text ?? "Gemini did not return a text response.";
}
