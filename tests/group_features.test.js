import test from "node:test";
import assert from "node:assert/strict";
import { parseGroupMemoryCommand, pickFakeQuestion, shuffleFakeOptions, FAKE_QUESTIONS } from "../src/group_features.js";

test("memory commands parse and retain search phrase", () => {
  assert.deepEqual(parseGroupMemoryCommand("/save"), { type: "save" });
  assert.deepEqual(parseGroupMemoryCommand("/memories"), { type: "list" });
  assert.deepEqual(parseGroupMemoryCommand("/memories@Dictator6bot"), { type: "list" });
  assert.deepEqual(parseGroupMemoryCommand("المحفوظات"), { type: "list" });
  assert.deepEqual(parseGroupMemoryCommand("اعرض المحفوظات"), { type: "list" });
  assert.deepEqual(parseGroupMemoryCommand("ذكريات اليوم"), { type: "today" });
  assert.deepEqual(parseGroupMemoryCommand("ذكريات الشهر"), { type: "month" });
  assert.deepEqual(parseGroupMemoryCommand("/memory_search رحلة جميلة"), { type: "search", query: "رحلة جميلة" });
  assert.deepEqual(parseGroupMemoryCommand("/memory_delete 17"), { type: "delete", id: 17 });
  assert.deepEqual(parseGroupMemoryCommand("/memory_month"), { type: "month" });
  assert.deepEqual(parseGroupMemoryCommand("/memory_today"), { type: "today" });
  assert.deepEqual(parseGroupMemoryCommand("/memory_quiz"), { type: "quiz" });
});

test("fake game commands parse", () => {
  assert.deepEqual(parseGroupMemoryCommand("/مين_المزيف"), { type: "fake_start" });
  assert.deepEqual(parseGroupMemoryCommand("/كشف_المزيف"), { type: "fake_close" });
});

test("fake question selection always returns a known prompt", () => {
  assert.ok(FAKE_QUESTIONS.includes(pickFakeQuestion(() => 0)));
  assert.equal(pickFakeQuestion(() => 0), FAKE_QUESTIONS[0]);
});

test("fake options retain exactly one real answer after shuffling", () => {
  for (let n = 0; n < 20; n++) {
    const options = shuffleFakeOptions("real", ["fake one", "fake two"], () => (n * 0.17) % 1);
    assert.equal(options.length, 3);
    assert.equal(options.filter(x => x.real).length, 1);
    assert.equal(options.find(x => x.real).text, "real");
    assert.deepEqual(options.map(x => x.index), [0, 1, 2]);
  }
});

test("group memory display includes original author, saver, and both dates", async () => {
  const { formatGroupMemory } = await import("../src/group_features.js");
  const output = formatGroupMemory({
    id: 12,
    text_content: "ذكرى تجريبية",
    author_name: "صاحب الرسالة",
    saved_by_name: "الشخص الحافظ",
    message_date: "2026-12-16T12:00:00.000Z",
    created_at: "2026-12-17 15:30:00"
  });
  assert.match(output, /ذكرى تجريبية/);
  assert.match(output, /صاحب الرسالة/);
  assert.match(output, /الشخص الحافظ/);
  assert.match(output, /تاريخ إرسالها/);
  assert.match(output, /تاريخ الحفظ/);
});
