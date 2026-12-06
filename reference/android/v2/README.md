# IRON FORCE API INTEGRATION V2

Пакет для Android/Work від 5 грудня 2026 року. OpenAPI 3.1 містить лише реалізовані маршрути. Протокол журналу змін має версію 2. REST-префікс залишається `/api/v1`.

1. [ANDROID_START.md](ANDROID_START.md) — запуск і підключення прикладу.
2. [AUTH.md](AUTH.md) — Bearer для Android та cookie для WEB.
3. [SYNC.md](SYNC.md) — контракт журналу, ревізії, конфлікти, повтори й офлайн-черга.
4. [API_INVENTORY.md](API_INVENTORY.md) — реалізовані маршрути і межі модулів.
5. [DATABASE.md](DATABASE.md) — структури, [зведена схема](schema.sql), [міграції](migrations/).
6. [openapi.yaml](openapi.yaml) — схеми форматів і статусів.
7. [kotlin](kotlin/) — Keystore, клієнт, WorkManager та SQLite-реалізація локального кешу і черги.

Наявний Android-репозиторій Work відсутній у середовищі WEB. Джерела призначені для інтеграції в Android-проєкт. Сервер перевірено інтеграційними тестами. Приклади Kotlin скомпільовано з Android API 35, Kotlin 2.1.21 і WorkManager 2.9.1. Повну збірку й запуск чинного APK не виконано. У пакеті немає облікових даних або дампів користувачів.
