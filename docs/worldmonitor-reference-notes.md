# ملاحظات مرجعية من مستودع World Monitor

> **تقرير بحثي فقط.** لم تُضف أي ميزة إلى موقع `news.com.ly`، ولم يُعدّل أي ملف في `src/` أو `scripts/` بموجب هذا التقرير. أنت طلبت تأجيل الدمج حتى نصل إلى نتيجة عالية الجودة قبل الإطلاق على النطاق الرسمي، وهذا ما حصل.

المصدر: `https://github.com/koala73/worldmonitor` (فُحص في 2026-11-25). الترخيص **AGPL-3.0-only**؛ اسم «World Monitor» وعلامته تعود للموقع الرسمي. نستعير **الأفكار المعمارية** فقط، لا الكود ولا الاسم، ونحافظ على الإسناد الموجود في `NOTICE`.

---

## ملخص تنفيذي

نجاح المشروع لا يأتي من «قائمة قنوات أكثر»، بل من أربع آليات:

1. **كتالوج مملوك ومُتحقق منه** للقنوات بدل روابط عشوائية.
2. **طبقة مصادر مُصنّفة** بدرجات موثوقية وإسناد إلزامي.
3. **محرك خريطة/كرة حقيقي** مع طبقات مشتركة وتحديث يومي ومراقبة صحة.
4. **واجهات متعددة من قاعدة واحدة**: ويب + نسخة مالية + سطح مكتب + CLI + MCP/وكلاء.

النسخة **finance** منصّة قريبة جداً من هدفنا (مال + أسواق + عملات + AI)، لذا هي أنسب مرجع لنا من بين نسخ المشروع.

---

## 1) كيف يدمج مواقع YouTube؟

الملف المركزي: `src/config/live-video-sources.ts`. هو **كتالوج بيد المالك**، ليس بحثاً آلياً في YouTube.

### شكل الإدخالات

كل خانة (slot) تحتوي قائمة **مرتبة حسب الأولوية**، وأي إدخال يمكن أن يكون:

- رابط `watch` أو `live` أو `embed` أو `youtu.be`،
- أو معرّف فيديو من 11 حرفاً،
- أو رابط قناة `youtube.com/channel/UC...` (يشغّل ما تبثه القناة الآن)،
- أو رابط `.m3u8` من مشغّل القناة نفسه.

المبدأ: **تُجرَّب الإدخالات بالترتيب حتى يُثبت أن أحدها مباشر الآن**. الفيديو المنتهي أو غير القابل للتضمين (player error 150) يُتخطى ولا يُعرض كـ «مباشر». القائمة الفارغة `[]` تعني أن الخانة تحتاج مصدراً؛ لوحة التحكم تخفيها بدل عرض رابط ميت.

### مثال حقيقي من الملف

```ts
bloomberg: [
  'https://www.bloomberg.com/media-manifest/streams/us.m3u8',
  'https://www.youtube.com/watch?v=QB5BNdBFujE',
  'https://www.youtube.com/channel/UCIALMKvObZNtJ6AmdCLP7Lg',
]
```

أي: **HLS الرسمي أولاً**، ثم فيديو youtube مؤكد، ثم قناة القناة كحل أخير. التعليقات داخل الملف تشرح متى مات كل بديل ولماذا — أي أن الكتالوج يحفظ **تاريخ القرار**، لا الرابط فقط.

### التحقق والصيانة

- أمر يدوي: `npm run live-video:check -- <url>` و`npm run live-video:check -- --slot live-news/cnn` و`--all`.
- سكربت `scripts/check-live-video-sources.mjs` + `scripts/lib/live-video-channel-live.mjs` يقرأ صفحة `/live` للقناة للتحقق مما تبثه الآن.
- `scripts/sync-live-video-refresh-channels.mjs` يولّد `scripts/shared/live-video-refresh-channels.generated.json` من إدخالات القنوات، مع **بوابة CI تمنع انحراف الملف المولّد** عن المصدر.
- سير عمل يومي `.github/workflows/live-video-source-audit.yml` يفتح/يحدث مشكلة GitHub واحدة بعنوان «Live video sources: slots needing a replacement»، ويغلقها تلقائياً عندما تُصلح كل الخانات. يوجد أيضاً `AUDIT_CANARIES`: قناتان موثوقتان؛ إن فشلتا معاً فالمشكلة في الفاحص لا في القنوات.

### مشغّل YouTube نفسه

`src/services/live-video/youtube-iframe-api.ts`:

