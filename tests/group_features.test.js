import test from "node:test";
import assert from "node:assert/strict";
import { parseGroupMemoryCommand, pickFakeQuestion, shuffleFakeOptions, FAKE_QUESTIONS } from "../src/group_features.js";

test("memory commands parse and retain search phrase", () => {
  assert.deepEqual(parseGroupMemoryCommand("/save"), { type: "save" });
  assert.deepEqual(parseGroupMemoryCommand("/memories"), { type: "list" });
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
