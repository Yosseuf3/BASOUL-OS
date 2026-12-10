import OpenAI from "openai";
const model = process.env.R1_OPENAI_MODEL || "gpt-5.6-luna";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30_000, maxRetries: 1 });
try {
  await client.models.retrieve(model);
  const response = await client.responses.create({ model, input: "Reply with exactly: R1 connected", max_output_tokens: 20 });
  if (!response.output_text.toLowerCase().includes("r1 connected")) throw new Error("Unexpected minimal response");
  console.log(JSON.stringify({ health: "passed", provider: "openai", model: response.model, request: "passed", usage: response.usage?.total_tokens ?? 0 }));
} catch (error) {
  const status = error && typeof error === "object" && "status" in error ? error.status : "network";
  console.error(JSON.stringify({ health: "failed", provider: "openai", status }));
  process.exit(1);
}
