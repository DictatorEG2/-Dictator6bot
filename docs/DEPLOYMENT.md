# إعداد Cloudflare والنشر

## فرع النشر
- المستودع: `DictatorEG2/-Dictator6bot`.
- فرع Cloudflare المتصل بالنشر: `feature/group-games-v1`.
- لا تفترض أن `main` هو فرع النشر، ولا تغيّر إعدادات الفرع دون موافقة.

## قاعدة D1
1. افتح Cloudflare Dashboard ثم Workers & Pages ثم D1.
2. استخدم قاعدة `dictator-group-games` الحالية.
3. تأكد من تطبيق migrations المطلوبة قبل النشر، ولا تنشئ قاعدة بديلة دون موافقة.
4. لا تحذف بيانات المباريات أو الجداول الحالية.

## إعداد Worker
- اسم Worker: `dictator6bot`.
- نقطة الدخول: `src/worker.js`.
- أمر التثبيت: `npm install`.
- أمر النشر: `npx wrangler deploy`.
- لا توجد إعدادات Static Assets أو Mini App أو Web App؛ الـ Worker مخصص لاستقبال Telegram Webhook.

## الأسرار
من Worker > Settings > Variables and Secrets، تأكد من وجود:
- `BOT_TOKEN`: توكن البوت.
- `WEBHOOK_SECRET`: سر التحقق من Webhook.

لا تضع هذه القيم في GitHub أو داخل `wrangler.toml`.

## Webhook تيليجرام
يجب أن يشير Webhook إلى عنوان Worker، مع `secret_token` مساويًا لقيمة `WEBHOOK_SECRET`. لا تغيّر Webhook الإنتاج خلال الاختبار.

## استقبال أوامر المجموعات
للاستخدام بكلمات مثل `العب` و`شطرنج`، عطّل Privacy Mode من BotFather. ويمكن استخدام الأوامر بشرطة مائلة مثل `/play`.

## قبل اعتبار النشر ناجحًا
- اختبر `/العب` و`/play` داخل محادثة خاصة ومجموعة تجريبية.
- اختبر اللعب ضد الديكتاتور.
- اختبر دعوة صديق والموافقة والرفض.
- اختبر شرح الألعاب.
- اختبر الحركات وتبديل الأدوار وعدم قدرة لاعب آخر على اللعب خارج دوره.
- اختبر أن مجموعتين لا تتشاركان حالة المباريات.
- راجع سجلات Worker عند أي خطأ.

لا تنشر إلى الإنتاج إلا بعد نجاح CI وموافقة صريحة.
