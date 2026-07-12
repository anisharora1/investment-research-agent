// app/page.tsx
"use client";

import { useState } from "react";

type ResearchResult = {
  companyName: string;
  research: string;
  analysis: {
    companyOverview: string;
    businessModel: string;
    financialHealth: string;
    strengths: string[];
    risks: string[];
    recentNews: string;
    marketPosition: string;
  };
  decision: {
    decision: "Invest" | "Pass";
    confidenceScore: number;
    reasoning: string;
    keyTakeaway: string;
    whatToWatch: string[];
  };
};
function isValidCompanyName(input: string): string | null {
  const trimmed = input.trim();

  if (trimmed.length === 0) return "Please enter a company name.";
  if (trimmed.length > 60) return "That looks too long for a company name — try just the name, e.g. 'Zomato'.";
  if (trimmed.split(/\s+/).length > 6) return "Please enter just the company name, not a full sentence.";
  if (/[.!?]{1}\s+[A-Z]/.test(trimmed)) return "That looks like a sentence, not a company name — try something like 'Tesla' or 'Reliance Industries'.";

  return null; // valid
}
export default function Home() {
  const [companyName, setCompanyName] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);


  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const validationError = isValidCompanyName(companyName);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName }),
      });

      if (!res.ok) throw new Error("Something went wrong while researching this company.");

      const data: ResearchResult = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error occurred.");
    } finally {
      setLoading(false);
    }
  }

  const isInvest = result?.decision.decision === "Invest";

  return (
    <main className="min-h-screen bg-[#0B1120] text-[#E8ECF4]">
      <div className="max-w-3xl mx-auto px-6 py-14">
        {/* Eyebrow */}
        <p className="font-mono text-xs tracking-[0.2em] text-[#8D96AC] mb-3 uppercase">
          Altuni Research Terminal
        </p>
        <h1 className="text-3xl md:text-4xl mb-2" style={{ fontFamily: "Georgia, serif" }}>
          AI Investment Research Agent
        </h1>
        <p className="text-[#8D96AC] mb-10">
          Enter a company. The agent researches it live and returns an Invest / Pass call with full reasoning.
        </p>

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex gap-3 mb-4">
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Zomato"
            className="flex-1 bg-[#141E33] border border-[#24304D] rounded-lg px-4 py-3 text-[#E8ECF4] placeholder-[#5C6580] focus:outline-none focus:border-[#D4AF37] transition-colors"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-lg font-mono text-sm tracking-wide bg-[#D4AF37] text-[#0B1120] font-semibold hover:bg-[#e0bd4d] disabled:bg-[#4a4632] disabled:text-[#8D96AC] transition-colors"
          >
            {loading ? "Researching..." : "Research"}
          </button>
        </form>

        {loading && (
          <p className="font-mono text-sm text-[#8D96AC] mb-8 animate-pulse">
            ▸ gathering data · analyzing · deciding — this can take 15–30s
          </p>
        )}

        {error && (
          <p className="text-[#F0665E] bg-[#2a1516] border border-[#F0665E]/30 rounded-lg px-4 py-3 mb-8">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-6">
            {/* Signature verdict card */}
            <div
              className="relative bg-[#141E33] border border-[#24304D] rounded-xl p-6 mb-8 overflow-hidden"
              style={{ borderLeft: `4px solid ${isInvest ? "#3FD68C" : "#F0665E"}` }}
            >
              <p className="font-mono text-xs tracking-[0.2em] text-[#8D96AC] mb-2 uppercase">
                {result.companyName} · Verdict
              </p>
              <h2
                className="text-4xl mb-4"
                style={{ fontFamily: "Georgia, serif", color: isInvest ? "#3FD68C" : "#F0665E" }}
              >
                {isInvest ? "Invest ▲" : "Pass ▼"}
              </h2>

              {/* confidence meter */}
              <div className="flex items-center gap-3 mb-4">
                <span className="font-mono text-xs text-[#8D96AC] w-24">CONFIDENCE</span>
                <div className="flex gap-1">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-3 h-4 rounded-sm"
                      style={{
                        background:
                          i < Math.round(result.decision.confidenceScore / 10)
                            ? "#D4AF37"
                            : "#24304D",
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono text-sm text-[#D4AF37]">
                  {result.decision.confidenceScore}%
                </span>
              </div>

              <div className="h-px bg-[#24304D] mb-4" />
              <p className="text-[#E8ECF4]">{result.decision.keyTakeaway}</p>
            </div>

            <Section label="Why this decision">
              <p>{result.decision.reasoning}</p>
            </Section>

            <Section label="What to watch">
              <List items={result.decision.whatToWatch} />
            </Section>

            <Section label="Company overview">
              <p>{result.analysis.companyOverview}</p>
            </Section>

            <Section label="Business model">
              <p>{result.analysis.businessModel}</p>
            </Section>

            <Section label="Financial health">
              <p>{result.analysis.financialHealth}</p>
            </Section>

            <div className="grid md:grid-cols-2 gap-4">
              <Section label="Strengths" accent="#3FD68C">
                <List items={result.analysis.strengths} />
              </Section>
              <Section label="Risks" accent="#F0665E">
                <List items={result.analysis.risks} />
              </Section>
            </div>

            <Section label="Market position">
              <p>{result.analysis.marketPosition}</p>
            </Section>

            <Section label="Recent news">
              <p>{result.analysis.recentNews}</p>
            </Section>
          </div>
        )}
      </div>
    </main>
  );
}

function Section({
  label,
  children,
  accent,
}: {
  label: string;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="mb-4 bg-[#141E33] border border-[#24304D] rounded-lg p-5">
      <p
        className="font-mono text-xs tracking-[0.15em] uppercase mb-3"
        style={{ color: accent || "#8D96AC" }}
      >
        {label}
      </p>
      <div className="text-[#C7CDDB] leading-relaxed text-sm">{children}</div>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-[#5C6580] font-mono text-xs mt-1">—</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}