- لا يحمّل `https://www.youtube.com/iframe_api` إلا **بعد نية التشغيل (click)**؛ تحميل السكربت نفسه طلب إلى YouTube، والوعد هو «لا طلب قبل نقرة».
- يخزّن الوعد في `apiPromise` ليُحمّل مرة واحدة بالصفحة.
- يتعامل مع حظر الإعلانات أو الشبكة بإرجاع `null` دون رفض الـ Promise.
- يستخدم `getVideoData()` وخاصية `isLive` غير الموثقة للتحقق، مع تعليق صريح بأن غيابها يعني أن YouTube توقف عن كشفها.
- يوجد مسار `api/youtube/embed.js` وملف رؤوس أمانใน `docker/nginx-youtube-embed-security-headers.conf` لتضمين آمن.

> **الخلاصة للفيديو:** YouTube عندهم ليس «قائمة فيديوهات»، بل **نظام كتالوج + تحقق + تدقيق يومي + تحميل عند الطلب**.

---

## 2) كيف حصل على روابط المواقع المختلفة؟

ليست نتيجة زحف عشوائي. هناك **مصدر واحد للحقيقة**:

- `shared/news-catalog.json` — كتالوج الأخبار.
- `src/config/feeds.ts` و`src/config/news-catalog.browser.generated.ts` هما **عروض مشتقة** منه، لا تُحرر يدوياً.
- دليل `.agents/skills/add-rss-feed/SKILL.md` يفرض قبل إضافة أي خلاصة:
  1. أن تكون الخلاصة موثوقة ومُحدَّثة،
  2. إعطاء درجة مصدر Tier 1–4 في `shared/source-tiers.json` مع نسخة طبق الأصل في `scripts/shared/`،
  3. تصنيف خطر الانتماء/الدعاية في `shared/source-provenance.ts`،
  4. اختيار التصنيف الموضوعي،
  5. إضافة النطاق إلى **أربع نسخ متطابقة** من قائمة السماح `rss-allowed-domains` لأن وكيلRSS يمنع أي host خارج القائمة (حماية SSRF)،
  6. إضافة صفح إلى `shared/source-attribution-manifest.json` عبر `npm run sources:check` ثم `npm run sources:generate`.

النتيجة موثّقة في `docs/source-attribution.mdx`: الجرد **مولّد آلياً** بمسح الكود، ويغطي **1381 hostاً و1358 مزوداً** (400 API منظّم، 964 خلاصة، 30 حالة تشغيل). أي host في الكود وغير موجود في Manifest يُفشل CI. والعكس: القائمة لا تكذب بصمت.

### التصنيف والدقة

- `docs/signal-intelligence/sources-context-and-aggregation.mdx` يشرح درجات الموثوقية: Reuters/AP/AFP/Bloomberg كـ Tier 1، وBBC/Al Jazeera/CNBC كـ Tier 2، وهكذا.
- عند تكرار الخبر نفسه، **أقل درجة (أوثق مصدر) تظهر ك primary** والباقي كـ «corroborating».
- `src/components/news/publisher-roster.ts` يعرض قائمة الناشرين مع شارة الدرجة وشارة الخطر، حتى يعرف القارئ من قال الخبر أولاً.
- ممنوع افتراض «مستقل» عند غياب التصنيف: الحالة الافتراضية **Unreviewed** لا Low.

### لماذا لا يفحص الروابط تلقائياً في CI؟

الملف نفسه يقول: `npm run test:feeds` يجلب كل الكتالوج، لكن **PR CI لا يفعل ذلك عمداً** لأن عناوين RSS التي يضيفها المساهم قد تكون سطح SSRF. الفحص اليومي `feed-validation.yml` يعمل في سياق موثوق. هذه نقطة أمان مهمة لو فكرنا يوماً في إضافة proxy للخلاصات عندنا.

---

## 3) ما الذي جعل الموقع ينجح؟

| العنصر | الآلية | الرقم/الدليل |
|---|---|---|
| **نسخ من قاعدة واحدة** | `world` + `tech` + `finance` + `commodity` + `happy` + `energy` من نفس الكود، كل نسخة تتحكم باللوحات والطبقات وفترات التحديث | 6 نسخ + سطح مكتب Tauri |
| **خريطة حقيقية** | `DeckGLMap` (deck.gl + MapLibre + PMTiles + supercluster) و`GlobeMap` (globe.gl + Three.js) مع **كتالوج طبقات مشترك** في `src/config/map-layer-definitions.ts` | لا مجرد قائمة أخبار |
| **لا مفتاح API إلزامي** | التطبيق يعمل بدون env vars؛ AI محلي عبر Ollama وTransformers.js في المتصفح | حاجز دخول منخفض |
| **تحديث وصحة** | بذور Redis + `seed-meta` + `/api/health` + ETag + 4 طبقات كاش + `startSmartPollLoop` مع backoff وإيقاف عند إخفاء التبويب | أعطال المصادر تظهر بدل أن تُخفى |
| **تدقيق ذاتي** | فحص يومي للخلاصات، تدقيق يومي للفيديو، مراجعة أسبوعية بم وكيل «dogfood» يتصفح الموقع كزائر | مشاكل الروابط لا تتراكم بصمت |
| **سطح وكلاء/مطورين** | MCP على `https://worldmonitor.app/mcp` + OpenAPI + CLI (`npx worldmonitor`) + SDKs بـ Python/Ruby/Go + `llms.txt` وagent-skills | يصبح مصدراً يمكن استدعاؤه لا موقعاً فقط |
| **إتقان SEO/الوصول** | صفحات crawlable، sitemap مولّد، قواعد Cloudflare cache-managed بسكربت يمنع الانحراف، RTL ولغات native feeds | يظهر في البحث وفي وكلاء الذكاء |
| **انضباط هندسي** | proto/sebuf عقود، اختبارات edge-function self-contained، pre-push hook، `docs:check` | 10,916 commit، 91.2k star، 14.2k fork وقت الفحص |

