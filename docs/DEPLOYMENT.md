# إعداد Cloudflare والنشر

## متى تربط المستودع؟
اربط GitHub بـ Cloudflare بعد استقرار الكود والاختبارات الأولية. يمكن إنشاء اتصال Git مبكرًا، لكن لا تنشر نسخة تشغيل فعلية قبل إعداد D1 والأسرار وتجربة Webhook.

## إنشاء قاعدة D1
1. افتح Cloudflare Dashboard ثم Workers & Pages ثم D1.
2. أنشئ قاعدة باسم `dictator-group-games`.
3. انسخ Database ID وضعه بدل `REPLACE_WITH_D1_DATABASE_ID` في `wrangler.toml`.
4. من مجلد المشروع نفّذ:
   `npx wrangler d1 migrations apply dictator-group-games --remote`

## ربط GitHub بـ Workers Builds
1. افتح Workers & Pages في Cloudflare.
2. اختر إنشاء Worker مع الربط بمستودع Git.
3. اختر المستودع `DictatorEG2/-Dictator6bot`.
4. أثناء التطوير اختر فرع `feature/group-games-v1` كفرع معاينة/تطوير، ولا تغيّر إعداد فرع الإنتاج إلى هذا الفرع.
5. استخدم أمر تثبيت الحزم `npm install` وأمر البناء/النشر `npx wrangler deploy`.
6. لا تفعّل النشر قبل تجهيز D1 والأسرار.

## أسرار Worker
أضف من إعدادات Worker > Settings > Variables and Secrets كأسرار مطلوبة:
- `BOT_TOKEN`: توكن البوت من BotFather.
- `WEBHOOK_SECRET`: قيمة عشوائية قوية تستخدم للتحقق من Webhook.

لا تضع هذه القيم في GitHub أو داخل `wrangler.toml`.

## ربط MONSTER WORLD بنفس البوت
- بعد نشر واجهة MONSTER WORLD على HTTPS، أضف متغير Worker غير سري باسم `MONSTER_WORLD_URL` وضع فيه رابط اللعبة الكامل.
- لا تغيّر `BOT_TOKEN` أو `WEBHOOK_SECRET` الحاليين في Worker البوت.
- افتح محادثة البوت الخاصة وأرسل `/monster`، أو اضغط زر MONSTER WORLD من قائمة `العاب` في المجموعة.
- زر Web App يظهر في الخاص فقط؛ زر المجموعة يفتح محادثة البوت عبر deep link.
- MONSTER WORLD تستخدم توكن البوت للتحقق من Telegram initData فقط، ولا تستدعي `setWebhook` ولا تستبدل Webhook البوت.
- احتفظ بقاعدة بيانات MONSTER WORLD منفصلة عن `dictator-group-games`.

## Webhook تيليجرام
بعد النشر، اضبط Webhook على عنوان Worker باستخدام Telegram Bot API `setWebhook`، مع تمرير `secret_token` مساويًا لقيمة `WEBHOOK_SECRET`.
لا ترسل التوكن في محادثة عامة ولا تضعه في ملفات المستودع.

## إعداد استقبال أوامر المجموعات
للاستخدام المباشر بكلمات مثل `العاب` و`شطرنج`، عطّل Privacy Mode من BotFather. إذا أبقيته مفعّلًا، استخدم أوامر تبدأ بشرطة مائلة وتأكد أن تيليجرام يمررها للبوت.

## قبل اعتبار النشر ناجحًا
- اختبر أمر `العاب` داخل مجموعة تجريبية.
- اختبر دعوة وموافقة وإلغاء.
- اختبر حركة صحيحة وخاطئة لكل لعبة.
- اختبر أن لاعبًا آخر لا يستطيع اللعب خارج دوره.
- اختبر أن مجموعتين لا تتشاركان حالة المباريات.
- راجع سجلات Worker عند أي خطأ.