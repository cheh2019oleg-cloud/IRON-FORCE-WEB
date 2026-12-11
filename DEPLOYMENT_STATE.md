# Стан розгортання

- Публічний staging: https://iron-force-staging-20261205-sprint.cheh2021-oleg.workers.dev/
- Назва staging Worker і D1: iron-force-staging-20261205-sprint.
- Активна версія Worker під час знімка: 9dad3c31-eaa1-48a2-ad43-8cd5afee84bf. Деплой 6 грудня 2026 о 02:04 за Києвом.
- Прив’язки Worker і історію деплоїв записано в reference. Значення змінних і секретів у цих файлах відсутні.
- Wrangler у цьому репозиторії налаштовано для локального відновлення з окремим файловим станом SQLite і локальним ідентифікатором D1.
- Cloudflare staging, його база, DNS і основний домен під час відновлення не змінювалися.

## Контроль перед наступним розгортанням

HTTPS і перевірка TLS пройшли для основного домену, публічної сторінки IRON FORCE, політики конфіденційності, умов та staging readiness. Основний домен обслуговує попередній продукт. Для Google Sign-In staging ще не має публічної конфігурації. Керівні операції Cloudflare і перевірка нової D1 залежать від чинної авторизації Wrangler. [Порядок приймання й відкату](PUBLISH.md)

Повторна перевірка перед Cloudflare-прийманням підтвердила HTTPS чинного BRO ADS AI, доступність усіх чотирьох публічних сторінок Branding і `200 ready` на чинному staging. Wrangler не виявив активної авторизації. Створення окремого кандидата, резервне копіювання й пробний відкат очікують авторизації в чинному акаунті Cloudflare.

Локальний dry run Wrangler зібрав WEB Worker з окремими прив’язками D1, Workers AI, Gmail та Google Identity. Обидва приватні Worker також зібрано з вимкненими публічними адресами та preview URL. Цей прогін не створював cloud-ресурсів.

## Ізольований кандидат Cloudflare · 7 грудня 2026

