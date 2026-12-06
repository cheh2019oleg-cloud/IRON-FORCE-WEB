# IRON FORCE API INTEGRATION V6

Пакет для Android Codex. Знімок контракту Worker 9dad3c31-eaa1-48a2-ad43-8cd5afee84bf від 6 грудня 2026 року. REST-префікс залишається /api/v1, а версія протоколу журналу — 2.

- `openapi.json` містить 84 шляхи і 110 операцій. Описано всі раніше позначені схеми відповідей. Шість відповідей із локального Worker перевіряються командою `npm run smoke:auth -- --contract` (потрібен Python-пакет jsonschema).
- `AUTH_AND_SYNC.md` описує чинні вимоги для Android і зміни після V2.
- Код Android створюється в окремій сесії Codex. Нативний APK у цьому сеансі не збирали.

Стан staging під час перевірки — health HTTP 200, ready HTTP 503 з configuration_required. Політика підтвердження email активна. Перевірки Android Bearer і Sync виконано на ізольованому Worker з локальним транспортом пошти.

Для IRON AI використовуйте той самий `POST /api/v1/training/guidance` для WEB та Android online. Провайдер і перехід на серверні правила визначаються Worker. Запити й відповіді V6 та значення `engine` не змінено. Офлайн Qwen не потребує Gemini API key і під’єднується окремо в Android.
