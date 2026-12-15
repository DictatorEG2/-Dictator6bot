import test from "node:test";
import assert from "node:assert/strict";
import { resolveGameAlias } from "../src/worker.js";

test("resolves shared games and common Arabic typos",()=>{
  assert.equal(resolveGameAlias("شترنج"),"chess");
  assert.equal(resolveGameAlias("اكساوو"),"xo");
  assert.equal(resolveGameAlias("الزاكرة"),"memory");
  assert.equal(resolveGameAlias("داماا"),"checkers");
  assert.equal(resolveGameAlias("اربعة على التوالي"),"connect4");
});

test("routes Mini App-only games without mapping them to bot engines",()=>{
  assert.equal(resolveGameAlias("السلم والثعبان"),"snakes");
  assert.equal(resolveGameAlias("اونو"),"uno");
  assert.equal(resolveGameAlias("ترتيب السوائل"),"watersort");
});

test("does not turn ordinary chat into a game command",()=>{
  assert.equal(resolveGameAlias("كيف حالك"),null);
  assert.equal(resolveGameAlias("شكرا"),null);
  assert.equal(resolveGameAlias(""),null);
  assert.equal(resolveGameAlias("هذه رسالة طويلة ليست اسم لعبة إطلاقا"),null);
});
