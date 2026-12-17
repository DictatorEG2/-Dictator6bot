# دليل التجربة الفعلية — Dictator Games + Mafia

هذه نسخة اختبار مستقلة تمامًا. لا تغيّر Worker الإنتاج `dictator6bot` ولا فرع `main` ولا Webhook البوت الأساسي.

## 1) إنشاء بوت اختبار مستقل
1. افتح Telegram وابحث عن @BotFather.
2. أرسل `/newbot` وأنشئ بوتًا جديدًا باسم وUsername مختلفين عن البوت الأساسي.
3. احتفظ بالتوكن لنفسك؛ لا ترسله هنا ولا تضفه إلى GitHub.
4. افتح البوت الجديد واضغط Start.

## 2) إنشاء قاعدة D1 منفصلة
1. افتح Cloudflare Dashboard ثم Workers & Pages ثم D1.
2. أنشئ قاعدة باسم `dictator-group-games-test`.
3. انسخ Database ID وضعه بدل `REPLACE_WITH_TEST_D1_DATABASE_ID` في `wrangler.test.toml` على فرع `feature/mafia-test-worker`.
4. لا تستخدم Database ID الخاص بقاعدة الإنتاج.

## 3) إعداد Worker الاختبار
- المستودع: `DictatorEG2/-Dictator6bot`.
- فرع الاختبار: `feature/mafia-test-worker`.
- ملف الإعداد: `wrangler.test.toml`.
- اسم Worker المستقل: `dictator6bot-mafia-test`.
- أمر التثبيت: `npm install`.
- أمر النشر: `npx wrangler deploy --config wrangler.test.toml`.
- لا تختَر `wrangler.toml` ولا فرع `main` ولا Worker `dictator6bot`.

إذا ربطت المستودع من Cloudflare Workers Builds، اختر الفرع `feature/mafia-test-worker` واجعل أمر النشر كما سبق. تأكد من ظهور اسم Worker الاختبار قبل الضغط على Deploy.

## 4) الأسرار
في Worker `dictator6bot-mafia-test` فقط، افتح Settings ثم Variables and Secrets وأضف:
- `BOT_TOKEN`: توكن بوت الاختبار الذي أنشأته من BotFather.
- `WEBHOOK_SECRET`: قيمة عشوائية طويلة من أحرف وأرقام.

لا تستخدم توكن البوت الأساسي أو Secret الإنتاج، ولا تحفظ أيًا منهما في ملفات GitHub.

## 5) تطبيق D1 migrations
من مجلد المشروع نفّذ:
```sh
npx wrangler d1 migrations apply dictator-group-games-test --remote --config wrangler.test.toml
```
تأكد أن الأمر يستخدم قاعدة الاختبار فقط. Durable Object الخاص بالمافيا يملك تخزينه المنفصل، ويُنشأ تعريفه من `wrangler.test.toml`.

## 6) ضبط Webhook لبوت الاختبار
بعد النشر وظهور عنوان Worker الاختباري، اضبط Webhook لبوت الاختبار وحده باستخدام Telegram Bot API `setWebhook`:
- `url`: عنوان Worker `dictator6bot-mafia-test`.
- `secret_token`: نفس قيمة `WEBHOOK_SECRET`.
- `allowed_updates`: `message` و`callback_query`.

لا تغيّر Webhook البوت الأساسي. لا تضع التوكن أو رابط API الذي يحتوي عليه في GitHub أو في محادثة عامة.

## 7) اختبار ألعاب المجموعة الحالية
1. أضف بوت الاختبار إلى مجموعة مخصصة للتجربة واجعله مشرفًا مع صلاحية إرسال الرسائل وتعديل رسائله.
2. جرّب `/العب` وجرّب الألعاب الموجودة، الدعوات، الموافقة والرفض والإلغاء.
3. تأكد أن مجموعتين لا تتشاركان حالة المباريات وأن النقاط محفوظة في قاعدة الاختبار فقط.

## 8) اختبار لعبة المافيا
1. افتح محادثة البوت التجريبي واضغط Start من كل حساب سيشارك؛ الأدوار والإجراءات السرية تُرسل في الخاص.
2. أضف البوت إلى مجموعة الاختبار.
3. أرسل `/mafia` لإنشاء غرفة، ثم `/join` من 5 إلى 10 حسابات، وصاحب الغرفة يرسل `/startgame`.
4. اختبر توزيع الأدوار ووصولها سرًا لكل لاعب، ثم جرّب إجراءات الليل: هجوم المافيا والحماية والتحقيق والتجسس.
5. اختبر الانتقال للنهار، الترشيح والدفاع والتصويت السري، التعادل والأغلبية، شروط الفوز، دور المنتقم ومهمة المقامر.
6. اختبر انتهاء المهلات تلقائيًا، وسجل الأحداث، `/myrole` و`/history` و`/stats` و`/profile`.
7. أنشئ غرفتين في مجموعتين مختلفتين وتأكد من عدم اختلاط اللاعبين أو حالة اللعب أو النتائج.
8. اختبر أن أوامر المافيا في الخاص مرفوضة للغرفة وأن الصور اختيارية مع بديل نصي.

## 9) الأمان والتنظيف
- استخدم بوتًا وقاعدة D1 وWorker مخصصة للاختبار.
- لا تضع أسرارًا في GitHub ولا ترسل توكن البوت في المحادثة.
- لا تنشر إلى Worker الإنتاج ولا تغيّر Webhook الأساسي ولا تدمج PR #11 خلال الاختبار.
- بعد انتهاء التجربة يمكن حذف Worker الاختبار وقاعدة D1 الاختبارية وإلغاء توكن بوت الاختبار من BotFather.
