import test from "node:test";
import assert from "node:assert/strict";
import {parseInline} from "../src/inline.js";
test("inline shortcuts and plain image search",()=>{
 assert.deepEqual(parseInline("p كونان"),{kind:"photo",term:"كونان"});
 assert.deepEqual(parseInline("s ضحك"),{kind:"sticker",term:"ضحك"});
 assert.deepEqual(parseInline("g cat"),{kind:"gif",term:"cat"});
 assert.deepEqual(parseInline("w النسبية"),{kind:"wiki",term:"النسبية"});
 assert.deepEqual(parseInline("a bell"),{kind:"sound",term:"bell"});
 assert.deepEqual(parseInline("قطة"),{kind:"photo",term:"قطة"});
 assert.equal(parseInline("").kind,"help");
 assert.equal(parseInline("game").kind,"game");
});
