// lib/nodes/decide.ts

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from "dotenv";
import { DecisionSchema, AnalysisSchema } from "../schemas";
import { z } from "zod";

dotenv.config({ path: ".env.local" });

const llm = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.1,
});

const structuredLlm = llm.withStructuredOutput(DecisionSchema);

export async function decide(state: {
    companyName: string;
    analysis: z.infer<typeof AnalysisSchema>;
}) {
    console.log("decide received state:", state);

    // We pass the analysis object as JSON text inside the prompt —
    // the LLM reads it as context, it doesn't need to be structured
    // going IN, only coming OUT.
    const prompt = `You are making a final Invest/Pass recommendation for "${state.companyName}", for a first-time investor with no prior experience.

Here is the analysis gathered so far:
${JSON.stringify(state.analysis, null, 2)}

Based on this, decide clearly: Invest or Pass. Justify your reasoning in plain language a beginner would understand. Be honest about uncertainty — don't inflate confidence if the picture is mixed.`;

    const decision = await structuredLlm.invoke(prompt);

    console.log("Structured decision:", decision);

    return { decision };
}