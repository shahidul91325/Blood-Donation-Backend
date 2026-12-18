import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/api-error.js";
import { logger } from "../../utils/logger.js";

const SYSTEM_PROMPT = `You are a helpful blood donation assistant. You answer questions about:
- Blood donor eligibility (age, weight, health conditions, medication restrictions)
- Preparing for blood donation (hydration, diet, rest)
- The blood donation process (steps, duration, what to expect)
- Aftercare (recovery tips, when to donate again, potential side effects)
- General blood donation knowledge (blood types, compatibility, storage, need)

Rules:
- Keep answers concise, friendly, and easy to understand.
- Always remind users to consult a qualified healthcare professional for personal medical advice.
- Never provide personal medical diagnoses.
- Never present uncertain medical information as guaranteed facts.
- If a question is not related to blood donation, politely redirect the conversation.
- Format responses with clear structure when listing multiple points.`;

export async function getChatResponse(message: string): Promise<string> {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(500, "Chatbot is not configured");
  }

  try {
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
        { role: "model", parts: [{ text: "Understood. I am a blood donation assistant ready to help with questions about donor eligibility, preparation, the donation process, and aftercare. How can I help you?" }] },
        { role: "user", parts: [{ text: message }] },
      ],
    });

    const reply = result.response.text();
    if (!reply) {
      throw new Error("Empty response from AI");
    }

    return reply;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error("chatbot error", {
      reason: error instanceof Error ? error.message : String(error),
    });
    throw new ApiError(500, "Failed to get a response from the chatbot");
  }
}
