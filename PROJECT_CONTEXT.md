# Контекст IRON FORCE

IRON FORCE — спортивна вебплатформа зі спільним серверним контрактом для Android. Дизайн IRON TITANIUM, чотири мови, дві теми, спільні акаунти й серверний протокол входять до генеральних вимог. Бренд використовує слоган SPORT. ECO. FUTURE.

Робочий сервер відновлювали за Cloudflare staging. Основний домен broadsai.pp.ua використовується попереднім сайтом BRO ADS AI. Mail routing до корпоративної скриньки має залишатися робочим. Власник повідомив, що окремого Git-репозиторію WEB раніше не було. Історичні контрольні commits із завдання можуть бути в недоступному локальному репозиторії попередньої сесії.

Робоча історія WEB і матеріали приймання зберігаються у приватному репозиторії [IRON-FORCE-WEB](https://github.com/cheh2019oleg-cloud/IRON-FORCE-WEB). Початкову відновлену збірку збережено у Git. Пріоритет релізу — WEB. Перевірки серверної сумісності Android залишаються частиною CI. Стан продукту дивіться в [CURRENT_STATUS.md](CURRENT_STATUS.md), стан OAuth і пошти — в [GOOGLE_OAUTH_VERIFICATION.md](GOOGLE_OAUTH_VERIFICATION.md).

FINAL STABILIZATION 1.0.0 (грудень 2026): точкові виправлення без нових модулів — timed-сети (`duration_sec`), дрібнозернисті права та per-admin TOTP в ADMIN CENTER, must-change-password gate, розділення кабінетних/legacy сесій; за уточненням власника №002 додано IRON VIDEO ROOM (метадані YouTube Unlisted у D1, nocookie-embed, ізоляція команд). IRON ANATOMY та голосовий супровід ZERO EQUIPMENT не відновлюються.
