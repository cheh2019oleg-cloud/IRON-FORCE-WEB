import { JuniorLegalNotice, type JuniorReact } from "./junior.js";

interface InformationPageProps {
  react: JuniorReact;
  path: string;
  label: (key: string) => string;
  locale: string;
  openSupport: () => void;
}

const pages: Record<string, { title: string; paragraphs: readonly string[] }> = {
  "/help": { title: "helpCenter", paragraphs: ["helpUsage", "helpSupport"] },
  "/privacy": { title: "privacy", paragraphs: ["privacyPublic", "privacyControl"] },
  "/terms": { title: "termsRelease", paragraphs: ["termsPublic", "helpSupport"] },
  "/community-rules": { title: "communityRules", paragraphs: ["rulesRespect", "rulesData"] },
};

const google = {
  uk: [
    "Використання сервісів Google",
    "За вашим вибором Google Sign-In передає IRON FORCE ідентифікатор Google та підтверджену електронну адресу для прив’язки та входу. Налаштування прив’язки не дає IRON FORCE доступу до вашої поштової скриньки.",
    "Gmail API надсилає листи підтвердження і відновлення доступу від службової скриньки. Сервісу передаються адреса отримувача та вміст листа з одноразовим посиланням. Дозвіл Gmail надає оператор службової скриньки.",
    "Використання й передача інформації, отриманої від Google API, відповідають Політиці Google щодо даних користувачів сервісів API, зокрема вимогам Limited Use.",
  ],
  en: [
    "Use of Google services",
    "When you choose Google Sign-In, Google shares your account identifier and verified email address with IRON FORCE to link your account and sign you in. Linking an account does not give IRON FORCE access to your mailbox.",
    "Gmail API sends verification and recovery messages from the service mailbox. It receives the recipient address and the message containing the one-time link. The service mailbox operator grants Gmail permission.",
    "The use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.",
  ],
  ru: [
    "Использование сервисов Google",
    "При входе через Google сервис передаёт IRON FORCE идентификатор аккаунта и подтверждённый адрес для привязки и входа. Привязка не предоставляет IRON FORCE доступ к вашему почтовому ящику.",
    "Gmail API отправляет письма подтверждения и восстановления с сервисного адреса. Сервис получает адрес получателя и содержание письма с одноразовой ссылкой. Доступ Gmail разрешает оператор сервисного ящика.",
    "Использование и передача информации, полученной из Google API, соответствуют политике Google в отношении пользовательских данных сервисов API, включая требования Limited Use.",
  ],
  "zh-Hant": [
    "使用 Google 服務",
    "如果你選擇使用 Google 登入，Google 會將帳戶識別碼與已驗證的電子郵件地址提供給 IRON FORCE，以便連結帳戶及登入。連結帳戶不會授予 IRON FORCE 存取你的信箱的權限。",
    "Gmail API 會從服務信箱寄出驗證及復原郵件，並取得收件地址及含有一次性連結的郵件內容。Gmail 授權由服務信箱管理者提供。",
    "從 Google API 取得的資訊，其使用與傳輸遵循 Google API 服務使用者資料政策，包括有限使用規定。",
  ],
} as const;

const releaseCopy = {
  uk: {
    terms: "Захищайте пароль і активні сесії. Ведіть власні записи та публікуйте лише матеріали, якими маєте право ділитися. Вправи й підказки IRON AI допомагають організувати тренування і не замінюють медичної консультації.",
    privacy: "За згодою спортсмена тренер кімнати бачить кількість і тривалість виконаних призначень. Згоду можна відкликати в кімнаті. Cloudflare Workers AI отримує дозволені варіанти добору вправ чи акценту звіту. Журнал тренувань і ідентифікатори акаунтів залишаються в IRON FORCE.",
  },
  en: {
    terms: "Keep your password and active sessions secure. Log your own records and share only material you have permission to share. Exercises and IRON AI guidance help organize training and do not replace medical advice.",
    privacy: "With the athlete’s consent, a room coach can see the number and duration of completed assignments. The athlete can withdraw consent in the room. Cloudflare Workers AI receives allowed exercise or report options. Training records and account identifiers stay within IRON FORCE.",
  },
  ru: {
    terms: "Защищайте пароль и активные сеансы. Ведите собственные записи и публикуйте только материалы, которыми вы вправе делиться. Упражнения и подсказки IRON AI помогают организовать тренировки и не заменяют медицинскую консультацию.",
    privacy: "С согласия спортсмена тренер комнаты видит количество и длительность выполненных заданий. Согласие можно отозвать в комнате. Cloudflare Workers AI получает допустимые варианты упражнений или акцентов отчёта. Журнал тренировок и идентификаторы аккаунтов остаются в IRON FORCE.",
  },
  "zh-Hant": {
    terms: "請保護密碼和有效的登入工作階段。請記錄自己的資料，且只分享有權分享的內容。練習和 IRON AI 建議用於安排訓練，不能取代醫療諮詢。",
    privacy: "經運動員同意後，房間教練可查看已完成指定課表的次數與時間。運動員可在房間內撤回同意。Cloudflare Workers AI 接收可選的動作或報告重點。訓練記錄及帳戶識別碼保留在 IRON FORCE。",
  },
} as const;

export function InformationPage({ react, path, label, locale, openSupport }: InformationPageProps) {
  const el = react.createElement;
  const page = Object.hasOwn(pages, path) ? pages[path] : undefined;
  const disclosure = Object.hasOwn(google, locale) ? google[locale as keyof typeof google] : google.uk;
  const production = document.documentElement.dataset.ironRelease === "production";
  const release = Object.hasOwn(releaseCopy, locale) ? releaseCopy[locale as keyof typeof releaseCopy] : releaseCopy.uk;
  const contact = "contact@broadsai.pp.ua";

  return el("article", { className: "max dashboard" },
    el("h1", null, label(page?.title ?? "pageMissing")),
    ...((page?.paragraphs ?? []).map((key) =>
      el("p", { className: "help-text", key }, production && key === "termsPublic" ? release.terms : label(key)),
    )),
    path === "/privacy" && el("section", { "aria-labelledby": "google-data-heading" },
      el("h2", { id: "google-data-heading" }, disclosure[0]),
      ...disclosure.slice(1).map((paragraph) => el("p", { className: "help-text", key: paragraph }, paragraph)),
      el("p", { className: "help-text" },
        el("a", { href: "https://developers.google.com/terms/api-services-user-data-policy" }, "Google API Services User Data Policy"),
      ),
    ),
    production && path === "/privacy" && el("p", { className: "help-text" }, release.privacy),
    production && ["/privacy", "/terms", "/help"].includes(path) &&
      el("p", null, el("a", { href: "mailto:" + contact }, contact)),
    el(JuniorLegalNotice, { react, path, locale }),
    page
      ? el("button", { className: "button primary", onClick: openSupport }, label("support"))
      : el("a", { className: "button secondary", href: "/" }, label("home")),
  );
}
