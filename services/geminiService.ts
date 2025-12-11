import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

// Initialize only if key is present to avoid immediate errors, 
// though actual calls will fail gracefully if missing.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const polishContent = async (content: string): Promise<string> => {
  if (!ai) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Please act as a professional editor. Review the following Markdown content. 
      Fix any grammar issues, improve flow and clarity, and ensure the Markdown formatting (headers, lists, bolding) is consistent and professional.
      Do not change the core meaning. Return ONLY the improved Markdown text, no conversational preamble.
      
      ---
      ${content}
      ---`,
      config: {
        temperature: 0.3,
      }
    });

    return response.text || content;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to polish content with AI. Please try again.");
  }
};
