import test from "node:test";
import assert from "node:assert/strict";
import {AI_MODEL,parseTrainingCommand,extractAiPrompt,buildAiMessages} from "../src/ai.js";

test("Workers AI model is the active fast Llama 3.1 model",()=>{
 assert.equal(AI_MODEL,"@cf/meta/llama-3.1-8b-instruct-fast");
});
test("training command parses a question and approved answer",()=>{
 assert.deepEqual(parseTrainingCommand("تعليم: من هو المطور؟ => المطور هو @Dictator_EG 😏"),{
  type:"teach",question:"من هو المطور؟",answer:"المطور هو @Dictator_EG 😏"
 });
});
test("training controls parse delete, persona, list and help commands",()=>{
 assert.deepEqual(parseTrainingCommand("حذف تعليم 24"),{type:"delete",id:24});
 assert.deepEqual(parseTrainingCommand("شخصية: لا تطل في الردود"),{type:"persona",value:"لا تطل في الردود"});
 assert.equal(parseTrainingCommand("أمثلة التدريب").type,"list");
 assert.equal(parseTrainingCommand("مساعدة التدريب").type,"help");
 assert.equal(parseTrainingCommand("إعادة الشخصية").type,"reset_persona");
});
test("AI prompt triggers on direct address, bot reply and configured mention only",()=>{
 assert.equal(extractAiPrompt({text:"يا ديكتاتور عامل ايه؟"}),"عامل ايه؟");
 assert.equal(extractAiPrompt({text:"الديكتاتور، اشرح اللعبة"}),"اشرح اللعبة");
 assert.equal(extractAiPrompt({text:"ديك + ما آخر أخبار اللعبة؟"}),"+ ما آخر أخبار اللعبة؟");
 assert.equal(extractAiPrompt({text:"ديكتاتور + مين المطور؟"}),"+ مين المطور؟");
 assert.equal(extractAiPrompt({text:"اشرح اللعبة",reply_to_message:{from:{username:"dictator_bot"}}},"Dictator_Bot"),"اشرح اللعبة");
 assert.equal(extractAiPrompt({text:"@Dictator_Bot ساعدني"},"Dictator_Bot"),"ساعدني");
 assert.equal(extractAiPrompt({text:"رسالة عادية"},"Dictator_Bot"),"");
});
test("AI prompt builder includes personality, training examples and recent context",()=>{
 const messages=buildAiMessages({
  prompt:"مين المطور؟",
  history:[{role:"user",content:"مساء الخير"},{role:"assistant",content:"مساء النور"}],
  examples:[{question:"من المطور؟",answer:"@Dictator_EG"}],
  extraPersona:"كن مختصراً"
 });
 assert.equal(messages[0].role,"system");
 assert.match(messages[0].content,/@Dictator_EG/);
 assert.match(messages[0].content,/كود ملك البوتات/);
 assert.match(messages[0].content,/هيسوكا/);
 assert.match(messages[0].content,/ألمانيا/);
 assert.match(messages[0].content,/مصر/);
 assert.match(messages[0].content,/كن مختصراً/);
 assert.match(messages[0].content,/من المطور/);
 assert.deepEqual(messages.slice(1).map(x=>x.role),["user","assistant","user"]);
 assert.equal(messages.at(-1).content,"مين المطور؟");
});
