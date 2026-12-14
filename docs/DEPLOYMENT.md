# إعداد ونشر البوت
1. أنشئ Cloudflare D1 باسم dictator-group-games.
2. نفّذ ملف migrations/0001_initial.sql على قاعدة البيانات.
3. ضع Database ID في wrangler.toml.
4. أنشئ Worker من هذا المستودع وثبّت الحزم عبر npm install.
5. أضف BOT_TOKEN وWEBHOOK_SECRET كـ Worker Secrets، ولا تضعهما في Git.
6. انشر Worker ثم اضبط Webhook تيليجرام على عنوان Worker مع secret_token مطابق.
7. عطّل Privacy Mode من BotFather إذا أردت استقبال كلمة العاب والرسائل العادية في المجموعات؛ أو استخدم أمر /العاب عند إبقاء الخصوصية مفعّلة.
8. أضف البوت إلى المجموعة وامنحه صلاحية إرسال الرسائل وتعديل رسائله.
ملاحظة: لا تُعتبر الألعاب جاهزة للإنتاج حتى تنجح اختبارات قواعد كل لعبة وتجربة Telegram فعلية.