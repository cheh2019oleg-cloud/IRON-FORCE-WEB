# IRON FORCE WEB

Копія відновлення розгорнутого staging від 6 грудня 2026 року. У ній збережено чинний Worker, вебзбірку IRON TITANIUM, схему D1 та історичні матеріали Android.

```sh
npm ci
npm run db:local
npm run dev
```

Відкрийте `http://127.0.0.1:3000/`. Потрібен Node.js 22 або новіший. Ініціалізація схеми розрахована на порожню локальну базу. У другому терміналі можна запустити `npm run smoke` для перевірки HTTP. Тест `npm run smoke:auth` потребує Python 3 і сам створює окрему базу в пам’яті та перехоплює листи локально.

- `server/worker.mjs` містить код розгорнутого Worker з видимими межами початкових модулів.
- `public/` містить збережені байти вебзбірки. `reconstructed/web/` містить форматовані JS і CSS для читання.
- `database/schema.sql` створює актуальну порожню схему. Окремий JSON містить журнал застосування міграцій на staging.
- `reference/android/` містить історичні пакети та доступний для читання контракт V2.

Інструкції щодо походження, обмежень і продовження роботи наведено в [RECOVERY.md](RECOVERY.md).

## Наступний контрольний етап

`src/web/hero.ts` — перший відновлений React-компонент на TypeScript. Команда `npm run build:web` компілює його та оновлює PWA-кеш і контрольні суми. `npm run test:hero` перевіряє розмітку і два діалоги проти базового Git-коміту в Chromium. Якщо Chromium встановлено в іншому місці, задайте `CHROMIUM_PATH`. У клоні Git bundle є потрібний базовий коміт.

Міграції перевіряються через `python3 tools/check-migrations.py`, контракт Android V6 через `python3 tools/check-android-contract.py`, а Google-модулі через `npm run test:google`. Кроки налаштування описано в [GOOGLE_INTEGRATION.md](GOOGLE_INTEGRATION.md), приватне збереження — у [PUBLISH.md](PUBLISH.md).

Відновлений React footer міститься в `src/web/footer.ts`. Браузерний тест зіставляє банер, footer і діалоги з базовою збіркою на двох розмірах екрана в усіх чотирьох локалях і двох темах.
