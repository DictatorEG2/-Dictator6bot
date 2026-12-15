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

## Dictator Mini App (added on the development branch)
- The existing Worker serves `public/` through Wrangler static assets; `/api/*` is routed to the Worker first.
- The Mini App API uses the existing `DB` binding and `BOT_TOKEN`; it creates only its own `miniapp_games` table additively. It does not replace existing game tables.
- In a private chat, send `/app` to the bot and tap **🎮 فتح ساحة الألعاب**. The group games menu links to the bot's private start flow because Telegram's `web_app` inline button is only supported in private chats.
- Do not deploy until the branch passes CI and the Telegram launch/authentication flow is reviewed. No new secrets are required; the existing `BOT_TOKEN` is used for `initData` validation.
