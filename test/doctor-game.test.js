import test from "node:test";
import assert from "node:assert/strict";
import {doctorResults} from "../src/doctor-game.js";
test("inline game results contain supported two-player games",()=>{
 const results=doctorResults({query:"game",from:{id:123}});
 assert.ok(results.length>0);
 assert.ok(results.every(r=>r.reply_markup.inline_keyboard[0][0].callback_data.endsWith(":123")));
 assert.ok(results.every(r=>r.id.length<=64));
});
test("game query filters by game name",()=>{
 const results=doctorResults({query:"game chess",from:{id:123}});
 assert.equal(results.length,1);
 assert.ok(results[0].id.endsWith("_chess"));
});
