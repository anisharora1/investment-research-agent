// lib/nodes/gatherInfo.ts

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from "dotenv";

dotenv.config();

const llm = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GEMINI_API_KEY,
});

// A small helper that calls Tavily's REST API directly with one query.
// We're using plain fetch here (not a LangChain wrapper) so you can see
// exactly what's being sent and received — no hidden abstraction.
async function searchTavily(query: string) {
    const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            api_key: process.env.TAVILY_API_KEY,
            query,
            max_results: 3,
        }),
    });

    const data = await response.json();

    // data.results is an array of { title, url, content }.
    // We just need the content, concatenated into one readable block.
    return data.results
        .map((r: { title: string; content: string }) => `- ${r.title}: ${r.content}`)
        .join("\n");
}

export async function gatherInfo(state: { companyName: string }) {
    console.log("gatherInfo received state:", state);

    // Three targeted queries, each aimed at a different part of AnalysisSchema.
    const queries = [
        `${state.companyName} business model overview what they do`,
        `${state.companyName} recent news 2026`,
        `${state.companyName} competitors financial performance`,
    ];

    // Run all three searches in parallel — no reason to wait for one
    // before starting the next, since they're independent.
    const results = await Promise.all(queries.map(searchTavily));

    const combinedResearch = `
BUSINESS MODEL SEARCH RESULTS:
${results[0]}

RECENT NEWS SEARCH RESULTS:
${results[1]}

COMPETITORS & FINANCIALS SEARCH RESULTS:
${results[2]}
`;

    console.log("Combined Tavily research:", combinedResearch);

    // Now Gemini's job changes: it's not recalling facts from memory,
    // it's reading and summarizing the real search results we just fetched.
    const prompt = `Here are real, current web search results about the company "${state.companyName}":

${combinedResearch}

Based ONLY on these search results, write a clear, factual research summary covering: what the company does, their business model, notable recent news, and their competitive position. If the search results don't cover something, say so honestly rather than guessing.`;

    const response = await llm.invoke(prompt);

    console.log("Gemini summary of research:", response.content);

    return { research: response.content };
}