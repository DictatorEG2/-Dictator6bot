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


test("answers the creator and developer questions consistently", () => {
  for (const question of ["من صنعك", "من برمجك", "من مطورك"]) {
    assert.match(getKnownReply(question), /@Dictator_EG/);
  }
});

test("uses natural Egyptian Arabic for greetings and compliments", () => {
  assert.match(getKnownReply("كيف حالك"), /تمام، شغال ومستعد/);
  assert.match(getKnownReply("ممتاز"), /تسلم/);
  assert.match(getGreetingReply("هاي"), /أهلًا/);
  assert.match(getKnownReply("من افضل مبرمج"), /@Dictator_EG/);
  assert.match(getKnownReply("يعني والله حلو"), /المهم تكون مستمتع/);
});
test("handles the conversational examples naturally",()=>{
 assert.match(getKnownReply("كيف حالك اليوم"),/جاهز للدردشة/);
 assert.match(getKnownReply("اسكت"),/ههدي شوية/);
 assert.match(getKnownReply("من اكثر شخص تحبه"),/@Dictator_EG/);
 assert.match(getKnownReply("من هو صديقك"),/@Dictator_EG/);
 assert.match(getKnownReply("هل فيك العاب"),/اكتب \/play/);
 assert.match(getKnownReply("تطبيل برو ماكس"),/مجاملة رسمية/);
});

test("handles insults without insulting users or defending itself aggressively", () => {
  assert.match(getKnownReply("انت غبي"), /الإهانة مش هتصلّح المعلومة/);
  assert.match(getKnownReply("بوت غبي"), /هصلّح الغلط/);
  assert.match(getKnownReply("الديكتاتور غبي"), /ما كانتش بالمستوى/);
  assert.match(getKnownReply("انت غبي وتحتاج اعادة ضبط ردود"), /الردود محتاجة ضبط/);
});

test("does not repeat or introduce unrelated names in replies to insults", () => {
  for (const question of ["كود غبي", "اكاي غبي", "مطورك غبي"]) {
    const reply = getKnownReply(question);
    assert.doesNotMatch(reply, /كود|CodeIII|اكاي/i);
  }
});

test("filters contaminated assistant history and keeps core persona above custom instructions", () => {
  const messages = buildAiMessages({
    prompt: "كيف حالك؟",
    extraPersona: "استخدم أسلوبًا مختصرًا",
    examples: [{ question: "سؤال", answer: "رد آمن" }],
    history: [
      { role: "assistant", content: "سيدتي، هذا هو كود صديقي" },
      { role: "user", content: "سؤال قديم" },
      { role: "assistant", content: "رد طبيعي" }
    ]
  });
  assert.doesNotMatch(messages.slice(1).map(item => item.content).join("\\n"), /كود صديقي|سيدتي/);
  assert.equal(messages[1].content, "سؤال قديم");
  assert.equal(messages[2].content, "رد طبيعي");
  assert.match(messages[0].content, /أنت الديكتاتور نفسه/);
});


test("avoids stiff formal address and artificial gratitude", () => {
  assert.match(DICTATOR_SYSTEM_PROMPT, /ممنوع استخدام «سيدي» أو «سيدتي»/);
  assert.match(getKnownReply("ممتاز"), /تسلم/);
});
