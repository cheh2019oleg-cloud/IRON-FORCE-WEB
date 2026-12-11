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
