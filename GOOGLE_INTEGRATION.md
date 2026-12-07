# Google для IRON FORCE

## Дії власника для Gmail

1. У [Google Cloud Console](https://console.cloud.google.com/) відкрийте проєкт IRON FORCE або створіть його під своїм акаунтом. У **APIs & Services → Library** увімкніть **Gmail API**.
2. У **Google Auth Platform → Branding** задайте назву IRON FORCE та контактні адреси. У **Audience** виберіть **External**. Поки застосунок у режимі Testing, додайте `broadsai.office@gmail.com` у **Test users**. У **Data Access** додайте лише `https://www.googleapis.com/auth/gmail.send` для поштового клієнта. Перевірте вимоги до переходу в Production і верифікації sensitive scope. Refresh token для Gmail у режимі Testing спливає через сім днів. [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) · [Строк дії OAuth-токенів](https://developers.google.com/identity/protocols/oauth2/)
3. У **Clients → Create client → Web application** створіть окремий клієнт **IRON FORCE Mail**. Для одноразового отримання токена через Google OAuth Playground додайте точний authorized redirect URI `https://developers.google.com/oauthplayground`.
4. Відкрийте [Google OAuth Playground](https://developers.google.com/oauthplayground/). У ⚙ увімкніть **Use your own OAuth credentials**, задайте client ID і client secret клієнта Mail, **Access type: Offline**. На кроці 1 введіть scope `https://www.googleapis.com/auth/gmail.send`, натисніть **Authorize APIs** та підтвердьте дозвіл під `broadsai.office@gmail.com`. На кроці 2 натисніть **Exchange authorization code for tokens**. Збережіть Refresh token, client ID і client secret в захищеному сховищі Cloudflare. Не передавайте їх через чат, Git або журнали.
5. Потрібні назви прив’язок: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER`. Значення `GMAIL_SENDER` — `broadsai.office@gmail.com`. Зберігайте ці значення окремо від клієнта Google Sign-In.

[Налаштування Google Auth Platform](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid) · [OAuth із серверним доступом](https://developers.google.com/identity/protocols/oauth2/web-server)

## Дії власника для Google Sign-In

1. У **Google Auth Platform → Clients** створіть окремий **Web application** клієнт для входу. У **Authorized JavaScript origins** додайте точні HTTPS origins середовищ, у яких кнопка входу реально запускатиметься. Застосуйте production origin `https://broadsai.pp.ua` для production-клієнта після приймання. Для тестів додайте origin ізольованого середовища до окремого тестового клієнта. Вхід користувачів запитує лише OpenID, email і profile.
2. У тому ж проєкті створіть клієнт типу **Android** із фактичним package name з Android Codex і SHA‑1 сертифіката, яким підписано встановлений APK. Для збірки, підписаної Google Play, використовуйте SHA‑1 **App signing key certificate**. Для іншого сертифіката тестової збірки створіть окремий Android-клієнт. У Credential Manager використовується **Web client ID**, що збігається з серверним audience.
3. Власник може передати публічні client ID, package name і SHA‑1. Для створення й керування налаштуваннями потрібен доступ до відповідного Google Cloud-проєкту. [Android Credential Manager](https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation) · [Серверна перевірка Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)

## Розгортання та перевірка в ізольованому середовищі

Поштовий Worker із `wrangler.gmail.jsonc` використовує лише внутрішні маршрути `POST /send` і `GET /ready`. Публічні URL вимкнені. Після внесення секретів сервіс під’єднується як `IRON_MAIL` до ізольованого Worker IRON FORCE. Для посилань потрібний `IRON_PUBLIC_ORIGIN` цього середовища та `IRON_REQUIRE_VERIFIED_EMAIL=1`. Існуючий Cloudflare Email Routing і DNS не потрібні для Gmail API й не змінюються.

1. `/api/v1/health` має повернути 200. `/api/v1/ready` перевіряє схему та можливість отримати Gmail access token через сервісну прив’язку. За відсутності конфігурації або відхиленої авторизації він повертає 503 `configuration_required`.
2. Реєстрація тестової адреси має створити непідтверджений акаунт і доставити лист. Перевірте отримання, HTTPS-домен у посиланні, його одноразовість та успішний вхід після підтвердження.
3. Запустіть скидання пароля, перевірте доставку, однократне використання й відкликання WEB- та Android-сесій. Позитивний `ready` перевіряє OAuth-авторизацію, а доставка підтверджується в скриньці одержувача.
4. Для Sign-In застосуйте `database/next/0023_google_identity.sql` лише до ізольованої бази після перевірки її стану. Розгорніть приватний Worker із `wrangler.google-identity.jsonc`, задайте `GOOGLE_WEB_CLIENT_ID` і `GOOGLE_ANDROID_CLIENT_ID`, під’єднайте його як `IRON_GOOGLE`. Проганяйте сценарії `challenge → link → login` на WEB і Android у погодженому тестовому середовищі. Серверні маршрути, D1-міграція, одноразовість і видача чинних cookie/Bearer перевірені локально. Підключення кнопок Google до інтерфейсів клієнтів і реальну авторизацію у Google слід виконати після отримання клієнтських ідентифікаторів. [Контракт Google-входу](reference/android/v6/GOOGLE_SIGN_IN_PREVIEW.md)

### Перевірені дані Android Codex

Прочитано приватний Android main на коміті `17f0079`. У `app/build.gradle.kts` підтверджено `applicationId = ua.ironforce.app`. На цьому коміті в app не знайдено Credential Manager, googleid або налаштованого Google Android OAuth-клієнта. Android-код не змінювався.

Документація репозиторію фіксує **історичний Debug-сертифікат Work**. SHA‑1 — `B5:65:3D:9D:9E:6A:4F:02:3E:1B:47:77:E4:AD:F0:B9:D2:75:26:1C`. SHA‑256 — `D9:28:32:C2:4C:54:42:AE:6D:5E:DE:3B:8A:F0:82:6F:4F:25:22:B2:28:79:71:25:B7:8F:73:43:2F:27:62:2B`. Використовуйте ці значення лише для APK, справді підписаного цим сертифікатом. Для поточного тестового APK звірте підпис через `apksigner verify --print-certs <APK>`. Для Play-релізу візьміть SHA‑1 і SHA‑256 сертифіката **App signing key** з Play Console → **App integrity**. Чинний релізний сертифікат ще не підтверджено.

### Увімкнення WEB-інтерфейсу

Задайте той самий публічний `GOOGLE_WEB_CLIENT_ID` у WEB Worker та в приватному Google Identity Worker. У WEB Worker задайте точний `IRON_PUBLIC_ORIGIN` тестового середовища й підключіть `IRON_GOOGLE`. Публічний `GET /api/v1/auth/google/web/config` повертає тільки client ID або null. Клієнт завантажує GIS після дії користувача. Для реального приймання перевірте кросдоменні правила віддачі сторінки, зокрема CSP для скриптів, iframe та з’єднань із accounts.google.com, якщо в середовищі задана CSP.

Після підключення тестові дії власника: увійти звичайним способом, відкрити «Налаштування акаунта», прив’язати Google з тим самим підтвердженим email і поточним паролем, вийти, увійти через Google та звірити той самий профіль. Локальний браузерний, серверний і unit-тести працюють із тестовими відповідями і підписами. Фактичний вхід підтверджує тільки цей прогін з реальним Google.

## Gemini в наявному Google-проєкті

1. Відкрийте [проєкти в Google AI Studio](https://aistudio.google.com/projects) і звірте проєкт **IRON-FORCE-AI** з Google Cloud Console за номером, який показує AI Studio. У Google Cloud цей самий проєкт може містити Gmail API та обидва типи OAuth-клієнтів. Для цього потрібні права керування API та Google Auth Platform. Перевірку IAM, увімкнених API і OAuth-клієнтів потрібно виконати з авторизованого акаунта власника.
2. У [AI Studio → Rate limits](https://aistudio.google.com/rate-limit) перевірте **Free tier**, доступність `gemini-3.5-flash-lite` та активні RPM, TPM і RPD саме цього проєкту. Квоти спільні для ключів проєкту. RPD Gemini обнуляється опівночі за тихоокеанським часом. Числа з чужого проєкту для цього налаштування не підходять. Billing підключати не потрібно. [Моделі](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) · [Ціни](https://ai.google.dev/gemini-api/docs/pricing) · [Квоти](https://ai.google.dev/gemini-api/docs/rate-limits)
3. Після розгортання приватного тестового Worker із `wrangler.gemini.jsonc` відкрийте **Cloudflare → Workers & Pages → iron-force-gemini → Settings → Variables and Secrets → Add → Secret**. Ім’я `GEMINI_API_KEY`. Введіть значення безпосередньо в Cloudflare. Клієнтський WEB, APK, Git і журнали ключа не потребують. Публічні адреси Gemini Worker вимкнено.
4. В ізольованому WEB Worker додайте сервісну прив’язку `IRON_GEMINI` до цього Worker. Для внутрішнього тесту оператора задайте `IRON_AI_GEMINI_TRIAL=1`, `IRON_AI_GEMINI_DAILY_LIMIT` від 1 до 100 і чинний `IRON_ADMIN_USER_ID`. Встановіть ліміт нижче доступної квоти проєкту. Лічильник Gemini має рухоме вікно 24 години; лічильник Workers AI використовує 00:00 UTC. Ліміт GEMINI є обмеженням застосунку, а не керуванням Cloud Billing. Резервний `AI` і `IRON_AI_DAILY_LIMIT` зберігають попередню роль.
5. На тестовому акаунті перевірте обидва режими у чотирьох мовах. Окремо перевірте відмову Gemini, резерв Workers AI і поведінку при вичерпанні квоти. Перевірте фактичний лічильник у AI Studio. Локальні тести використовують керовані відповіді провайдерів; боєві квоти й мережевий доступ ще не підтверджено.

### Межі використання IRON AI

- Gemini Flash-Lite підтримує структурований вихід. Провайдер отримує лише мову, фіксовані варіанти з публічного каталогу або назви метрик. Шлюз зберігає фактичні тренування, підрахунки, ідентифікатори, приватні нотатки та назви призначень у IRON FORCE. У режимі тренера модель може вибрати акцент, а фактичний звіт формує сервер.
- Безкоштовні умови Gemini допускають обробку вводу та виходу для поліпшення сервісів і ручний перегляд. Вони також обмежують доступ застосунків в ЄЕЗ, Швейцарії й Великій Британії платними сервісами та забороняють застосунки, орієнтовані на осіб до 18 років або ймовірно доступні їм. За поточних глобальних вимог і заборони платних тарифів Gemini доступний тільки у внутрішньому контрольованому тесті. [Умови Gemini API](https://ai.google.dev/gemini-api/terms)
- Workers AI Free має до 10 000 Neurons на день. За відсутності доступного провайдера IRON FORCE застосовує серверні правила. Формат V6 для `POST /api/v1/training/guidance` і назви режимів збережені. [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Офлайн Qwen має виконуватися на Android і повертати спільний обмежений формат. Без мережі Android не викликає сервер або хмарні моделі. Підключення Qwen до фактичної Android-збірки має окремо завершити Android Codex.

### Постійна авторизація пошти

Після контрольного прогону відкрийте **Google Auth Platform → Audience → Publish app** у чинному проєкті й дотримайтеся вимог Google до sensitive scope `gmail.send`. Перевірте **Verification Center**. Google може вимагати підтвердження бренду або дозволу залежно від стану застосунку та його використання. Створення іншого проєкту, підключення тарифу чи ширшого доступу до Gmail для цього не потрібні.

Після переходу в **In production** повторіть offline-згоду власника скриньки через той самий OAuth-клієнт. Збережіть новоотриманий refresh token у `GMAIL_REFRESH_TOKEN`, а потім окремо перевірте авторизацію Worker та обидві транзакційні доставки. Коли refresh token відхилено, хмарний Worker має позначати пошту недоступною. Застосунок перевіряє цей стан через `/api/v1/ready`; перевірка доставки виконується окремим тестом. [OAuth state overview](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview) · [Строк дії токенів](https://developers.google.com/identity/protocols/oauth2#expiration)

Пакет для перевірки OAuth Branding і `gmail.send` зібрано в [GOOGLE_OAUTH_VERIFICATION.md](GOOGLE_OAUTH_VERIFICATION.md). Докази й відкриті перевірки поштової доставки зібрано в [MAIL_DELIVERABILITY.md](MAIL_DELIVERABILITY.md).

## Приймання Google 7 грудня 2026

У чинному проєкті **IRON FORCE** створено окремий клієнт **IRON FORCE WEB Acceptance** типу Web application. Для браузера дозволено точний origin `https://iron-force-web-acceptance.cheh2021-oleg.workers.dev`. Однаковий публічний Client ID встановлено у WEB і приватному Identity Worker. Значення client secret із цього клієнта для Google Identity Services не використовувалося. [Клієнти IRON FORCE](https://console.cloud.google.com/auth/clients?project=gen-lang-client-0257272526)

Авторизований користувач прив’язав Google у налаштуваннях підтвердженого акаунта. Google показав згоду на ім’я, фотографію профілю та електронну адресу. Після виходу повторний вхід через Google відкрив той самий профіль. Поштовий `gmail.send` підтверджено окремо службовою скринькою. [Приймання Gmail](MAIL_DELIVERABILITY.md#приймання-ізольованого-кандидата-7-грудня-2026)
