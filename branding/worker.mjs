const origin = "https://ironforce.broadsai.pp.ua";
const support = "contact@broadsai.pp.ua";
const links = [["/", "Головна"], ["/privacy", "Конфіденційність"], ["/terms", "Умови"], ["/contact", "Контакти"]];
const navigation = links.map(([url, label]) => `<a href="${url}">${label}</a>`).join("");
const contact = `<a href="mailto:${support}">${support}</a>`;

const pages = {
  "/": {
    title: "IRON FORCE",
    description: "Спортивна платформа для спортсменів і тренерів.",
    body: `<section class="hero"><div><p class="kicker">SPORT. ECO. FUTURE.</p><h1>IRON FORCE</h1><p class="summary">Спортивна платформа для спортсменів і тренерів. У тестовій версії можна вести журнал тренувань і харчування, користуватися каталогом вправ та працювати з тренером.</p><p>Триває приймання сервісу перед публічним запуском. На цій сторінці доступні інформація про проєкт, політики та контакти.</p><a href="/contact">Зв’язатися з IRON FORCE</a></div><img src="/hero.webp" alt="Спортивне тренування IRON FORCE" width="800" height="600"></section>`,
  },
  "/privacy": {
    title: "Політика конфіденційності",
    description: "Як IRON FORCE обробляє дані акаунта, тренувань та інтеграцій Google.",
    body: `<article><h1>Політика конфіденційності</h1><p>Діє для інформаційних сторінок та функцій IRON FORCE, описаних нижче. Запити щодо даних приймаємо за адресою ${contact}.</p>
<section><h2>Сайт і акаунт</h2><p>На інформаційних сторінках немає реєстрації чи аналітичних трекерів платформи. Хостинг може обробляти технічні дані запиту для доставки сторінок і безпеки.</p><p>У застосунку під час реєстрації обробляємо ім’я, email, роль і хеш пароля. Використовуємо їх для акаунта, авторизації, відновлення доступу та захисту від зловживань. Вебсесія використовує cookie, мобільний доступ — токени. Токени сесій та одноразових посилань на сервері зберігаються у вигляді хешів.</p></section>
<section><h2>Тренування і спільнота</h2><p>Зберігаємо дані, які ви додаєте до тренувань, харчування, планів, звичок, кімнат і звернень у підтримку. Видимість залежить від функції, участі в кімнаті та ваших налаштувань. Тренерський перегляд прогресу в кімнаті спирається на надану спортсменом згоду. Публікації, які ви розміщуєте у спільноті, можуть бути видимі іншим її учасникам.</p></section>
<section><h2>Google Sign-In і службова пошта</h2><p>Якщо Google Sign-In увімкнено і ви обираєте цей спосіб входу, ми використовуємо ідентифікатор Google та адресу для прив’язки й входу. У звичайного користувача IRON FORCE не запитує доступ до Gmail.</p><p>Gmail API надсилає запитані листи підтвердження та відновлення від службової скриньки. Дозвіл <code>gmail.send</code> надає її оператор. Gmail отримує адресу одержувача та зміст листа з одноразовим посиланням. Служба не читає і не редагує пошту через це API.</p><p>Використання й передача інформації, отриманої від Google API, відповідають <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, зокрема вимогам Limited Use.</p></section>
<section><h2>IRON AI</h2><p>Сервер формує рекомендації або звіт із правил платформи й наявного журналу тренувань. Якщо ввімкнено хмарну модель, склад запиту залежить від режиму. Він може містити мову, коди вправ, мету, рівень підготовки, доступне обладнання або зведені показники активності, як-от кількість і тривалість тренувань за період. Фактичні записи тренувань, ідентифікатори акаунтів та приватні нотатки залишаються в IRON FORCE. Gemini обмежено внутрішнім контрольованим тестуванням.</p></section>
<section><h2>Керування даними</h2><p>У налаштуваннях акаунта можна експортувати доступні персональні дані й подати запит на видалення акаунта. Якщо доступ до акаунта втрачено або функції недостатньо для вашого запиту, зверніться до ${contact}.</p></section></article>`,
  },
  "/terms": {
    title: "Умови користування",
    description: "Умови доступу до IRON FORCE та правила безпечного використання.",
    body: `<article><h1>Умови користування</h1><p>IRON FORCE допомагає організувати тренування, вести журнал і користуватися функціями спортсмена, тренера та спільноти. Тестова версія може мати обмежену доступність.</p>
<section><h2>Акаунт і доступ</h2><p>Вказуйте адресу, до якої маєте доступ, і захищайте пароль та активні сесії. Підтвердження реєстрації та скидання пароля використовують одноразові посилання. Про підозрілий доступ повідомте підтримку.</p></section>
<section><h2>Вправи та IRON AI</h2><p>Каталоги, плани та підказки призначені для організації тренувань. Вони не є медичною консультацією чи діагнозом. Враховуйте власну підготовку, самопочуття та рекомендації кваліфікованого фахівця. Якщо вправа спричиняє біль або погіршення самопочуття, припиніть її.</p></section>
<section><h2>Спільнота</h2><p>Публікуйте лише матеріали, якими маєте право ділитися. Не розміщуйте чужі приватні дані без дозволу, не переслідуйте інших учасників і не втручайтеся в роботу сервісу. Про проблеми можна повідомити через доступні засоби скарг або підтримку.</p></section>
<section><h2>Зворотний зв’язок</h2><p>З питань доступу, контенту та умов пишіть на ${contact}. Про обробку даних дивіться <a href="/privacy">політику конфіденційності</a>.</p></section></article>`,
  },
  "/contact": {
    title: "Контакти",
    description: "Підтримка IRON FORCE та запити щодо персональних даних.",
    body: `<article><h1>Контакти</h1><p>Підтримка IRON FORCE — ${contact}.</p><p>Пишіть щодо акаунта, відновлення доступу, тренувальних функцій або персональних даних. Укажіть, якою функцією ви користувалися і що сталося. Не надсилайте паролі, токени чи одноразові посилання.</p><p><a href="/privacy">Політика конфіденційності</a> · <a href="/terms">Умови користування</a></p></article>`,
  },
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    if (["/hero.webp", "/mark.svg", "/site.css"].includes(pathname)) return env.ASSETS.fetch(request);
    if (!Object.hasOwn(pages, pathname)) return new Response("Сторінку не знайдено", { status: 404 });
    const page = pages[pathname];
    const title = pathname === "/" ? page.title : `${page.title} | IRON FORCE`;
    const html = `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${page.description}"><title>${title}</title><link rel="canonical" href="${origin}${pathname}"><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/site.css"></head><body><header><div class="frame"><a class="logo" href="/"><img src="/mark.svg" alt="" width="32" height="32">IRON FORCE</a><nav aria-label="Головна навігація">${navigation}</nav></div></header><main class="frame">${page.body}</main><footer><div class="frame"><span>IRON FORCE</span><nav aria-label="Інформація">${navigation}</nav></div></footer></body></html>`;
    return new Response(request.method === "HEAD" ? null : html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "Content-Security-Policy": "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};
