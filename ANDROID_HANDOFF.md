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
