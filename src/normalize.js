const stripMarks = value => String(value ?? "").normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640]/g, "");
export function normalizeArabic(value) {
  return stripMarks(value)
    .replace(/[أإآٱ]/g,"ا")
    .replace(/[ىئ]/g,"ي")
    .replace(/ؤ/g,"و")
    .replace(/ة/g,"ه")
    .replace(/[ـ]/g,"")
    .replace(/[ًٌٍَُِّْ]/g,"")
    .toLocaleLowerCase("ar")
    .replace(/[ًٌٍَُِّْـ]/g,"")
    .replace(/[.,،؛:!?؟()[\]{}"'`~_+=\\/|<>@#$%^&*-]/g," ")
    .replace(/\s+/g," ")
    .trim();
}

export function isDictatorTrigger(value) {
  const normalized=normalizeArabic(value);
  return normalized==="الديكتاتور"||normalized==="ديكتاتور";
}

export function isCreatorTrigger(value) {
  const normalized=normalizeArabic(value);
  return normalized==="المطور"||normalized==="مطوّر"||normalized==="الصانع";
}

export function isBotTrigger(value) { return normalizeArabic(value)==="بوت"; }
export function isWarTrigger(value) { return normalizeArabic(value)==="حرب"; }

export function isBragTrigger(value) {
  const normalized=normalizeArabic(value);
  return normalized.includes("نصف العالم") || normalized.includes("احتل العالم") || normalized.includes("لا تعرفه") || normalized.includes("مين انت") || normalized.includes("من انت") || normalized.includes("تعرفني");
}

export function isChallengeTrigger(value) {
  const normalized=normalizeArabic(value);
  return normalized.includes("اتحداك") || normalized.includes("بتحداك") || normalized.includes("تحداني") || normalized.includes("واجهني") || normalized.includes("تقدر تواجهني");
}
