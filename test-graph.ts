import { StateGraph, Annotation, START, END } from '@langchain/langgraph';

const TestState = Annotation.Root({
    input: Annotation<String>(),
    output: Annotation<String>(),
});

async function NodeA(state: typeof TestState.State) {
    console.log("Node A received state -> ", state);
    return { output: "Proccessed by node A" };
}

async function NodeB(state: typeof TestState.State) {
    console.log("Node B received state", state);
    return { output: state.output + "-> then by node B" };
}

const graph = new StateGraph(TestState)
    .addNode("NodeA", NodeA)
    .addNode("NodeB", NodeB)
    .addEdge(START, "NodeA")
    .addEdge("NodeA", "NodeB")
    .addEdge("NodeB", END)
    .compile();

async function main() {
    const result = await graph.invoke({ input: "Test Data" });
    console.log("Final Result:-", result.output);
}

main();

