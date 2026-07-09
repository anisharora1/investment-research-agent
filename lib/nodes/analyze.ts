// lib/nodes/analyze.ts

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from "dotenv";
import { AnalysisSchema } from "../schemas";

dotenv.config({ path: ".env.local" });

const llm = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.1,
});

// .withStructuredOutput() returns a NEW model instance that,
// when invoked, returns an object matching AnalysisSchema —
// not a raw string like in gatherInfo.
const structuredLlm = llm.withStructuredOutput(AnalysisSchema);

export async function analyze(state: { companyName: string; research: string }) {
    console.log("analyze received state:", state);

    const prompt = `You are analyzing the company "${state.companyName}" for a first-time investor who has zero prior business or finance knowledge.

Here is the raw research gathered about the company:
${state.research}

Based on this, produce a beginner-friendly analysis. Avoid financial jargon — if you must use a term, explain it in plain words. Be specific and factual, not generic.`;

    const analysis = await structuredLlm.invoke(prompt);

    console.log("Structured analysis:", analysis);

    return { analysis };
    // Note: "analysis" here is already the full structured object
    // (companyOverview, strengths, risks, etc.) — no parsing needed.
}