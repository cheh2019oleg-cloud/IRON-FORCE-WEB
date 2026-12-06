# IRON FORCE · Google OAuth Production

## Межі цього дозволу

Для пошти використовуємо тільки `https://www.googleapis.com/auth/gmail.send`. Google відносить цей scope до **Sensitive**. Він дозволяє надсилати від імені уповноваженої службової скриньки. Клієнт входу просить OpenID, email і profile. Клієнти можуть мати окремі ідентифікатори, однак налаштування Branding, Audience та Data Access застосовуються на рівні Google Cloud-проєкту. Статус **In production** не замінює верифікацію. [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) · [OAuth app states](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview)

Цей Worker авторизується від імені реальної службової Gmail-скриньки. Виняток для суто service account без доступу до даних Google-акаунта до такої схеми не застосовується. Для публічного сервісу слід готувати стандартну перевірку sensitive scope. Вимога окремої оцінки безпеки з правил для Restricted scopes не випливає лише з використання `gmail.send`. [Sensitive scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)

## Матеріали для Console

- **Branding.** Назва IRON FORCE, чинні адреса підтримки й контакт розробника, публічна головна IRON FORCE. Політика конфіденційності має бути на тому самому домені та доступна з головної. React-маршрут `/privacy` містить підготовлене пояснення Google Sign-In, службової пошти й Limited Use. Публічна версія, яка пройде приймання, має відповідати фактичній поведінці сервісу та погодженому юридичному тексту. Поточна головна broadsai.pp.ua належить BRO ADS AI, тому її не слід подавати як уже опубліковану IRON FORCE.
- **Authorized domains.** Власник або редактор проєкту Google має перевірити право власності в Search Console на домени, що використовуються у брендингу, OAuth origins і production redirects. OAuth Playground був використаний для отримання тестового токена. Перед поданням звірте, які redirects Google просить підтвердити. Якщо потрібен callback, що належить IRON FORCE, додайте фактично розгорнуту і перевірену HTTPS-адресу перед новою згодою. Публічний Gmail Worker не має OAuth callback. Не видаляйте робочі тестові налаштування, поки не перевірено наступний шлях.
- **Data Access.** Подавайте лише фактичні scopes. Обґрунтування для Console англійською: “IRON FORCE uses gmail.send solely to send requested transactional verification and password recovery messages from the operator-authorized service mailbox. The application does not read or modify mailbox content. Users of IRON FORCE do not authorize Gmail access. Google Sign-In requests only basic identity data to link and sign in.”
- **Демонстрація.** В англомовному відео для перевірки показати початок OAuth, видиму назву застосунку, client ID у URL сторінки згоди, дозвіл gmail.send, запуск реєстрації і відновлення тестового акаунта та отримані листи. При спільній перевірці Sign-In також показати сам вхід. Використати тестові адреси. Ключі, токени, коди та вміст сторонніх листів не мають потрапляти у відео. Фактичне відео зі справжньою згодою готується після доступу до Console і погодження production URL.
- **Verification Center.** Перевірте стан Branding та Data Access. Після готовності публічних матеріалів і відео подайте застосунок за сценарієм Google. Для постійної доставки після переходу в In production потрібна повторна згода власника скриньки і перевірка нового refresh token на окремому стенді. Робочий staging токен замінюється лише після перевірки наступного.

[Перевірка бренду](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) · [Підготовка OAuth](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)

## Фактичний стан Google Cloud · 6 грудня 2026

- У Google Auth Platform проєкту IRON FORCE назву, email підтримки та контакт розробника заповнено. Поля Application home page, Application privacy policy link та Application terms of service link порожні, список Authorized domains порожній.
- Audience показує External і Testing. Google вимкнув Publish app до завершення Branding. Корпоративна скринька присутня серед тестових користувачів.
- Data Access містить gmail.send у Sensitive scopes. Restricted scopes відсутні. Verification Center показує, що в поточному режимі Testing перевірка не потрібна.
- Для наступного етапу потрібні погоджені публічні сторінки IRON FORCE на домені під контролем власника. Налаштування чинного OAuth і адресу production під час огляду не змінювали.

## Branding опубліковано для перевірки URL · 6 грудня 2026

Окремий Cloudflare Worker `iron-force-branding` обслуговує контрольований піддомен. Чинний корінь `broadsai.pp.ua` усе ще показує BRO ADS AI. Staging IRON FORCE продовжує відповідати `200 ready`. У новому Worker немає прив’язок до D1, Gmail або OAuth-секретів.

| Поле | Перевірене значення |
| --- | --- |
| Application home page | https://ironforce.broadsai.pp.ua/ |
| Application privacy policy link | https://ironforce.broadsai.pp.ua/privacy |
| Application terms of service link | https://ironforce.broadsai.pp.ua/terms |
| Контакти | https://ironforce.broadsai.pp.ua/contact |
| Authorized domains | `broadsai.pp.ua` |

Усі чотири URL перевірено без входу. Вони повертають HTTP 200 і мають взаємні посилання. Google Console підтвердив збереження трьох URL та домену. Кнопка **Publish app** стала доступною. Audience залишився **External / Testing**. Google Search Console підтвердила право власності на домен broadsai.pp.ua через DNS TXT 6 грудня 2026 року. Перехід OAuth в In production не перемикає сайт на корені домену.

Перед довготривалою експлуатацією потрібно погодити публічні тексти та пройти застосовну перевірку Sensitive scope через Verification Center, включно з реальним англомовним відео. Після Publish app виконати свіжу offline-згоду через той самий службовий акаунт, перевірити нову авторизацію на ізольованому стенді й повторити приймання обох листів перед заміною staging refresh token. Звичайний Google Sign-In використовує лише базові дані OpenID, email і profile.

## Остаточне погодження юридичних сторінок

Головна, політика, умови та контакти доступні за адресами вище. Звірено обмеження gmail.send, призначення службових листів, базові дозволи входу, дані облікового запису та журналу тренувань. У вихідному коді Branding уточнено опис полів, які фактично може отримувати Workers AI на staging, зокрема зведені показники активності тренера та параметри добору вправ спортсмена. Ця редакція підготовлена до погодження й ще не опублікована.

Для остаточного погодження власнику потрібно підтвердити оператора сервісу та контакт для запитів щодо персональних даних, а також фактичний порядок видалення і строки зберігання, включно з резервними копіями. У публічних текстах не встановлюємо строків чи гарантій без їх підтвердження.
