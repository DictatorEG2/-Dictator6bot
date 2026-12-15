import test from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS, resolvePenalty, nextShooter, isWinner } from "../public/penalty-rules.js";
test("penalty directions cover center, sides and upper corners",()=>{assert.deepEqual(DIRECTIONS,["left","center","right","upper-left","upper-right"])});
test("a shot scores only when it differs from keeper dive",()=>{assert.equal(resolvePenalty("upper-left","right").goal,true);assert.equal(resolvePenalty("center","center").goal,false)});
test("players alternate shooter and keeper after every kick",()=>{assert.equal(nextShooter(1),2);assert.equal(nextShooter(2),1)});
test("first player to three goals wins",()=>{assert.equal(isWinner(2),false);assert.equal(isWinner(3),true)});
test("invalid directions are rejected",()=>{assert.throws(()=>resolvePenalty("north","left"),TypeError)});
