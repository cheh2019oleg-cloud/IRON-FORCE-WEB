# IRON FORCE API INTEGRATION V6

Пакет для Android Codex. Знімок контракту Worker 9dad3c31-eaa1-48a2-ad43-8cd5afee84bf від 6 грудня 2026 року. REST-префікс залишається /api/v1, а версія протоколу журналу — 2.

- `openapi.json` містить 84 шляхи і 110 операцій. Позначка `x-iron-force-schema-status` вказує маршрути, які пройшли звірку з кодом, але потребують деталізації типів. Для них не слід генерувати стабільні моделі DTO без подальшої перевірки.
- `AUTH_AND_SYNC.md` описує чинні вимоги для Android і зміни після V2.
- Код Android створюється в окремій сесії Codex. Нативний APK у цьому сеансі не збирали.

Стан staging під час перевірки — health HTTP 200, ready HTTP 503 з configuration_required. Політика підтвердження email активна. Перевірки Android Bearer і Sync виконано на ізольованому Worker з локальним транспортом пошти.
