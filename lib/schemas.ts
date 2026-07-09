// lib/schemas.ts
// Shared Zod schemas — single source of truth for both the LLM
// structured output AND the TypeScript types used across nodes/state.

import { z } from "zod";

export const AnalysisSchema = z.object({
    companyOverview: z.string().describe("Plain-English explanation of what this company does, written for someone with zero business background"),
    businessModel: z.string().describe("How the company actually makes money, explained simply"),
    financialHealth: z.string().describe("Simple summary of whether the company is financially healthy — avoid jargon like P/E ratios unless explained"),
    strengths: z.array(z.string()).describe("Key positive signals, each explained in one plain sentence"),
    risks: z.array(z.string()).describe("Key risks or red flags, each explained in one plain sentence a beginner would understand"),
    recentNews: z.string().describe("Summary of recent, relevant news or developments"),
    marketPosition: z.string().describe("Who their main competitors are and how this company compares"),
});

export const DecisionSchema = z.object({
    decision: z.enum(["Invest", "Pass"]).describe("Final investment recommendation"),
    confidenceScore: z.number().min(0).max(100).describe("How confident this recommendation is, 0-100"),
    reasoning: z.string().describe("Clear explanation of why this decision was made, written for a beginner"),
    keyTakeaway: z.string().describe("One-sentence summary a beginner could remember"),
    whatToWatch: z.array(z.string()).describe("Things the investor should keep monitoring going forward"),
});