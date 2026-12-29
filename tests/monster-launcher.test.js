import test from "node:test";
import assert from "node:assert/strict";
import { monsterWorldButton } from "../src/worker.js";

test("MONSTER WORLD launcher accepts HTTPS URLs and builds a Telegram Web App button",()=>{
 const button=monsterWorldButton({MONSTER_WORLD_URL:"https://monster-world-staging.example.workers.dev/"});
 assert.deepEqual(button,{text:"🐉 افتح MONSTER WORLD",web_app:{url:"https://monster-world-staging.example.workers.dev/"}});
});

test("MONSTER WORLD launcher rejects missing or insecure URLs",()=>{
 assert.equal(monsterWorldButton({}),null);
 assert.equal(monsterWorldButton({MONSTER_WORLD_URL:"http://example.com"}),null);
 assert.equal(monsterWorldButton({MONSTER_WORLD_URL:"javascript:alert(1)"}),null);
});

test("MONSTER WORLD launcher rejects URLs containing embedded credentials",()=>{
 assert.equal(monsterWorldButton({MONSTER_WORLD_URL:"https://user:pass@example.com"}),null);
});