---

## 4) ما نستفيد به في `news.com.ly` (بدون تنفيذ الآن)

| الفكرة | وضعنا الحالي | التوصية المؤجلة | لماذا لم تُنفّذ الآن |
|---|---|---|---|
| كتالوج قنوات مع بدائل مرتّبة | `src/config/sources.json` يحتوي قنوات لكل لغة | أضف حقل `fallbacks` وأمر `npm run check:sources` | تنتظر جودة المحتوى قبل النشر |
| تحقق يومي من «مباشر/ميت» | `scripts/fetch-videos.mjs` يجلب RSS ويؤرشف | سكربت تحقق + GitHub issue يُحدَّث تلقائياً كما عندهم | يحتاج قراراً بتنسيق الأرشيف أولاً |
| تحميل YouTube iframe عند النقرة فقط | نستخدم `youtube-nocookie.com/embed/...` داخل حوار | أضف click-to-load لتقليل الطلبات وتحسين الخصوصية | تغيير سلوك واجهة بعد التحقق البصري |
| درجات مصادر + إسناد | لدينا روابط وقنوات فقط | أضف `tier`/`provenance` لكل مصدر في `sources.json` | يؤثر على شكل البطاقات؛ يُقرر بعد مراجعة التصميم |
| جرد مصادر مولّد | لا يوجد | أنشئ `scripts/generate-source-attribution.mjs` وmanifest قبل أي RSS proxy | تحمينا من SSRF لاحقاً |
| بطاقة صحة/حداثة للأرشيف | `index.json` فيه `lastChecked` | اعرض `lastChecked` وعدد الجديد في الواجهة | تحسين تدريجي بعد الإطلاق |
| نسخة «finance/AI» مخصصة | لدينا خمس لغات بم.subject واحد | فصل لوحات «الأسواق» و«الذكاء الاصطناعي» بوضوح أكبر | طلبتَ عدم الإطلاق قبل الجودة العالية |
| ملفات اكتشاف للوكلاء | `bchain.ly` لديها `llms.txt`؛ news لا | أضف `llms.txt` + `AGENT.md` لاحقاً | منفصل عن الجودة التحريرية |

**ممنوع صريحاً:** نسخ ملفات المشروع، استخدام اسم World Monitor أو شعاره، أو نقل كود AGPL إلى مستودعنا دون الامتثال لشروط الترخيص.

---

## 5) مسار العمل المقترح لاحقاً (checklist)

1. [ ] حوّل `sources.json` إلى كتالوج بـ `id`، `locale`، `url`، `fallbacks`، `tier`، `provenance`.
2. [ ] اكتب `scripts/check-sources.mjs` للتحقق من القنوات والروابط، وشغّله يدوياً أولاً.
3. [ ] أضف سير عمل أسبوعي يفتح مشكلة GitHub بالقنوات الميتة فقط.
4. [ ] انقل تحميل YouTube API إلى لحظة النقر واختبره بالمتصفح في اللغات الخمس.
5. [ ] أولد جرد مصادر في `docs/` واربطه بـ CI قبل أي وكيل RSS.
6. [ ] راجع بطاقات اللغات الخمس بصرياً بعد كل تغيير، ثم قرر الإطلاق على `news.com.ly`.

---

## مراجع من المستودع

- `ARCHITECTURE.md` — المعمارية، الكاش، الأمان، CI.
- `src/config/live-video-sources.ts` — كتالوج الفيديو المباشر.
- `src/services/live-video/youtube-iframe-api.ts` — تحميل مشغّل YouTube عند الطلب.
- `scripts/sync-live-video-refresh-channels.mjs` — الملف المولّد وبوابة CI.
- `.agents/skills/add-rss-feed/SKILL.md` — قواعد إضافة المصادر.
- `docs/source-attribution.mdx` — جرد 1381 hostاً.
- `docs/signal-intelligence/sources-context-and-aggregation.mdx` — درجات المصادر والتصنيف.
- `docs/panels/news-feeds.mdx` — عائلات اللوحات الإخبارية.
- `README.md` — النسخ، الترخيص، الشهرة، والواجهات البرمجية.
