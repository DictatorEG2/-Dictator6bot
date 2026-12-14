# دليل التجربة الفعلية — Dictator Games Bot

هذه خطوات إعداد نسخة اختبار مستقلة. لا تغيّر فرع الإنتاج ولا تنشر إلى main.

## 1) إنشاء بوت اختبار
1. افتح Telegram وابحث عن @BotFather.
2. أرسل /newbot واتبع التعليمات واختر اسمًا واسم مستخدم جديدًا.
3. احتفظ بالتوكن لنفسك. لا ترسله في المحادثات ولا تضفه إلى GitHub.

## 2) إنشاء قاعدة D1
1. افتح Cloudflare Dashboard ثم Workers & Pages ثم D1.
2. أنشئ قاعدة باسم `dictator-group-games-test`.
3. انسخ Database ID.

## 3) تجهيز فرع الاختبار
1. افتح المستودع `DictatorEG2/-Dictator6bot` على فرع `feature/group-games-v1`.
2. افتح `wrangler.test.toml` واستبدل `REPLACE_WITH_TEST_D1_DATABASE_ID` بمعرّف قاعدة الاختبار.
3. اترك `wrangler.toml` كما هو؛ ملف الاختبار منفصل باسم Worker `dictator-group-games-test` حتى لا يتداخل مع الإنتاج.

## 4) نشر نسخة الاختبار فقط
من إعدادات Cloudflare Worker التجريبي:
1. اربط مستودع GitHub واختر فرع `feature/group-games-v1` كفرع Preview/اختبار.
2. استخدم `npm install` للتثبيت وأمر النشر `npx wrangler deploy --config wrangler.test.toml`.
3. إذا كان إعداد Cloudflare يطلب ملف إعداد Wrangler، اختر `wrangler.test.toml`.
4. لا تغيّر إعدادات الإنتاج أو فرع `main`.
3. لا تغيّر إعدادات الإنتاج أو فرع `main`.

## 5) الأسرار
من Worker > Settings > Variables and Secrets أضف كـ Secret:
- `BOT_TOKEN`: توكن بوت الاختبار.
- `WEBHOOK_SECRET`: قيمة عشوائية طويلة، أحرف وأرقام فقط.

## 6) تطبيق مخطط قاعدة البيانات
من Cloudflare D1 Console نفّذ محتوى الملف `migrations/0001_initial.sql` على قاعدة الاختبار، أو استخدم Wrangler:
`npx wrangler d1 migrations apply dictator-group-games-test --remote --config wrangler.test.toml`

## 7) ضبط Webhook
بعد نجاح النشر وظهور عنوان Worker، اضبط Webhook للبوت باستخدام Telegram Bot API `setWebhook`:
- `url`: عنوان Worker التجريبي.
- `secret_token`: نفس قيمة `WEBHOOK_SECRET`.
- `allowed_updates`: `message` و`callback_query`.

لا تضع التوكن أو رابط setWebhook الذي يحتوي على التوكن في GitHub أو في محادثة عامة.

## 8) تجربة المجموعة
1. أضف بوت الاختبار إلى مجموعة جديدة أو مجموعة مخصصة للتجربة.
2. اجعله مشرفًا مع صلاحية إرسال الرسائل وتعديل رسائله.
3. من @BotFather عطّل Privacy Mode للبوت إذا أردت استخدام الكلمات العادية مثل `العاب` و`شطرنج`، ثم أعد إضافته للمجموعة إذا لزم.
4. اكتب `العاب`؛ جرّب كل لعبة ضد الكمبيوتر.
5. اختبر تحدي لاعب بالرد على رسالته باسم اللعبة، ثم الموافقة والإلغاء.
6. جرّب `ترتيب` وتأكد أن النتائج خاصة بالمجموعة.

## ملاحظات أمان
- استخدم بوتًا وقاعدة D1 مخصصين للاختبار.
- لا تضع أي أسرار في GitHub أو داخل الملفات.
- لا تشغّل نشر الإنتاج ولا تغيّر `main` خلال التجربة.
- عند انتهاء الاختبار يمكن حذف Worker وقاعدة الاختبار وإلغاء توكن البوت.