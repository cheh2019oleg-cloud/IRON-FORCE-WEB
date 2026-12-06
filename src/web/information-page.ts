import type { createElement } from "react";

interface InformationPageProps {
  react: { createElement: typeof createElement };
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

export function InformationPage({ react, path, label, locale, openSupport }: InformationPageProps) {
  const el = react.createElement;
  const page = Object.hasOwn(pages, path) ? pages[path] : undefined;
  const disclosure = Object.hasOwn(google, locale) ? google[locale as keyof typeof google] : google.uk;

  return el("article", { className: "max dashboard" },
    el("h1", null, label(page?.title ?? "pageMissing")),
    ...((page?.paragraphs ?? []).map((key) => el("p", { className: "help-text", key }, label(key)))),
    path === "/privacy" && el("section", { "aria-labelledby": "google-data-heading" },
      el("h2", { id: "google-data-heading" }, disclosure[0]),
      ...disclosure.slice(1).map((paragraph) => el("p", { className: "help-text", key: paragraph }, paragraph)),
      el("p", { className: "help-text" },
        el("a", { href: "https://developers.google.com/terms/api-services-user-data-policy" }, "Google API Services User Data Policy"),
      ),
    ),
    page
      ? el("button", { className: "button primary", onClick: openSupport }, label("support"))
      : el("a", { className: "button secondary", href: "/" }, label("home")),
  );
}
