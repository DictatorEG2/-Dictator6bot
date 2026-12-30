import test from "node:test";
import assert from "node:assert/strict";
import {AI_MODEL,parseTrainingCommand,extractAiPrompt,buildAiMessages,getUnitedNationsLaw,getGreetingReply,parseMemoryCommand,parseKnowledgeCommand,parseSavedMessageCommand} from "../src/ai.js";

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
 assert.equal(extractAiPrompt({text:"ديك + ما آخر أخبار اللعبة؟"}),"ما آخر أخبار اللعبة؟");
 assert.equal(extractAiPrompt({text:"ديكتاتور + مين المطور؟"}),"مين المطور؟");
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
 assert.match(messages[0].content,/لست بوت الديكتاتور نفسه/);
 assert.match(messages[0].content,/بوت الديكتاتور مجرد وسيلة/);
 assert.match(messages[0].content,/كوكب البوتات/);
 assert.match(messages[0].content,/البوت الأعظم/);
 assert.match(messages[0].content,/شريك إيلون ماسك/);
 assert.match(messages[0].content,/قطبي/);
 assert.match(messages[0].content,/صديقك البشري/);
 assert.match(messages[0].content,/هيسوكا/);
 assert.match(messages[0].content,/ألمانيا/);
 assert.match(messages[0].content,/مصر/);
 assert.match(messages[0].content,/كن مختصراً/);
 assert.match(messages[0].content,/من المطور/);
 assert.deepEqual(messages.slice(1).map(x=>x.role),["user","assistant","user"]);
 assert.equal(messages.at(-1).content,"مين المطور؟");
});

test("United Nations fictional lawbook returns exact numbered clauses",()=>{
 assert.equal(getUnitedNationsLaw("البند 20"),"البند 20 من قانون الأمم المتحدة: الملصقات ملكية عامة للجميع، ويحق للجميع استخدامها.");
 assert.equal(getUnitedNationsLaw("البند 29"),"البند 29 من قانون الأمم المتحدة: الأفكار ملكية عامة للجميع، ويحق للجميع تداولها وتطويرها.");
 assert.match(getUnitedNationsLaw("البند 19"),/الأسماء والدول سرّ من أسرار الدولة/);
 assert.match(getUnitedNationsLaw("البند 30"),/كود ملك البوتات/);
 assert.equal(getUnitedNationsLaw("البند 99").includes("غير موجود"),true);
 assert.equal(getUnitedNationsLaw("سؤال عادي"),null);
 assert.match(getUnitedNationsLaw("بنود القانون"),/البند 20 من قانون الأمم المتحدة/);
 assert.match(getUnitedNationsLaw("بنود القانون"),/البند 29 من قانون الأمم المتحدة/);
 assert.match(getUnitedNationsLaw("قانون الامم المتحده"),/البند 1 من قانون الأمم المتحدة/);
});
test("greeting replies welcome السلام عليكم without forcing casual greetings",()=>{
 assert.match(getGreetingReply("السلام عليكم"),/وعليكم السلام ورحمة الله وبركاته/);
 assert.match(getGreetingReply("السلام عليكم ورحمة الله وبركاته"),/وعليكم السلام ورحمة الله وبركاته/);
 assert.equal(getGreetingReply("هاي"),null);
 assert.equal(getGreetingReply("hello"),null);
 assert.equal(getGreetingReply("صباح الخير"),null);
});

test("greeting no longer appends the bot-world slogan",()=>{
 assert.equal(getGreetingReply("السلام عليكم"),"وعليكم السلام ورحمة الله وبركاته 🙂");
 assert.equal(getGreetingReply("hello"),null);
});
test("group memory commands support titled content and independent local numbering",()=>{
 assert.deepEqual(parseMemoryCommand("حفظ ذكرى: ذكرى البطاطس | أول مرة أكلناها"),{type:"save",title:"ذكرى البطاطس",content:"أول مرة أكلناها"});
 assert.deepEqual(parseMemoryCommand("حفظ ذكرى ذكرت البطاطس"),{type:"save",title:"ذكرت البطاطس",content:"ذكرت البطاطس"});
 assert.deepEqual(parseMemoryCommand("ذكرى 16"),{type:"show",id:16});
 assert.deepEqual(parseMemoryCommand("حذف ذكرى 2"),{type:"delete",id:2});
 assert.deepEqual(parseMemoryCommand("بحث الذكريات البطاطس"),{type:"search",query:"البطاطس"});
 assert.deepEqual(parseMemoryCommand("تعديل عنوان ذكرى 1: ذكرى جديدة"),{type:"rename",id:1,title:"ذكرى جديدة"});
});
test("creator knowledge base commands parse add, list and delete",()=>{
 assert.deepEqual(parseKnowledgeCommand("معلومة: عاصمة مصر | القاهرة"),{type:"add",title:"عاصمة مصر",content:"القاهرة"});
 assert.deepEqual(parseKnowledgeCommand("قاعدة المعرفة"),{type:"list"});
 assert.deepEqual(parseKnowledgeCommand("حذف معلومة 7"),{type:"delete",id:7});
});

test("saved Telegram message commands parse reply-save, direct-save, list and delete",()=>{
 assert.deepEqual(parseSavedMessageCommand("حفظ رسالة"),{type:"save_reply"});
 assert.deepEqual(parseSavedMessageCommand("حفظ رسالة: نص مهم"),{type:"save",content:"نص مهم"});
 assert.deepEqual(parseSavedMessageCommand("رسائلي المحفوظة"),{type:"list"});
 assert.deepEqual(parseSavedMessageCommand("رسالة محفوظة 4"),{type:"show",id:4});
 assert.deepEqual(parseSavedMessageCommand("حذف رسالة محفوظة 4"),{type:"delete",id:4});
});
