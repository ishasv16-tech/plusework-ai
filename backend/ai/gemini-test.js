import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { logger } from "../config/loger.js";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), "..", ".env"),
});

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Set it in backend/.env.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];
  let response;
  let lastError;

  for (const model of models) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: "Why is the sky blue?",
      });
      break;
    } catch (error) {
      lastError = error;
    }
  }

  if (!response.text) {
    if (lastError) {
      throw lastError;
    }
    throw new Error("Gemini returned an empty response.");
  }

  logger.info(response.text);
}

main().catch((error) => {
  logger.error("Gemini test failed:", error.message);
  process.exitCode = 1;
});