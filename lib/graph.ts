import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { gatherInfo } from "./nodes/gatherInfo";
import { analyze } from "./nodes/analyze";
import { decide } from "./nodes/decide";
import { AnalysisSchema, DecisionSchema } from "./schemas";
import { z } from "zod";

const AgentState = Annotation.Root({
    companyName: Annotation<string>(),
    research: Annotation<string>(),
    analysis: Annotation<z.infer<typeof AnalysisSchema>>(),
    decision: Annotation<z.infer<typeof DecisionSchema>>(),
});

// TODO: build the graph here — addNode x3, addEdge x4, compile

const graph = new StateGraph(AgentState)
    .addNode("gatherInfo", gatherInfo)
    .addNode("analyze", analyze)
    .addNode("decide", decide)
    .addEdge(START, "gatherInfo")
    .addEdge("gatherInfo", "analyze")
    .addEdge("analyze", "decide")
    .addEdge("decide", END)
    .compile();

export default graph;