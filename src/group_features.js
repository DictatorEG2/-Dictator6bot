export const FAKE_QUESTIONS = [
  "إيه أكتر موقف بسيط ممكن يغيّر يومك للأحسن؟",
  "لو تقدر تسافر يوم واحد لأي مكان، هتروح فين وليه؟",
  "إيه الحاجة اللي الناس غالبًا بتفهمها عنك غلط؟",
  "لو يومك اتحوّل لفيلم، هيكون اسمه إيه؟",
  "إيه قرار صغير أخدته وفرق معاك؟",
  "إيه أكتر حاجة بتضحكك حتى لو مزاجك مش أحسن حاجة؟",
  "لو عندك ساعة فاضية من غير موبايل، هتعمل إيه؟",
  "إيه صفة بتقدّرها جدًا في أصحابك؟"
];

export function pickFakeQuestion(random = Math.random) {
  return FAKE_QUESTIONS[Math.floor(random() * FAKE_QUESTIONS.length)];
}

export function shuffleFakeOptions(realAnswer, fakeAnswers, random = Math.random) {
  const options = [
    { text: String(realAnswer || "").trim(), real: true },
    ...fakeAnswers.slice(0, 2).map(text => ({ text: String(text || "").trim(), real: false }))
  ];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options.map((option, index) => ({ ...option, index }));
}

export function parseGroupMemoryCommand(value) {
  const raw = String(value || "").trim()
    .replace(/[\\u200B-\\u200D\\uFEFF]/g, "")
    .replace(/[٠-٩۰-۹]/g, digit => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10));
  // Telegram may append the bot username to group commands, e.g. /memories@Dictator6bot.
  const text = raw.replace(/^(\\/[^\\s@]+)@[^\\s]+/, "$1").replace(/\\s+/g, " ").trim();  if (/^\/?(?:save|حفظ)(?:\s|$)/iu.test(text)) return { type: "save" };
  if (/^\/?(?:memories|ذكريات|المحفوظات|محفوظات|عرض_المحفوظات|عرض المحفوظات|اعرض_المحفوظات|اعرض المحفوظات)$/iu.test(text)) return { type: "list" };
  const recall = text.match(/^\\/?(?:ذكره|ذكرى)\\s*#?\\s*(\\d+)$/iu);
  if (recall) return { type: "recall", id: Number(recall[1]) };
  const search = text.match(/^\/?(?:memory_search|بحث_الذكريات|ابحث_في_الذكريات|بحث الذكريات)\s+([\s\S]{1,120})$/iu);
  if (search) return { type: "search", query: search[1].trim() };
  const remove = text.match(/^\/?(?:memory_delete|حذف_ذكرى|حذف ذكرى)\s+#?(\d+)$/iu);
  if (remove) return { type: "delete", id: Number(remove[1]) };
  if (/^\/?(?:memory_month|ملخص_الذكريات|ذكريات الشهر|محفوظات الشهر)$/iu.test(text)) return { type: "month" };
  if (/^\/?(?:memory_today|في_مثل_هذا_اليوم|ذكريات اليوم|محفوظات اليوم)$/iu.test(text)) return { type: "today" };
  if (/^\/?(?:memory_quiz|مين_قال_كده)$/iu.test(text)) return { type: "quiz" };
  if (/^\/?(?:مين_المزيف|مين المزيف|fake)$/iu.test(text)) return { type: "fake_start" };
  if (/^\/?(?:كشف_المزيف|كشف المزيف)$/iu.test(text)) return { type: "fake_close" };
  return null;
}
export function formatGroupMemory(memory, timeZone = "Africa/Cairo") {
  const formatDate = value => {
    if (!value) return "غير متاح";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone, dateStyle: "medium", timeStyle: "short"
    }).format(date);
  };
  const text = String(memory.text_content || "").trim() || (memory.media_type ? "مرفق بدون نص" : "بدون نص");
  return [
    "📌 الذكرى #" + memory.id,
    "💬 العبارة: " + text.slice(0, 350),
    "👤 صاحب الرسالة: " + (memory.author_name || "غير معروف"),
    "💾 حفظها: " + (memory.saved_by_name || "غير معروف"),
    "📨 تاريخ إرسالها: " + formatDate(memory.message_date || memory.created_at),
    "🗓 تاريخ الحفظ: " + formatDate(memory.created_at)
  ].join("\n");
}


export function parseReminderAmount(value) {
  const amount = Number(String(value || "").trim());
  return Number.isSafeInteger(amount) && amount >= 1 && amount <= 100000 ? amount : null;
}

export function reminderDueAt(nowMs, amount, unit) {
  const multipliers = { minute: 60_000, hour: 3_600_000, day: 86_400_000, week: 604_800_000, month: 2_592_000_000 };
  if (!Number.isFinite(nowMs) || !Number.isSafeInteger(amount) || amount < 1 || !multipliers[unit]) return null;
  const due = nowMs + amount * multipliers[unit];
  return Number.isSafeInteger(due) ? due : null;
}

export function cairoPeriodRange(nowMs, period) {
  const zone = "Africa/Cairo";
  const partsAt = value => Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(value)).filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
  const offsetAt = value => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date(value)).filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(value / 1000) * 1000;
  };
  const local = partsAt(nowMs);
  let day = Date.UTC(local.year, local.month - 1, local.day);
  if (period === "week") {
    const weekday = new Date(day).getUTCDay();
    day -= ((weekday + 6) % 7) * 86_400_000;
  } else if (period === "month") {
    day = Date.UTC(local.year, local.month - 1, 1);
  } else if (period !== "today") {
    return null;
  }
  const next = period === "month"
    ? Date.UTC(new Date(day).getUTCFullYear(), new Date(day).getUTCMonth() + 1, 1)
    : day + (period === "week" ? 7 : 1) * 86_400_000;
  const toUtc = localMidnight => {
    const offset = offsetAt(localMidnight);
    return localMidnight - offset;
  };
  return { start: toUtc(day), end: toUtc(next) };
}
