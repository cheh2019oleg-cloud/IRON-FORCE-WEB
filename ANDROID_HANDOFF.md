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

## IRON ARENA API для Android · 11 грудня 2026

WEB-реалізація IRON ARENA 1.0.0 додала серверні endpoint-и `/api/v1/arena/*` (сесія як у решти WEB, роль із акаунта; 401 без сесії):

- Огляд: `GET /overview` (`counts{myEvents,myEntries,pendingReviews,achievements}`, `upcoming[]`, `recentAchievements[]`, `prefs`). Події: `GET /events?format=&status=&q=&mine=1&entered=1&limit=&cursor=`, `POST /events`, `GET/PUT/DELETE /events/{id}` (DELETE лише чернетка власника), `POST /events/{id}/transition {status}` (лише власник; ланцюг draft→registration→reg_closed→active→reviewing→finished, cancelled із будь-якого незавершеного; finished заборонено за pending/disputed результатів).
- Створення: тренер — будь-який формат, спортсмен — лише `challenge` (400 інакше). Поля: `title(2..120), description≤1000, rules≤1500, discipline, format, difficulty, unit, winnerCriteria(high|low), startsOn, endsOn, regOpensOn?, regClosesOn?, maxParticipants?(2..100000), targetValue? (у відображуваній одиниці: kg — у кілограмах, kilometers — у кілометрах), teamMode, roomId?, invitedUserId?`.
- Участь: `POST/DELETE /events/{id}/entry {teamId?}` (лише під час registration; неповнолітні без roomId — 403 `minor`; повна подія — 409 `full`; прострочене запрошення/приватна подія — 404). `GET /events/{id}/entries`.
- Результати: `GET/PUT /events/{id}/result`. PUT лише під час active і лише учаснику: `{source:"manual", value}` (kg — у кг, зберігається в грамах; kilometers — у км, зберігається в метрах; інші одиниці — цілі; серверні ліміти проти абсурдних величин) або `{source:"workout", workoutId}` — значення рахує сервер із власного тренування (reps=`SUM(workout_sets.reps)`, kg=`MAX(weight_grams)`, minutes=`workouts.minutes`), клієнтському `value` не довіряти. Оскарження: `POST /events/{id}/result/dispute {note}` — один раз для відхиленого результату.
- Перевірка організатором: `GET /events/{id}/reviews?state=pending|disputed|verified|rejected`, `POST /events/{id}/results/{userId}/review {decision:verify|reject, reason}` (власник не може перевірити власний результат — 409; reject без причини — 400), `GET /events/{id}/results/{userId}/history` (учасник або власник).
- Рейтинги: `GET /events/{id}/ranking` і `GET /events/{id}/team-ranking` — лише `verified`, місця за схемою 1224 за нічиїх; неповнолітні та користувачі з `showInRankings=false` виключені.
- Марафони: `GET/POST /events/{id}/tasks {dayOffset 0..366, title, description}` (лише власник, формат marathon, унікальний день), `POST /events/{id}/tasks/{taskId}/done` (учасник під час active).
- Команди: `POST /teams {name, emblem≤8, description}`, `GET /teams/mine`, `GET/PUT /teams/{id}` (PUT — капітан), `GET /teams/{id}/members`, `DELETE /teams/{id}/members/{userId|me}` (капітан собі — 409), `POST /teams/{id}/invite {userId}` (капітан), `POST /teams/{id}/request` (собі), `GET /teams/requests/mine`, `GET /teams/{id}/requests` (капітан), `POST /teams/{id}/requests/{requestId}/decide {decision:accept|decline}` (invite вирішує запрошений, request — капітан).
- Досягнення: `GET /achievements/mine` (`first_entry|first_finish|first_win|podium|marathon_done|challenge_done|team_achievement|personal_record` — лише за фактами), `POST /achievements/{id}/publish` (один раз; публікація `kind=achievement` у стрічку SOCIAL), `GET /profiles/{userId}/achievements`.
- Тренування для результату: `GET /workouts/mine` (останні 30: `id,title,minutes,completedOn,reps,maxGrams`).
- Налаштування: `GET/PUT /prefs {showInRankings, notifyResults}`.
- Сповіщення: чинна таблиця `social_notifications`, `type=event`, `target_type=arena_event|arena_team`.
- Ліміти (429, вікно 60 с): створення 30, участь 30, результат 20, оскарження 20, перевірка 60, переходи 30, команди 30, завдання 60, публікація 10 — на акаунт.

