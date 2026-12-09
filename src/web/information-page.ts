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
    terms: "Використовуючи IRON FORCE, захищайте пароль і активні сесії, ведіть власні записи та публікуйте лише матеріали, якими маєте право ділитися. Вправи, аналітика й підказки IRON AI мають інформативний характер і не замінюють медичну консультацію, діагностику чи нагляд лікаря або кваліфікованого тренера. Навантаження обирайте відповідно до стану здоров’я. Нелегальні, образливі, небезпечні матеріали та порушення прав інших користувачів заборонені.",
    privacy: "IRON FORCE обробляє дані акаунта, сесій, тренувань, харчування, звичок, спільноти та звернень службі підтримки для входу, роботи функцій і захисту сервісу. За згодою тренер бачить допустимі підсумки призначень; згоду можна відкликати в кімнаті. Дані можна експортувати або видалити в налаштуваннях. Технічні резервні копії мають окремий строк зберігання. Контакт підтримки: contact@broadsai.pp.ua.",
  },
  en: {
    terms: "By using IRON FORCE, protect your password and active sessions, log only your own records, and share only material you are permitted to share. Exercises, analytics and IRON AI guidance are informational and do not replace medical advice, diagnosis or supervision by a doctor or qualified coach. Choose training according to your health. Illegal, abusive, dangerous content and violations of other users’ rights are prohibited.",
    privacy: "IRON FORCE processes account, session, workout, nutrition, habit, community and support-request data for sign-in, service features and security. With consent, a coach may see permitted assignment summaries, and consent may be withdrawn in the room. You can export or delete your data in settings. Operator backups have separate retention periods. Support: contact@broadsai.pp.ua.",
  },
  ru: {
    terms: "Используя IRON FORCE, защищайте пароль и активные сеансы, ведите собственные записи и публикуйте только материалы, которыми вправе делиться. Упражнения, аналитика и подсказки IRON AI имеют справочный характер и не заменяют медицинскую консультацию, диагностику или сопровождение врача или квалифицированного тренера. Выбирайте нагрузку по состоянию здоровья. Нелегальные, оскорбительные, опасные материалы и нарушение прав других пользователей запрещены.",
    privacy: "IRON FORCE обрабатывает данные аккаунта, сеансов, тренировок, питания, привычек, сообщества и обращений в поддержку для входа, работы функций и защиты сервиса. С согласия тренер может видеть разрешённые итоги заданий; согласие можно отозвать в комнате. Данные можно экспортировать или удалить в настройках. Резервные копии оператора имеют отдельный срок хранения. Поддержка: contact@broadsai.pp.ua.",
  },
  "zh-Hant": {
    terms: "使用 IRON FORCE 時，請保護密碼及有效登入工作階段，只記錄自己的資料並分享有權分享的內容。練習、分析及 IRON AI 建議僅供參考，不能取代醫療諮詢、診斷或醫師／合格教練的督導。請依健康狀況選擇負荷。禁止非法、辱罵、危險內容及侵犯其他使用者權益的行為。",
    privacy: "IRON FORCE 處理帳戶、工作階段、訓練、飲食、習慣、社群及支援請求資料，以提供登入、服務功能及安全防護。經運動員同意，教練可查看允許的課表摘要，並可在房間內撤回同意。你可在設定中匯出或刪除資料；營運者備份另有保存期限。支援：contact@broadsai.pp.ua。",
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
