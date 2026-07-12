// app/api/research/route.ts

import { NextRequest, NextResponse } from "next/server";
import graph from "../../../lib/graph";

// App Router convention: exporting a function named after the HTTP method
// (POST here) is how Next.js knows what to run for POST requests to this path.
export async function POST(request: NextRequest) {

    try {
        // The browser will send { companyName: "..." } as JSON in the request body.
        const body = await request.json();
        const { companyName } = body;
        if (!companyName || typeof companyName !== "string") {
            return NextResponse.json({ error: "companyName is required" }, { status: 400 });
        }

        const trimmed = companyName.trim();
        if (trimmed.length === 0 || trimmed.length > 60 || trimmed.split(/\s+/).length > 6) {
            return NextResponse.json(
                { error: "companyName must be a short company name, not a paragraph" },
                { status: 400 }
            );
        }

        // Basic guard: don't even attempt the graph if there's nothing to research.
        if (!companyName || typeof companyName !== "string") {
            return NextResponse.json(
                { error: "companyName is required" },
                { status: 400 }
            );
        }

        console.log("API route received request for:", companyName);

        // This is the exact same call you've been making in test-real-graph.ts —
        // nothing about the graph itself changes here.
        const result = await graph.invoke({ companyName });

        return NextResponse.json(result);
    } catch (error) {
        console.error("Error running research graph:", error);
        return NextResponse.json(
            { error: "Something went wrong while researching the company" },
            { status: 500 }
        );
    }
}