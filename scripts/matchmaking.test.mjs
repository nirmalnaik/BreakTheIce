import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function loadTypeScript(path) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}
const { matchingFacts, matchSchema, validateMatches } = await loadTypeScript("../src/lib/matchmaking.ts");
const viewer = { id: "viewer", facts: [{ id: "working_on", text: "A Supabase app" }, { id: "topics", text: "TypeScript" }] };
const candidates = ["a", "b", "c"].map(id => ({ id, facts: [{ id: "working_on", text: `Project ${id}` }, { id: "topics", text: "TypeScript" }] }));
const raw = { matches: candidates.map(person => ({ attendee_id: person.id, your_fact_id: "working_on", their_fact_id: "working_on", angle: "complementary_work", opener: "collaborate", topic_fact_ids: ["topics"] })) };
const result = validateMatches(raw, viewer, candidates);
assert.equal(result.length, 3);
assert.ok(result.every(match => match.reason.includes(viewer.facts[0].text) && match.icebreaker.endsWith("?")));
assert.deepEqual(result[0].topics, ["TypeScript"]);
for (const invalid of [
  { matches: [] },
  { matches: [raw.matches[0], raw.matches[0], raw.matches[2]] },
  { matches: raw.matches.map((m, i) => i ? m : { ...m, attendee_id: "invented-person" }) },
  { matches: raw.matches.map((m, i) => i ? m : { ...m, their_fact_id: "invented-achievement" }) },
  { matches: raw.matches.map((m, i) => i ? m : { ...m, topic_fact_ids: ["invented-skill"] }) },
  { matches: raw.matches.map((m, i) => i ? m : { ...m, your_fact_id: "private-notes" }) },
]) assert.throws(() => validateMatches(invalid, viewer, candidates));
assert.equal(matchSchema(viewer, candidates).properties.matches.maxItems, 3);
const facts = matchingFacts({ id: "a", name: "A", headline: "Builder", bio: "Public bio", interests: ["AI"], networking_goals: ["Meet builders"], github_data: { repositories: [{ name: "public-project", description: "A small app", language: "TypeScript" }], languages: ["TypeScript"] } }, { looking_for: "A collaborator", working_on: "A project", people_to_meet: "Builders", topics: "AI", success_looks_like: "Three conversations" });
assert.ok(facts.facts.some(f => f.id === "repository_0"));
assert.ok(facts.facts.every(f => f.text.length <= 240));
console.log("PASS grounded recommendations, distinct real attendees, source evidence, topic validation, bounded public GitHub facts.");

const { geminiJSON } = await loadTypeScript("../src/lib/gemini.ts");
const originalFetch = globalThis.fetch;
const originalKey = process.env.GEMINI_API_KEY;
try {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-credential";
  globalThis.fetch = async (url, options) => {
    assert.ok(String(url).startsWith("https://generativelanguage.googleapis.com/v1beta/models/"));
    assert.equal(options.headers["x-goog-api-key"], process.env.GEMINI_API_KEY);
    assert.ok(!String(url).includes(process.env.GEMINI_API_KEY));
    const body = JSON.parse(options.body);
    assert.equal(body.generationConfig.responseMimeType, "application/json");
    assert.deepEqual(body.generationConfig.responseJsonSchema, matchSchema(viewer,candidates));
    return new Response(JSON.stringify({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(raw) }] } }] }), { status: 200 });
  };
  assert.deepEqual(await geminiJSON("Test input", matchSchema(viewer,candidates)), raw);
  globalThis.fetch = async () => new Response("quota", { status: 429 });
  await assert.rejects(geminiJSON("Test input", {}), /AI_RATE_LIMITED/);
  globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ finishReason: "MAX_TOKENS" }] }), { status: 200 });
  await assert.rejects(geminiJSON("Test input", {}), /AI_INCOMPLETE/);
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(geminiJSON("Test input", {}), /AI_NOT_CONFIGURED/);
  console.log("PASS Gemini REST JSON schema, server-only header auth, quota handling, incomplete-output rejection, missing-key handling.");
} finally { globalThis.fetch = originalFetch; if (originalKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = originalKey; }
