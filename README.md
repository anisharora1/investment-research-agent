# AI Investment Research Agent

An AI agent that takes a company name, researches it using live web search, and returns a clear **Invest / Pass** recommendation with full, beginner-friendly reasoning — built on Next.js, LangGraph.js, and Gemini.

---

> [!IMPORTANT]
> **Submission Deliverables:**
> - **Zip Folder Link of the Assignment:** [https://drive.google.com/drive/folders/1EbZPzF9TlddvPvFfJIt7uBz6tYzWLS86?usp=sharing](https://drive.google.com/drive/folders/1EbZPzF9TlddvPvFfJIt7uBz6tYzWLS86?usp=sharing)
> - **LLM Chat Session Transcript/Logs:** [https://claude.ai/share/1a9852e6-e0c5-457e-b46a-675d768868bd](https://claude.ai/share/1a9852e6-e0c5-457e-b46a-675d768868bd)

---

## Overview

This project is a full-stack AI agent that:

1. Takes a company name as input from a simple web dashboard
2. Runs real, live web searches (via Tavily) to gather current information about the company
3. Uses an LLM (Google Gemini) to analyze that research into a structured breakdown — business model, financial health, strengths, risks, market position, recent news
4. Uses a second LLM call to make a final **Invest** or **Pass** decision, with a confidence score and clear reasoning
5. Displays everything on an attractive, dashboard-style results page

The target user is explicitly a **first-time investor with no prior finance background** — every field is written in plain language, avoiding unexplained jargon.

---

## How to run it

### Prerequisites
- Node.js 18+
- A free [Google AI Studio](https://aistudio.google.com/apikey) API key (Gemini)
- A free [Tavily](https://tavily.com) API key (web search)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create a .env file in the project root with:
GEMINI_API_KEY=your_gemini_key_here
TAVILY_API_KEY=your_tavily_key_here

# 3. Run the dev server
npm run dev

# 4. Open http://localhost:3000
```

Enter a company name (e.g. "Zomato", "Tesla", "Tata Consultancy Services") and click **Research**. A full analysis typically takes 15–30 seconds, since it involves 3 live web searches plus 3 LLM calls.

---

## How it works

### System design

```mermaid
flowchart TD
    A["Browser<br/>React dashboard"] -->|"POST companyName"| B["Next.js API route<br/>/api/research"]
    B --> D

    subgraph Agent["LangGraph.js agent"]
        D["gatherInfo"] --> E["analyze"] --> F["decide"]
    end

    D -.->|"3 parallel searches"| G[("Tavily API")]
    D -.->|"summarize"| H[("Gemini API")]
    E -.->|"structured analysis"| H
    F -.->|"structured decision"| H

    F --> B
    B -->|"JSON result"| A
```

Plain-text version of the same flow, for anyone viewing this file without Mermaid support:

```
Browser (React UI)
      │  POST { companyName }
      ▼
Next.js API route (/api/research)
      │
      ▼
LangGraph.js agent (StateGraph)
      │
   ┌──┴─────────────────────────────┐
   │  gatherInfo → analyze → decide │
   └──┬─────────────────────────────┘
      │
      ├── gatherInfo  → Tavily API (3 parallel searches) + Gemini (summarize)
      ├── analyze     → Gemini + structured output (Zod schema)
      └── decide       → Gemini + structured output (Zod schema)
      │
      ▼
JSON result → rendered as a dashboard
```

### The agent (LangGraph.js)

The agent is a linear `StateGraph` with three nodes sharing one state object:

```
START → gatherInfo → analyze → decide → END
```

**State shape:**
```typescript
{
  companyName: string,
  research: string,
  analysis: { ...structured object, see schema below },
  decision: { ...structured object, see schema below }
}
```

Each node receives the *entire* current state, and returns only the fields it wants to update — LangGraph.js merges the returned object into the existing state automatically. This means each node has zero knowledge of how earlier fields were produced; `analyze` doesn't know or care that `research` came from Tavily + Gemini specifically, it just consumes `state.research`.

**Node 1 — `gatherInfo`**
- Runs 3 targeted Tavily web searches in parallel:
  - `"{company} business model overview what they do"`
  - `"{company} recent news 2026"`
  - `"{company} competitors financial performance"`
- Combines the raw search results and hands them to Gemini with an explicit instruction: *summarize based ONLY on these search results; if something isn't covered, say so rather than guessing* — this reduces hallucination by grounding the model in retrieved data rather than its own training memory.
- Returns `{ research: string }`

**Node 2 — `analyze`**
- Takes `state.research`, asks Gemini to break it down for a beginner investor
- Uses `.withStructuredOutput()` with a Zod schema, so the LLM's response is guaranteed to match a defined shape (no manual JSON parsing, no stray text to strip)
- Returns `{ analysis: {...} }` (see schema below)

**Node 3 — `decide`**
- Takes `state.analysis` (not the raw research — deliberately, to keep this node focused purely on judgment over already-processed information)
- Uses `.withStructuredOutput()` with a second Zod schema to produce a final, constrained `Invest`/`Pass` decision
- Returns `{ decision: {...} }`

### Schemas (Zod)

Using Zod serves two purposes at once: it defines the exact JSON shape the LLM must return (via `.withStructuredOutput()`), and it derives the matching TypeScript types automatically (`z.infer<typeof Schema>`) — one source of truth for both runtime validation and compile-time types.

```typescript
const AnalysisSchema = z.object({
  companyOverview: z.string(),   // plain-English "what do they do"
  businessModel: z.string(),     // how they make money
  financialHealth: z.string(),   // simplified financial summary
  strengths: z.array(z.string()),
  risks: z.array(z.string()),
  recentNews: z.string(),
  marketPosition: z.string(),    // competitors & comparison
});

const DecisionSchema = z.object({
  decision: z.enum(["Invest", "Pass"]),  // constrained to exactly these two values
  confidenceScore: z.number().min(0).max(100),
  reasoning: z.string(),
  keyTakeaway: z.string(),
  whatToWatch: z.array(z.string()),
});
```

Constraining `decision` to a Zod enum (rather than free text) matters practically: the frontend can safely branch on `decision.decision === "Invest"` for badge coloring without worrying about the model returning variant phrasings like "invest" or "Consider investing."

### Frontend

- Next.js App Router, single page (`app/page.tsx`), client component
- Form submits to `/api/research`, shows a loading state (since the full pipeline takes 15–30s), then renders the structured result into a dashboard: a "verdict card" (decision, confidence meter, key takeaway) followed by expandable sections for each part of the analysis
- Design direction: a "research terminal" aesthetic (deep navy background, serif display type for the verdict, monospace for data/labels, gold accent for confidence) — chosen to feel like a finance research tool rather than a generic SaaS template

### Project structure

```
investment-research-agent/
├── app/
│   ├── page.tsx                  # frontend dashboard
│   └── api/
│       └── research/
│           └── route.ts          # POST endpoint, runs the graph
├── lib/
│   ├── graph.ts                  # StateGraph: nodes + edges + compile
│   ├── schemas.ts                # shared Zod schemas
│   └── nodes/
│       ├── gatherInfo.ts         # Tavily search + Gemini summarize
│       ├── analyze.ts            # Gemini + structured analysis
│       └── decide.ts             # Gemini + structured decision
├── .env                          # GEMINI_API_KEY, TAVILY_API_KEY
└── package.json
```

---

## Key decisions & trade-offs

- **Linear graph, no branching/looping.** The graph is a straight `gatherInfo → analyze → decide` sequence rather than using LangGraph.js's conditional edges. This satisfies the requirement to use LangGraph.js's state/node/edge model without adding complexity that wasn't necessary for a first version. A natural extension (noted below) would add a loop for low-confidence results.
- **Structured output (Zod) instead of free-text parsing.** Every LLM call that feeds the UI uses `.withStructuredOutput()` rather than asking for "JSON" in a prompt and parsing it manually. This trades a small amount of setup for much higher reliability — no broken JSON, no stray text to strip, and TypeScript types come for free.
- **Multiple targeted searches instead of one broad search.** Early testing showed that a single vague search left fields like `marketPosition` weak and generic (the model would say "not enough information" about competitors). Splitting into 3 targeted queries (business model, recent news, competitors/financials) run in parallel fixed this at a small, acceptable cost in complexity and API usage.
- **Low temperature (0.1) on `analyze` and `decide`.** LLM output is inherently probabilistic — the same company could get "Invest" on one run and "Pass" on another, especially for borderline cases. Since investment recommendations should be reasonably consistent for the same input, temperature was lowered on the two judgment-making nodes. Note: this reduces but does not eliminate variance — see limitations below.
- **`decide` reads only `state.analysis`, not raw `state.research`.** This keeps each node doing exactly one job: `analyze` interprets raw research, `decide` makes a judgment call based on that interpretation, rather than re-reading raw text.
- **Input validation on both client and server.** The frontend rejects paragraph-like input (too long, too many words, sentence punctuation) before making an API call, for good UX and to avoid wasting API quota. The API route repeats a similar check server-side, since client-side validation alone can be bypassed by anyone calling the endpoint directly (e.g. via Postman or curl).
- **Left out (for time):** persistent storage/history of past research runs, authentication, financial-statement APIs (e.g. Alpha Vantage) for hard numeric data, and streaming the LLM's response token-by-token to the UI.

---

## Example runs

### Zomato

**Verdict:** Invest — Confidence: 75%

**Key takeaway:** Zomato has finally turned profitable, largely thanks to its fast grocery delivery service (Blinkit), but its financial stability is still quite new.

**Strengths:**
- Recently achieved overall profitability after years of losses — a real turnaround
- Blinkit (quick commerce) is performing very well and is a key driver of that profitability
- Diversified across food delivery, grocery delivery, and B2B restaurant supply — not reliant on one income source

**Risks:**
- Profitability is new — years of prior losses mean the current stability hasn't been tested over a long period
- Heavily reliant on Blinkit's continued strong performance; a slowdown there would hit overall profits

**What to watch:** whether profitability holds long-term, Blinkit's continued growth, competitive pressure in food/grocery delivery, and growth of other segments like Hyperpure so the business isn't over-reliant on one segment.

### Tesla

**Verdict:** Pass — Confidence: 55%

**Key takeaway:** Tesla is highly profitable per vehicle compared to its competitors, but it is currently undergoing a massive, high-risk transition toward self-driving cars (Robotaxis) and humanoid robots (Optimus), while its stock trades at a very high valuation.

**Strengths:**
- Strong financial position with a low debt-to-equity ratio of 0.19, indicating low debt compared to what the company owns.
- Highly profitable per vehicle, generating over $20,000 in profit per car while many competitors are losing money on their electric vehicles.
- Delivering strong vehicle counts, with Q2 2026 delivery numbers exceeding Wall Street expectations.

**Risks:**
- The company is pivoting away from its core business by ending production of its premium Model S and Model X vehicles to focus on robotics and autonomy.
- Massive, capital-intensive bets: Tesla is planning over $25 billion in capital expenditures to fund Robotaxi infrastructure and Optimus assembly lines, which may take years to pay off.
- The stock trades at a very high valuation, meaning any delays in their self-driving or robotics plans could lead to a sharp decline in stock price.

**What to watch:** The progress and launch of their Robotaxi network, the production scaling of the Optimus robot (aiming for up to 1 million units per year), and overall electric vehicle sales margins as competition intensifies.

---

### Netflix

**Verdict:** Invest — Confidence: 82%

**Key takeaway:** Netflix remains the undisputed leader in video streaming, with accelerating revenue, expanding profit margins, and a fast-growing advertising business.

**Strengths:**
- Strong growth: Revenue grew 16% year-over-year to $45 billion, with the total subscriber base exceeding 325 million global users.
- Expanding profitability: Operating margins increased to 29.5% and are projected to reach 31.5% in 2026, showing excellent cost management.
- Diversified revenue: Their new ad-supported subscription tier has already grown to represent 3% of total revenues, offering a new path for growth.
- Powerful content library: Continued ability to produce massive cultural hits and franchise sequels (e.g., *Enola Holmes 3*) that keep users subscribed.

**Risks:**
- Intense competition: Traditional media conglomerates like Disney (Disney+/Hulu) and tech giants like Amazon and Apple are spending heavily to win subscribers.
- Maturing market: Domestic subscriber growth in mature markets like the US is slowing, putting more pressure on international markets and ad revenues.

**What to watch:** The growth of the ad-supported tier as a percentage of total revenue, subscription growth in international markets, and content spending efficiency compared to competitors.

---

## What I would improve with more time

- **Add a conditional/looping edge in LangGraph.js:** if `confidenceScore` comes back low, route back to `gatherInfo` to search again with refined queries before finalizing a decision, rather than always running the pipeline exactly once.
- **Bring in real financial data** (e.g. Alpha Vantage or Financial Modeling Prep) for public companies, so `financialHealth` is grounded in actual numbers (revenue, margins, debt) rather than only search-summarized text.
- **Reduce LLM non-determinism further**, e.g. by running the `decide` step multiple times and taking a majority vote, for more stable recommendations on borderline companies.
- **Stream responses to the UI** node-by-node (show research as it's found, then analysis, then decision) instead of one long loading spinner, to make the 15–30s wait feel more responsive.
- **Add caching** for repeated lookups of the same company within a short time window, to avoid redundant API costs.
- **Persist past research runs** so a user can revisit previous results without re-running the agent.

---

## Tech stack

- **Frontend/Backend:** Next.js (App Router) + TypeScript
- **Agent orchestration:** LangGraph.js (`StateGraph`)
- **LLM:** Google Gemini (`gemini-2.5-flash`) via `@langchain/google-genai`
- **Web search:** Tavily API
- **Schema validation / structured output:** Zod
- **Styling:** Tailwind CSS
