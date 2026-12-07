# IRON FORCE WEB 1.0.0

## Конфігурація випуску

Збірка використовує прийнятий Worker `iron-force-web-acceptance` і його D1 `321390fe-38a7-4b0e-b705-642550ca7868`. Повторне створення Worker, D1 або поштового провайдера для перемикання не потрібне.

| Компонент | Значення під час перемикання |
| --- | --- |
| WEB origin | `https://broadsai.pp.ua` без шляху й завершального слеша |
| Запропонований Worker Route | `broadsai.pp.ua/*` → `iron-force-web-acceptance` у зоні `broadsai.pp.ua` |
| Сесії | Cookie `iron_session` з `Secure`, `HttpOnly`, `SameSite=Lax`; перевірка origin для WEB-записів; підтвердження email обов’язкове |
| Google Sign-In | Додати `https://broadsai.pp.ua` у **Authorized JavaScript origins** чинного WEB-клієнта `IRON FORCE WEB Acceptance`. Зберегти той самий Client ID в обох Worker. Клієнт входу запитує базові дані Google. |
| Gmail | Прив’язка `IRON_MAIL` до приватного `iron-force-mail-acceptance` з прийнятим токеном. Посилання генеруються від нового WEB origin. |
| Google Identity | Прив’язка `IRON_GOOGLE` до приватного `iron-force-identity-acceptance`. Схема D1 містить міграцію 0023. |
| IRON AI | Прив’язка `AI`; до 100 запитів моделі за добу UTC через серверний лічильник, далі базові правила. Gemini залишають у контрольованому внутрішньому тесті. Тариф не змінюється. |
| Статичні файли | `ASSETS` із `.release/public`. Головна й інформаційні сторінки доступні для індексації. Кабінет та API виключено з sitemap. |
| Адміністрування | Перед прийманням production створити постійного уповноваженого адміністратора зі своїм TOTP. Використовувати `IRON_ADMIN_USER_ID` та `IRON_ADMIN_TOTP_SECRET` у Worker Secrets. |

Умови публічного випуску, контакти й уточнення щодо згоди тренеру та IRON AI підготовлено чотирма мовами. Перед запуском власник має погодити ці тексти. [Production-конфігурація](wrangler.release.jsonc) · [Інтеграція Google](GOOGLE_INTEGRATION.md)

## Поточний сайт і перевірка відкату

BRO ADS AI працює в Cloudflare Pages проєкті `broadsai-home`, гілка `main`. Канонічний успішний deployment — `218ca0b9-daf0-4005-8538-4bba53cd0f83`. Статус прив’язки `broadsai.pp.ua` — **active**. Список Worker Routes у зоні порожній. Для production Pages зафіксовано compatibility date `2026-09-25` та назви змінних `CF_ACCOUNT_ID`, `EMAIL_SEND_API_TOKEN`, `TURNSTILE_SECRET_KEY` і `TURNSTILE_SITE_KEY`. Значення в знімок не включено. [Канонічний deployment](https://218ca0b9.broadsai-home.pages.dev/) · [Поточний сайт](https://broadsai.pp.ua/)

7 грудня 2026 року основний домен, Pages alias і канонічний deployment повернули HTTPS 200 зі сторінкою BRO ADS AI. Окремий HTTP-запит до основного домену повернув 301 на HTTPS. Публічний DNS показав сервери `raegan.ns.cloudflare.com` і `santino.ns.cloudflare.com`, адреси Cloudflare в A/AAAA та три MX Cloudflare Email Routing. API приватних DNS-записів повернув 403 для поточних дозволів. Перед переходом звірити в DNS Dashboard чинний apex-запис, його ціль і стан Proxy. Зберегти цю інформацію разом із знімком для відкату.

Принцип відкату — прибрати лише створений Worker Route. Чинна прив’язка Pages залишається активною протягом перемикання. Через це відкат не потребує зміни DNS і очікування TTL. Після видалення маршруту перевірити HTTPS 200 і заголовок BRO ADS AI на основному домені та доступність канонічного deployment. Фактичний час перемикання буде виміряно після погодження. [Пріоритет маршрутів Cloudflare](https://developers.cloudflare.com/workers/configuration/routing/routes/) · [Проксійований Pages-домен](https://developers.cloudflare.com/pages/configuration/custom-domains/)

## Порядок перемикання після погодження

1. Звірити актуальний Pages deployment, стан apex DNS і відсутність накладених маршрутів. Підготувати Time Travel bookmark та перевірений приватний SQL-експорт D1. Перевірити наявність адміністратора й затвердження текстів.
2. Додати production origin до WEB OAuth-клієнта. Зібрати і перевірити точну версію коду за командами нижче. Перед активацією звірити всі прив’язки й секрети з таблицею.
3. Завантажити версію через Wrangler Versions і перевірити її ID, D1, прив’язки, `IRON_PUBLIC_ORIGIN` і `GOOGLE_WEB_CLIENT_ID`. Розгорнути саме цей ID на Worker, який обслуговуватиме новий маршрут.
4. Створити один Worker Route у зоні `broadsai.pp.ua` і записати його ID. Конфігураційний файл спеціально не містить маршруту. Перемикання зберігає Pages custom domain і DNS.
5. Перевірити HTTPS, головну та політики, `/api/v1/health`, `/api/v1/ready`, Google Sign-In у реальному браузері, фактичне надсилання обох листів із `https://broadsai.pp.ua` і відкликання старих сесій. Перевірити базові ролі й IRON AI.
6. За відмови критичної перевірки видалити тільки новий маршрут за щойно зафіксованим ID. Перевірити повернення BRO ADS AI. Якщо потрібно, окремо повернути попередню версію WEB Worker за її ID. Використовувати D1 Time Travel тільки для відновлення даних за окремим погодженням.

```bash
npm ci
npm run build:web
node tools/prepare-release-assets.mjs
npx wrangler versions upload --dry-run --config wrangler.release.jsonc --outdir .release/bundle
```
