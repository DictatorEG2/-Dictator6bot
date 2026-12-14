import test from "node:test";
import assert from "node:assert/strict";
import {
  DICTATOR_SYSTEM_PROMPT,
  extractAiPrompt,
  buildAiMessages,
  getGreetingReply,
  getKnownReply,
  getUnitedNationsLaw
} from "../src/ai.js";

test("addresses the AI by the full Dictator name and keeps the question", () => {
  assert.equal(extractAiPrompt({ text: "ديكتاتور كيف حالك" }, "Dictator6bot"), "كيف حالك");
});

test("accepts the short Dictator address", () => {
  assert.equal(extractAiPrompt({ text: "ديك وسؤال مهم" }, "Dictator6bot"), "وسؤال مهم");
});

test("answers when the user replies directly to the bot", () => {
  assert.equal(extractAiPrompt({
    text: "كيف حالك؟",
    reply_to_message: { from: { username: "Dictator6bot" } }
  }, "Dictator6bot"), "كيف حالك؟");
});

test("does not treat a bare name as an AI question", () => {
  assert.equal(extractAiPrompt({ text: "ديكتاتور" }, "Dictator6bot"), "");
});

test("uses the Dictator persona rather than the Code persona", () => {
  assert.match(DICTATOR_SYSTEM_PROMPT, /أنت الديكتاتور نفسه/);
  assert.match(DICTATOR_SYSTEM_PROMPT, /صانعك ومبرمجك هو @Dictator_EG وحده/);
  assert.doesNotMatch(DICTATOR_SYSTEM_PROMPT, /كود/);
});

test("keeps the system persona in generated AI messages", () => {
  const messages = buildAiMessages({ prompt: "كيف حالك؟" });
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].content, /القائد الأعلى/);
  assert.equal(messages.at(-1).content, "كيف حالك؟");
});

test("preserves the greeting and United Nations law shortcuts", () => {
  assert.match(getGreetingReply("السلام عليكم"), /وعليكم السلام/);
  assert.match(getUnitedNationsLaw("البند 30"), /الديكتاتور هو القائد الأعلى/);
});

test("answers creator identity without AI hallucination", () => {
  assert.match(getKnownReply("من صنعك"), /@Dictator_EG/);
  assert.match(getKnownReply("من برمجك"), /@Dictator_EG/);
  assert.doesNotMatch(getKnownReply("من مطورك"), /كود/i);
});

test("answers stable general knowledge accurately", () => {
  assert.match(getKnownReply("ما هي الوان قوس قزح"), /الأحمر، البرتقالي، الأصفر، الأخضر، الأزرق، النيلي، والبنفسجي/);
});

test("returns Germany local time from the runtime clock", () => {
  const result = getKnownReply("الساعة كام في المانيا دلوقتي", new Date("2026-12-14T12:00:00Z"));
  assert.match(result, /الساعة الآن في ألمانيا/);
});
