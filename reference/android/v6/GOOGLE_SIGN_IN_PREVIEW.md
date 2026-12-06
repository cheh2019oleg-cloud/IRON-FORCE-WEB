# Google Sign-In для Android Codex

Це доповнення описує маршрути наступного розгортання. Чинний staging і 84 шляхи / 110 операцій у `openapi.json` залишаються базовим контрактом V6. Доступність Google-входу потрібно окремо підтвердити перед його ввімкненням у клієнті.

Усі запити — HTTPS POST до `/api/v1/auth/google/mobile/{action}` із JSON. Для мобільних запитів не надсилайте Origin або cookie.

| Дія | Тіло | Результат |
| --- | --- | --- |
| challenge | `{"purpose":"login"}` або `{"purpose":"link"}` | `{"nonce":"…","expiresIn":300}`. Передайте nonce в Credential Manager. Для link потрібен чинний Bearer. |
| link | `{"nonce":"…","credential":"…","password":"…"}` | `{"ok":true}`. Потрібні підтверджений акаунт IRON FORCE і Bearer. Google-адреса має збігатися з підтвердженою адресою акаунта. |
| login | `{"nonce":"…","credential":"…","device":"…"}` | Та сама відповідь MobileLogin, що й у парольному вході V6. Сесія належить уже прив’язаному внутрішньому акаунту. |

Передавайте ID token Google у полі credential. Зберігайте наявний механізм Android Keystore та ротації refresh token. Код 400 `invalid_challenge` означає, що потрібно почати новий challenge; 401 `credentials` покриває також акаунт без прив’язки; 409 `identity_conflict` виникає, якщо акаунт або Google subject уже мають іншу прив’язку; 503 означає, що інтеграція недоступна. За відсутності Google або прив’язки доступний звичайний парольний вхід.

WEB використовує маршрути `/api/v1/auth/google/web/{action}`, точний Origin і чинні cookie. На login повертається `{"account":{…}}` із серверною session cookie. Ідентифікатор акаунта однаковий на WEB і Android.

З майбутнім WEB-розгортанням додається `GET /api/v1/auth/google/web/config` з `{"clientId":null}` або публічним WEB client ID. Це доповнення WEB і його не потрібно викликати з Android. Наявний набір 84/110 збережено. Поточний Android main на `17f0079` використовує `ua.ironforce.app`; для OAuth Android client потрібний SHA‑1 сертифіката фактично встановленої збірки.
