# Приймання Android · 6 грудня 2026 року

Приватний IRON-FORCE-ANDROID доступний. На GitHub є лише гілка `main` на `17f0079235d118d89e2ba3c37bc3ef5ae8e3f915`. Теги `android-handover-2026-12-06` і `reconstructed-rc1` вказують на `3b0eeeb` і `6d3bb86`. Ідентифікатор застосунку в Gradle — `ua.ironforce.app`. Зареєстровані SHA підпису та реальний Google Sign-In на пристрої ще не підтверджені.

| Виправлення зі звіту | Що є в GitHub |
| --- | --- |
| Відновлення сесії офлайн | `app/src/main/java/ua/ironforce/app/web/MobileWebSession.kt` завантажує збережену сесію, але очищає її перед мережевою ротацією. Поведінку останньої локальної збірки не відтворено. |
| Дублікати Sync V2 | `app/src/main/java/ua/ironforce/app/features/WebPanel.kt` показує результати Sync V2 і старого кешу окремо, без спільної дедуплікації. `app/src/main/java/ua/ironforce/app/web/WebSyncV2.kt` містить клієнт протоколу. |
| Орієнтація фото | `app/src/main/java/ua/ironforce/app/MainActivity.kt` декодує й стискає фото без застосування EXIF-орієнтації. |

Точний перелік змінених локальних файлів можна отримати тільки з робочого каталогу попереднього Android Codex. Найпростіша передача — відкрити саме цей каталог, отримати `git status --short`, зберегти актуальні вихідні файли й тести комітом і відправити його в окрему гілку `handoff/android-latest` у чинному Android-репозиторії. Альтернатива — приватний архів вихідного каталогу з локальними змінами й новими файлами. Ключі підпису, локальні конфіги із секретами й токени виключити.

Звіт про 10 пройдених тестів стосується попередньої V6-збірки. Для приймання наступної потрібні APK з переданого коду, повтор тестів виправлень і реальний вхід на MuMu або пристрої. Окремо перевірити, що офлайн-дані належать активному акаунту, повторна синхронізація не додає копій, а вихід і зміна акаунта ізолюють локальний кеш. Сумісність форми контракту V6 не замінює ці сценарії.

## Перевірка коміту Android V6 · 9 грудня 2026

Наданий коміт `675e0c579f9b5d3603bc4a89418db8f384686382` є дочірнім до поточного `main` (`17f0079235d118d89e2ba3c37bc3ef5ae8e3f915`), але `main` на ньому не вказує. GitHub не повернув для нього CI-перевірок або пов’язаного pull request. У WEB перевірено сумісність payload `workout`, повторного `operationId`, версії та відповіді 409 з актуальним записом. Локальні регресії проходять; збірку Android, APK і живе приймання на пристрої не виконано.

## IRON AI API для Android · 11 грудня 2026

WEB-реалізація IRON AI 1.0.0 додала серверні endpoint-и під чинною WEB-сесією/Bearer-контекстом API (контракти V6 і Sync V2 не змінено; `POST /api/v1/training/guidance` лишається сумісним):

- `GET /api/v1/ai/status` — `{status:{available,provider,model,dailyLimitUser,usedTodayUser,dailyLimitGlobal,usedTodayGlobal,note}, mode}`.
- `GET /api/v1/ai/overview` — режим (`autonomous`/`coach`), налаштування AI, активна програма (повний `plan` JSON: `weeks[].sessions[]` з `warmup/items/cooldown`, кожен item `{exercise,sets,reps,rest,unit}`; ідентифікатори вправ — чинний каталог ZERO EQUIPMENT), тренерська програма, сьогоднішня сесія, прогрес (сесії/хвилини/серія/рекорди), відновлення, статус ШІ.
- `PUT /api/v1/ai/settings` — `{goal,level,inventory[],limitations,daysPerWeek,minutes,birthYear|null,shareProgress}`; ціль `fatloss` вимагає `birthYear` із віком 18+.
- `POST /api/v1/ai/program` `{days:7|30|60|90}` → програма (в coach-режимі 409 `coach_program_active`); `POST /api/v1/ai/program/complete` `{minutes,date,exertion 1-10}` — запис тренування в журнал і адаптація (`deload_next|hold|progress_next`).
- `POST /api/v1/ai/chat` `{message,locale,chatId?}` → `{reply,engine:"model"|"rules",mode,chatId,safety?}`; історія: `GET /api/v1/ai/chats`, `GET/DELETE /api/v1/ai/chats/{id}`; `POST /api/v1/ai/recovery` `{wellbeing 1-5,sleepMinutes?,soreness 0-3}`; `DELETE /api/v1/ai/data` — повне видалення AI-даних користувача.