- HTTPS-кандидат працює як `iron-force-web-acceptance`. Cloudflare підтвердив окремі прив’язки `DB`, `IRON_MAIL`, `IRON_GOOGLE` і `AI`. На статичних сторінках увімкнено `X-Robots-Tag: noindex, nofollow`. [Кандидат](https://iron-force-web-acceptance.cheh2021-oleg.workers.dev/)
- Кандидат використовує D1 `iron-force-web-acceptance` (EEUR, `321390fe-38a7-4b0e-b705-642550ca7868`). У журналі 23 міграції, включно з `0023_google_identity.sql`. Основний домен, DNS і чинні staging-ресурси залишилися без змін.
- Перевірено Time Travel bookmark `00000000-0000003a-0000513a-dd77179b32490905c2ee44d9125721e8`. SQL-експорт після міграцій не містить облікових записів. Його SHA-256 — `3d9b9000eecdeb62c02d43ee78cbc06d5f205de31647006abe3284e7f12e198c`. Експорт пройшов локальну перевірку цілісності й відновлення в другій хмарній D1 `iron-force-web-acceptance-restore`. Відновлена D1 має всі 23 записи міграцій і обидві таблиці Google Identity. Вона не прив’язана до WEB.
- Відкат коду кандидата перевірено з версії `a1baa541-d757-48ac-80b4-cb7780e2fefd` на `318bf17c-5aee-496f-a58d-1f237ff4df65` із перевіркою `200 ok`. Активна версія `d2ee2193-af73-4b1b-a8c5-da48f3548518` використовує код `ad39e39` і містить публічний Client ID кандидата.
- Приватний Gmail Worker `iron-force-mail-acceptance`, версія `c4816915-e10c-4556-b4ec-be77ac549f05`, отримав новий `GMAIL_REFRESH_TOKEN` після службової згоди в режимі In production. Кандидат повертає `200 ready`. Обидва контрольні листи доставлені до «Вхідних». [Докази доставки](MAIL_DELIVERABILITY.md#приймання-ізольованого-кандидата-7-грудня-2026)
- Приватний Worker `iron-force-identity-acceptance`, версія `41b17e26-aff8-4653-99a0-7a3a922fd1f7`, використовує той самий Client ID, що й WEB. Перевірено прив’язування і повторний вхід через реальний Google-акаунт. Авторизований origin цього клієнта — HTTPS-адреса кандидата. [Налаштування Google](GOOGLE_INTEGRATION.md#приймання-google-7-грудня-2026)

[Результати хмарного приймання по модулях](PUBLISH.md#приймання-ізольованого-кандидата-7-грудня-2026)

## Свіжа резервна копія перед запуском · 7 грудня 2026

- База `iron-force-web-acceptance`, UUID `321390fe-38a7-4b0e-b705-642550ca7868`. Після видалення трьох створених для браузерного приймання акаунтів перевірено, що таких акаунтів лишилося нуль.
- О 16:50 за Києвом одержано D1 Time Travel bookmark `00000011-00000002-0000513a-f552d56649f0608d3d291a8f77809909` та SQL-експорт 32 180 байтів. SHA-256 `d322bc959b4152bdc662968e1b98407a24cc4f4af8eae7daa0be7843a2c93ca3`.
- Експорт відновлено до окремої SQLite в пам’яті. Пройшли `integrity_check`, `foreign_key_check`, перевірка таблиць Google Identity та 23 записів міграцій. Пробне відновлення попереднього знімка в окрему хмарну D1 зафіксовано вище.
- Поточна копія зберігається в закритому робочому каталозі з правами `0600`. У Git зафіксовано контрольну суму й bookmark. Перед перемиканням звірити чинність bookmark та оновити копію, якщо база змінилася. [Cloudflare D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)

## DNS і неактивний реліз · 7 грудня 2026

- Власник безпосередньо перевірив у Cloudflare DNS запис `broadsai.pp.ua`. Тип `CNAME`, ціль `broadsai-home.pages.dev`, статус `Proxied`, TTL `Auto`. Перевірку DNS для випуску закрито. Канонічний Pages deployment для відкату — `218ca0b9-daf0-4005-8538-4bba53cd0f83`. [Порядок перемикання й відкату](RELEASE.md)
- Через Wrangler завантажено неактивну версію `35323a4d-8237-4f99-959f-750bde1600b4`, тег `web-1.0.0-rc-2949b24`. У метаданих підтверджено точний origin `https://broadsai.pp.ua`, D1 кандидата, `IRON_MAIL`, `IRON_GOOGLE`, `AI`, `ASSETS`, наявність секретної прив’язки `GOOGLE_WEB_CLIENT_ID`, обов’язкове підтвердження пошти та денний ліміт 100 звернень до моделі. Прив’язки постійного адміністратора очікують призначення власником.
- `wrangler deployments status` до і після upload підтвердив той самий активний deployment і версію `d2ee2193-af73-4b1b-a8c5-da48f3548518`. Активний кандидат повернув очікуваний публічний Client ID Google Sign-In. SHA‑256 збереженого SQL-експорту збігається з наведеним вище.

## IRON SOCIAL 1.0.0 · кандидат 11 грудня 2026

- Гілка `kilo/iron-social-final` від актуальної production-лінії `kilo/iron-will-final` (поточна версія продакшну на момент підготовки — `1c9247e5-2480-41a7-896c-23a2890c96dd` за `wrangler deployments list` від 11 грудня 2026). Міграція `database/next/0028_social.sql`, sidecar `server/social.mjs`, кабінет `src/web/social-cabinet.ts`, PR у `kilo/iron-will-final`.
- Перед production: свіжий D1-експорт (`wrangler d1 export … --remote`) у приватну копію поза Git із SHA-256 і D1 Time Travel bookmark; застосування 0028 через `wrangler d1 execute --remote --file`; деплой `wrangler deploy --config wrangler.release.jsonc` після `tools/prepare-release-assets.mjs`. Відкат коду — `wrangler rollback` на попередню версію; відкат даних — окремо за bookmark (нові SOCIAL-таблиці залишаються нешкідливими для старого коду).
- Фактичні version ID, bookmark, SHA-256 і результати production-приймання трьома тестовими акаунтами будуть додані після деплою.
- Виконано 11 грудня 2026: PR #10 змерджено (`2727f59`, реалізація `c4b2de4`). До міграції збережено SQL-експорт `C:\Users\getma\.iron-backups\social-2026-12-11-pre0028.sql` (SHA-256 `3CD7A0C4B5FD356EF704EF854BFDB87249F05AA9D85768B2A9CF75B46495F18E`, відновлення та `integrity_check`/`foreign_key_check` пройшли) і D1 Time Travel bookmark `0000004f-00000000-0000513e-f3c80e5e8299b1c5ce870265d05ed323`. Міграцію 0028 застосовано до `iron-force-web-acceptance` (61 таблиця), деплой створив версію `706d2823-b716-4f6e-a0d7-07c97124e1e3`. `/api/v1/health` = ok, `/api/v1/ready` = ready, `/assets/social-cabinet.js` і `/social` — 200.
- Репетиція відкату: `wrangler rollback dc0e8335-36aa-4c2c-bfa7-f5e7c51542ff` (попередня production-версія WILL) — health ok; повторний `wrangler rollback 706d2823-b716-4f6e-a0d7-07c97124e1e3` повернув SOCIAL, статус підтвердив 100% трафіку на SOCIAL-версії.
- Production-приймання у браузері трьома тимчасовими акаунтами (2 спортсмени + тренер, сесії створено напряму в D1): публікація зі стрічки, реакція, коментар, підписка через пошук спортсменів, особисте повідомлення у обидва боки, сповіщення (реакція/коментар/підписник), пошук тренера зі спеціалізацією, мобільний вигляд, українська + світла тема. Скриншоти збережено поза Git. Після приймання тестові акаунти видалено каскадно; у базі лишилися 2 чинні користувачі та 0 записів SOCIAL-тестів. Пряме посилання: https://broadsai.pp.ua/social


## IRON ARENA 1.0.0 · production 11 грудня 2026

- Гілка `kilo/iron-arena-final` від `kilo/iron-will-final` після SOCIAL (`7bf4291`); PR #11 змерджено (`86ee77c`, реалізація `edf5520`). Sidecar `server/arena.mjs` під `/api/v1/arena/*`, міграція `database/next/0029_iron_arena.sql` (також дописана в кумулятивну `database/schema.sql` для тестів), кабінет `src/web/arena-cabinet.ts` (10 вкладок), картка платформи: статус «Повноцінна спортивна змагальна платформа», слоган «Твоя сила. Твої правила. Твоя перемога». Legacy `/api/v1/community/*` та `event_results` не змінено.
- До міграції збережено SQL-експорт `C:\Users\getma\.iron-backups\arena-2026-12-11-pre0029.sql` (52 608 байтів, SHA-256 `CE04F235BB676E7A733507ED785287DCEB5ABF4403991AAD46703175E572741B`, відновлення в SQLite: `integrity_check` ok, FK-порушень немає) і D1 Time Travel bookmark `00000054-00000000-0000513e-c91afde4b76cc90a7cf3238cc9b507d2`. Міграцію 0029 застосовано до `iron-force-web-acceptance` (12 таблиць `arena_*`, загалом 73 таблиці), деплой створив версію `e9dccc50-984b-4eac-9934-4932e5e1a2b4`. `/api/v1/health` = ok, `/api/v1/ready` = ready, `/assets/arena-cabinet.js` і `/arena` — 200.
- Репетиція відкату: `wrangler rollback 706d2823-b716-4f6e-a0d7-07c97124e1e3` (попередня SOCIAL-версія) — health ok; повторний `wrangler rollback e9dccc50-984b-4eac-9934-4932e5e1a2b4` повернув ARENA на 100% трафіку.
- Production-приймання у браузері трьома тимчасовими акаунтами (2 спортсмени + тренер, сесії створено напряму в D1): тренер створив змагання й відкрив реєстрацію, спортсмен узяв участь і подав результат вручну в UI, тренер підтвердив через API, другий спортсмен подав і підтверджено нічию 37/37 (місця 1/1 за схемою 1224), перший спортсмен побачив стан «Підтверджено» і опублікував досягнення `first_entry` у стрічку IRON SOCIAL; українська + світла тема, мобільний вигляд і вкладка рейтингів перевірено, скриншоти збережено поза Git. Після приймання тестові акаунти та їхні записи видалено каскадно; у базі лишилися 2 чинні користувачі, 0 записів ARENA і 0 досягнень-публікацій тестів. Подія приймання: `52aed6a6-12a5-412f-a982-99c99a80386e` (видалена разом із тестовим акаунтом тренера). Пряме посилання: https://broadsai.pp.ua/arena
- Локальні тести перед релізом: `node tools/arena.test.mjs` (16 API-сценаріїв), повна регресія `smoke-auth --web-modules --social --arena`, `tools/social.test.mjs`, `test:google/mail/metadata/iron-ai/service-worker` і браузерні `test:hero/information/google-web` — усі зелені.