Android-клієнт для повноцінного нативного ARENA потребує екранів подій/участі/результатів/рейтингів/команд/досягнень за цими контрактами; до того WEB-кабінет `/arena` доступний у WebView за чинною мобільною сесією. Sync V2 сутності ARENA не синхронізує.

## IRON ECO FINAL API (`/api/v1/eco/*`)

- Авторизація: чинна сесія IRON FORCE (cookie `iron_session` на WEB / Bearer мобільного токена), як в ARENA. Sync V2 сутності ECO не синхронізує (серверний стан); legacy-дзеркало лишається в `eco_activities` лише для категорій `eco_walk|walking_routes -> walk`, `cycling -> cycle`, `plogging`, `public_initiative -> volunteer`.
- Огляд і статистика: `GET /overview`, `GET /stats?range=7|30|90|all`, `GET /recommendations`, `GET /workouts/mine`, `GET /profiles/{userId}/stats` (приватність через prefs), `GET/PUT /prefs {showInStats, notifyResults}`.
- Активності: `GET /records` (курсор `(activity_day,id)`), `POST /records` (тренування через `workoutId` або вручну; `clientId` — ідемпотентна дедуплікація; `unit=minutes|kg|items|trees|meters|sessions`, кг у відповіді зберігається в грамах), `GET/PUT/DELETE /records/{id}`, `GET /records/{id}/history`, `POST /records/{id}/review {decision:verify|reject, reason}` (лише організатор пов’язаної події/виклику, не власник; reject без причини — 400), `POST /records/{id}/publish` (один раз, `community_posts kind=result source=eco`). Фото: data URI JPEG/PNG/WebP до 262 144 байт → стан `documented`, не `verified`.
- Завдання: `GET /tasks/progress`, `POST /tasks/{taskId}/start`, `POST /tasks/{taskId}/complete {recordId}` (лише власна активність; каталог `eco-task-01`..`eco-task-30`).
- Виклики: `GET/POST /challenges`, `GET /challenges/{id}`, `POST /challenges/{id}/transition {status}`, `POST/DELETE /challenges/{id}/entry`, `PUT /challenges/{id}/result {value}`, `GET /challenges/{id}/results?state=`, `POST /challenges/{id}/results/{userId}/review`, `GET /challenges/{id}/ranking`. Статуси: `open -> active -> finished|cancelled`.
- Події: `GET/POST /events`, `GET /events/{id}`, `POST /events/{id}/transition {status, report?}`, `POST/DELETE /events/{id}/entry`, `GET /events/{id}/entries`, `GET /events/{id}/records?state=`. Статуси: `draft -> registration -> active -> finished|cancelled`; чернетки стороннім — 404; неповнолітні без IRON ROOM — 403 за `ai_profiles.birth_year`.
- Команди: перевикористання ARENA (`GET /teams` в ECO — читання власних команд із внеском; створення/запрошення — наявні ARENA-ручки). Досягнення: `GET /achievements/mine` (`first_step|defender|eco_athlete|green_week|green_month|clean_area|second_life|volunteer|ambassador|team_power` — лише за фактами).
- Сповіщення: чинна таблиця `social_notifications`, `type=eco_record|eco_challenge|eco_event`.
- Ліміти (429, вікно 60 с, на акаунт): записи 30, перевірки 60, публікація 10, переходи подій/викликів 30.

Android-клієнт для повноцінного нативного ECO потребує екранів активностей/завдань/викликів/подій/внеску/досягнень за цими контрактами; до того WEB-кабінет `/eco` доступний у WebView за чинною мобільною сесією. Змін у наявних Android-контрактах (ідентичність акаунта, Sync V2, legacy community) не внесено.
