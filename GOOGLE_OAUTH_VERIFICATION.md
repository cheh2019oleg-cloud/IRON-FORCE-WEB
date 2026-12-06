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

## In production і підтверджений бренд · 6 грудня 2026

Audience фактично показує **External / In production**. Google перевірив і опублікував Branding. У Verification Center доступна форма **Prepare for verification**. Для `gmail.send` Google вимагає зберегти обґрунтування і посилання на демонстрацію в YouTube. Обґрунтування внесено у форму, але Save недоступна, поки немає відео. Заявку ще не подано. У Clients на момент огляду був лише один Web application клієнт **IRON FORCE Gmail Service**.

## Запис для Verification Center

Відкриті вкладки використовуємо в такому порядку. Мова сторінки згоди й тексту у відео — англійська. Усі контакти та дані в демонстрації мають належати операторові або тестовому акаунту.

| Сцена | Що показати | English narration |
| --- | --- | --- |
| 1 · IRON FORCE | [Головна бренду](https://ironforce.broadsai.pp.ua/) і посилання на Privacy Policy. | “IRON FORCE is a web platform for athletes and coaches. This video demonstrates account email on our staging site.” |
| 2 · Початок OAuth | [OAuth Playground](https://developers.google.com/oauthplayground/) з налаштованим клієнтом IRON FORCE Gmail Service. Показати єдиний запитаний scope `https://www.googleapis.com/auth/gmail.send`. Публічний OAuth client ID можна показати окремо на картці з назвою клієнта. Закрийте налаштування Playground, перш ніж записувати. | “The operator authorizes the IRON FORCE mail service from our controlled Gmail mailbox. This setup is for the mail service only.” |
| 3 · Згода | Показати повний екран згоди англійською, назву IRON FORCE, обліковий запис службової скриньки та дозвіл надсилання. Якщо Google показує повідомлення про неперевірений дозвіл, воно є частиною реального потоку. Власник скриньки підтверджує згоду. Запис екрана Google зупинити до відображення результату перенаправлення. | “This is the operator-controlled mailbox. The requested Gmail permission is ‘Send email on your behalf’. Ordinary IRON FORCE users never grant Gmail access.” |
| 4 · Реєстрація | [Staging](https://iron-force-staging-20261205-sprint.cheh2021-oleg.workers.dev/) англійською. Обрати **Join now**, ввести ім’я тестового спортсмена й нову plus-адресу контрольної скриньки. Введення пароля поза кадром. Показати очікування підтвердження та доставлений лист у контрольній скриньці. Перехід за посиланням виконати поза кадром. Показати підтвердження та вхід. | “A new athlete registers with an email address and password. The server calls Gmail API to send a verification email. The user confirms the address with a single-use link.” |
| 5 · Відновлення | Вийти, відкрити **Sign in → Forgot password**, зробити запит для тієї самої адреси. Показати доставлений лист. Відкрити посилання та змінити пароль поза кадром, відтак показати успішний вхід. | “The user requests a password reset. The server uses the same Gmail permission to send a second transactional message. The reset link is single-use, and a successful reset ends previous sessions.” |
| 6 · Межі доступу | Тестовий кабінет і чистий фінальний титр. | “The server sends these two account messages on behalf of the service mailbox. Gmail API is used for sending only. IRON FORCE does not read, search or modify the mailbox.” |

Знімати окремими фрагментами. Не знімати поля з client secret, паролями, 2SV, вкладку Playground після повернення Google, адресний рядок після OAuth redirect або перехід за посиланням із листа. У Gmail показати лише тему, відправника та безпечний фрагмент листа. Приховати URL, попередній перегляд посилання, інші листи й сповіщення. Перед завантаженням переглянути фінальний файл і перевірити, що секретні поля відсутні також у стоп-кадрах і субтитрах.

**Після запису.** У YouTube Studio вибрати **Create → Upload videos → Visibility → Unlisted → Save**. Перевірити відтворення за посиланням у вікні без входу. Посилання вставити у Verification Center → Prepare for verification → Data access → YouTube link. Зберегти обґрунтування, повернутися до підсумку й подати матеріали. Перевірити статус після подання. Формат Unlisted дозволяє Google переглянути відео за посиланням без входу.

**Після згоди.** Поза записом виконати обмін коду в Playground з власним клієнтом. Новий refresh token зберегти лише як секрет окремого поштового Worker. З цього Worker перевірити обмін токена та фактичне надсилання через Gmail API, а в ізольованому WEB повторити реєстрацію і відновлення. Записати лише HTTP-статуси, фактичний дозвіл і папку доставки. Токен передавати безпосередньо в захищені налаштування, без проміжних файлів, чату чи журналів. Чинний поштовий Worker перемикати лише після приймання заміни.

**Контрольний прогін.** Після перемикання Audience попередня staging-прив’язка повернула ready. Обидва листи повторно доставлено до контрольної Gmail-скриньки. Gmail позначив обидва як Spam. Підтвердження й скидання спрацювали одноразово. Скидання відкликало попередню WEB-сесію й старий пароль. Вхід новим паролем підтверджено, тестовий акаунт видалено. Це приймання чинного транспорту, а не нового refresh token або запис відео.

[Вимоги Google до відео](https://support.google.com/cloud/answer/13804565?hl=en) · [Вимоги Google до Data Access](https://support.google.com/cloud/answer/15549135?hl=en) · [Видимість відео YouTube](https://support.google.com/youtube/answer/157177?hl=en)

## Подано власником · 6 грудня 2026

За повідомленням власника Google прийняв заявку `gmail.send` і показав **Under review**. Бренд перевірено. Audience — **In production**. [Демонстраційне відео з поданої заявки](https://youtu.be/mme1ZJ_c3hQ)

Статус перевірки дозволу й поточна працездатність refresh token перевіряються окремо. У спільному сеансі Playground новий токен ще не підтверджено. Staging readiness підтверджує чинну поштову прив’язку. Вона не засвідчує, що Worker уже використовує нову згоду. Повторне подання та зміни OAuth-клієнта під час розгляду не потрібні без запиту Google.