Android може показувати той самий кабінет або викликати лише `status/overview/chat`; за відсутності мережі лишається чинний офлайн-Qwen шлях Android (серверний чат офлайн недоступний, Sport Engine відповіді також серверні).

## IRON SOCIAL API для Android · 11 грудня 2026

WEB-реалізація IRON SOCIAL 1.0.0 додала endpoint-и під чинним WEB/Bearer-контекстом (Bearer `if_a_…` працює так само, як для інших `/api/v1/*`; контракти V6 і Sync V2 не змінено, окремої соціальної ідентичності немає — профіль посилається на чинний обліковий запис). Push-сповіщень немає: клієнт оновлює лічильники коротким опитуванням не частіше ніж раз на 30 с у видимому кабінеті.

- Огляд і профіль: `GET /api/v1/social/overview` (профіль, лічильники, непрочитані сповіщення/повідомлення, `prefs`), `GET/PUT /api/v1/social/profile/me` `{bio≤500, interests≤300, visibility: public|followers|private, avatarData?}` (`avatarData` — data URL jpeg/png/webp ≤140 000 символів або `null` для видалення), `GET /api/v1/social/profiles/{id}`, `GET /api/v1/social/profiles/{id}/posts?cursor=&limit=`.
- Пошук і зв’язки: `GET /api/v1/social/people?q=&role=athlete|coach&interest=` (лише `searchable=1`, без приватних/призупинених/неповнолітніх і заблокованих пар; тренерські `specialty/coachBio` — добровільні поля `coach_profiles`), `PUT/DELETE /api/v1/social/follows/{id}`, `GET /api/v1/social/following`, `GET /api/v1/social/followers`, `PUT/DELETE /api/v1/social/blocks/{id}`, `GET /api/v1/social/blocks`.
- Стрічка і публікації: `GET /api/v1/social/feed?mode=global|following&cursor=&limit=` (курсорна пагінація DESC, ліміт ≤20), `POST /api/v1/social/posts` `{body≤600, kind: post|result|workout|record|tip|motivation|question|achievement, source?: ""|athlete|zero|arena|eco, workoutId?|ecoId?|eventId?, imageData?}` — для `source` сервер перевіряє власність запису й робить знімок (тренування/активність/підтверджений результат) у відповіді; вага, харчування, медичні обмеження та IRON WILL сервером не читаються. `GET /api/v1/social/posts/{id}`, `PUT` (лише автор), `DELETE` (лише автор), `PUT/DELETE …/reaction`, `PUT/DELETE …/save`, `GET /api/v1/social/saved`, `GET /api/v1/social/arena-results` (власні підтверджені результати для шарингу).
- Коментарі: `GET /api/v1/social/posts/{id}/comments?cursor=&limit=` (верхній рівень DESC + `replies[]`), `POST …` `{body≤500, parentId?}` (відповідь у тій самій публікації), `DELETE …/comments/{commentId}` (лише автор).
- Повідомлення: `GET/POST /api/v1/social/conversations` (`POST {userId}`), `GET /api/v1/social/conversations/{id}/messages?before=&limit=` (сторінка ASC), `POST …/messages {body≤2000}`, `POST …/read`. Чужі діалоги — 404; заблокованій парі та неповнолітнім DM недоступні.
- Сповіщення: `GET /api/v1/social/notifications?cursor=&limit=`, `GET …/notifications/unread`, `POST …/notifications/read {id}`, `POST …/notifications/read-all`, `GET/PUT /api/v1/social/prefs` `{follow,reaction,comment,message,event}` (булеві; `comment` покриває коментарі та відповіді). Типи: `follow|reaction|comment|reply|message|event|moderation`.
- Скарги: `POST /api/v1/social/reports` `{targetType: post|comment|profile|message, targetId, category: harassment|spam|fraud|dangerous|privacy|inappropriate|other, reason≤240}`. Публікації/коментарі пишуться у чинні `post_reports`/`comment_reports`, профіль/повідомлення — у `social_reports` для чинного адмінського кабінету (`GET /api/v1/admin/operations` → `socialReports`, `PUT /api/v1/admin/social-reports/{id} {decision: hide|dismiss}`).
- Ліміти (429 на перевищення, вікно 60 с): публікації 10, коментарі 30, реакції 60, повідомлення 60, підписки 60, скарги 10, профіль 30 — на акаунт.
- Внутрішні посилання для Android deep link: `https://broadsai.pp.ua/social?post={id}` і `?user={id}`.

Android-клієнт для повноцінного нативного SOCIAL потребує екранів стрічки/профілю/пошуку/діалогів/сповіщень за цими контрактами; до того WEB-кабінет `/social` доступний у WebView за чинною мобільною сесією. Sync V2 соціальні сутності не синхронізує (стрічка, діалоги й сповіщення — серверний стан).
