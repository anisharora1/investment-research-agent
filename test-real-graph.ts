import graph from "./lib/graph";

async function main() {
    const result = await graph.invoke({
        companyName: "Zomato"
    })
    console.log(result);
}
main();
