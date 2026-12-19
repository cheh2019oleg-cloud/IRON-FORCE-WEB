import type { FormEvent } from "react";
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
    privacy: "IRON FORCE обробляє дані акаунта, сесій, тренувань, харчування, звичок, спільноти та звернень службі підтримки для входу, роботи функцій і захисту сервісу. За згодою тренер бачить допустимі підсумки призначень; згоду можна відкликати в кімнаті. Дані можна експортувати або остаточно й безповоротно видалити в налаштуваннях акаунта чи на сторінці /delete-account; видалення охоплює всі модулі платформи. Технічні резервні копії оператор зберігає не довше 30 днів, після чого видаляє їх; видалені акаунти після відновлення резервної копії повторно видаляються автоматично і не відновлюються в активній системі. Контакт підтримки: contact@broadsai.pp.ua.",
  },
  en: {
    terms: "By using IRON FORCE, protect your password and active sessions, log only your own records, and share only material you are permitted to share. Exercises, analytics and IRON AI guidance are informational and do not replace medical advice, diagnosis or supervision by a doctor or qualified coach. Choose training according to your health. Illegal, abusive, dangerous content and violations of other users’ rights are prohibited.",
    privacy: "IRON FORCE processes account, session, workout, nutrition, habit, community and support-request data for sign-in, service features and security. With consent, a coach may see permitted assignment summaries, and consent may be withdrawn in the room. You can export your data or permanently and irreversibly delete it in account settings or at /delete-account; deletion covers all platform modules. The operator keeps technical backups for no longer than 30 days and then deletes them; deleted accounts are automatically deleted again after a backup restore and never return to the active system. Support: contact@broadsai.pp.ua.",
  },
  ru: {
    terms: "Используя IRON FORCE, защищайте пароль и активные сеансы, ведите собственные записи и публикуйте только материалы, которыми вправе делиться. Упражнения, аналитика и подсказки IRON AI имеют справочный характер и не заменяют медицинскую консультацию, диагностику или сопровождение врача или квалифицированного тренера. Выбирайте нагрузку по состоянию здоровья. Нелегальные, оскорбительные, опасные материалы и нарушение прав других пользователей запрещены.",
    privacy: "IRON FORCE обрабатывает данные аккаунта, сеансов, тренировок, питания, привычек, сообщества и обращений в поддержку для входа, работы функций и защиты сервиса. С согласия тренер может видеть разрешённые итоги заданий; согласие можно отозвать в комнате. Данные можно экспортировать или окончательно и безвозвратно удалить в настройках аккаунта или на странице /delete-account; удаление охватывает все модули платформы. Технические резервные копии оператор хранит не дольше 30 дней, после чего удаляет их; удалённые аккаунты после восстановления резервной копии повторно удаляются автоматически и не восстанавливаются в активной системе. Поддержка: contact@broadsai.pp.ua.",
  },
  "zh-Hant": {
    terms: "使用 IRON FORCE 時，請保護密碼及有效登入工作階段，只記錄自己的資料並分享有權分享的內容。練習、分析及 IRON AI 建議僅供參考，不能取代醫療諮詢、診斷或醫師／合格教練的督導。請依健康狀況選擇負荷。禁止非法、辱罵、危險內容及侵犯其他使用者權益的行為。",
    privacy: "IRON FORCE 處理帳戶、工作階段、訓練、飲食、習慣、社群及支援請求資料，以提供登入、服務功能及安全防護。經運動員同意，教練可查看允許的課表摘要，並可在房間內撤回同意。你可在帳戶設定中匯出資料，或在帳戶設定及 /delete-account 頁面永久且不可復原地刪除資料；刪除範圍涵蓋平台所有模組。營運者技術備份最長保存 30 天，之後即刪除；備份還原後，已刪除帳戶會自動再次刪除，不會回到有效系統。支援：contact@broadsai.pp.ua。",
  },
} as const;

const deleteCopy = {
  uk: {
    title: "Видалення облікового запису",
    intro: [
      "Тут ви можете назавжди видалити свій обліковий запис IRON FORCE без Android-додатка. Спочатку увійдіть у свій акаунт: видалення лише за електронною адресою недоступне.",
      "Перед видаленням завантажте експорт своїх даних у налаштуваннях акаунта. Після підтвердження (пароль і слово ВИДАЛИТИ) будуть видалені профіль, тренування, програми, харчування, історія IRON AI, публікації, членство в командах та адміністративні дозволи. Дію неможливо скасувати, а старі токени та синхронізація одразу втратять доступ.",
      "Технічні резервні копії оператор зберігає не довше 30 днів. Після відновлення резервної копії видалені акаунти повторно видаляються автоматично.",
    ],
    signIn: "Увійти, щоб видалити акаунт",
    password: "Поточний пароль",
    word: "Слово підтвердження",
    wordValue: "ВИДАЛИТИ",
    warning: "Ви збираєтеся назавжди видалити свій обліковий запис IRON FORCE. Ваші персональні дані, тренувальна історія, програми та інші особисті матеріали будуть видалені. Цю дію неможливо скасувати",
    finalConfirm: "Остаточно видалити обліковий запис?",
    deleteForever: "Видалити акаунт назавжди",
    cancel: "Скасувати",
    done: "Обліковий запис видалено назавжди.",
    failed: "Не вдалося видалити акаунт. Перевірте пароль і слово підтвердження.",
    exportFirst: "Завантажити експорт моїх даних",
  },
  en: {
    title: "Delete your account",
    intro: [
      "Permanently delete your IRON FORCE account here without the Android app. Sign in first: deletion by email address alone is not possible.",
      "Download an export of your data in account settings before deleting. After confirmation (your password and the word DELETE), your profile, workouts, programs, nutrition, IRON AI history, posts, team memberships and administrative permissions are deleted. This cannot be undone, and old tokens and syncing lose access immediately.",
      "The operator keeps technical backups for no longer than 30 days. After a backup restore, deleted accounts are deleted again automatically.",
    ],
    signIn: "Sign in to delete your account",
    password: "Current password",
    word: "Confirmation word",
    wordValue: "DELETE",
    warning: "You are about to permanently delete your IRON FORCE account. Your personal data, training history, programs and other personal materials will be deleted. This action cannot be undone",
    finalConfirm: "Permanently delete the account?",
    deleteForever: "Delete account permanently",
    cancel: "Cancel",
    done: "Your account has been permanently deleted.",
    failed: "Could not delete the account. Check your password and confirmation word.",
    exportFirst: "Download export of my data",
  },
  ru: {
    title: "Удаление учётной записи",
    intro: [
      "Здесь вы можете навсегда удалить свою учётную запись IRON FORCE без Android-приложения. Сначала войдите в аккаунт: удаление только по адресу электронной почты недоступно.",
      "Перед удалением скачайте экспорт своих данных в настройках аккаунта. После подтверждения (пароль и слово УДАЛИТЬ) будут удалены профиль, тренировки, программы, питание, история IRON AI, публикации, членство в командах и административные разрешения. Действие невозможно отменить, а старые токены и синхронизация сразу потеряют доступ.",
      "Технические резервные копии оператор хранит не дольше 30 дней. После восстановления резервной копии удалённые аккаунты повторно удаляются автоматически.",
    ],
    signIn: "Войти, чтобы удалить аккаунт",
    password: "Текущий пароль",
    word: "Слово подтверждения",
    wordValue: "УДАЛИТЬ",
    warning: "Вы собираетесь навсегда удалить свою учётную запись IRON FORCE. Ваши персональные данные, тренировочная история, программы и другие личные материалы будут удалены. Это действие невозможно отменить",
    finalConfirm: "Окончательно удалить учётную запись?",
    deleteForever: "Удалить аккаунт навсегда",
    cancel: "Отменить",
    done: "Учётная запись удалена навсегда.",
    failed: "Не удалось удалить аккаунт. Проверьте пароль и слово подтверждения.",
    exportFirst: "Скачать экспорт моих данных",
  },
  "zh-Hant": {
    title: "刪除帳戶",
    intro: [
      "你無需安裝 Android 應用程式，即可在此永久刪除 IRON FORCE 帳戶。請先登入：無法僅憑電子郵件地址刪除帳戶。",
      "刪除前請先在帳戶設定中下載資料匯出。確認後（密碼與「刪除」一詞），系統將刪除個人資料、訓練紀錄、計畫、飲食、IRON AI 歷史、貼文、團隊成員資格及管理權限。此操作不可復原，舊權杖與同步將立即失效。",
      "營運者技術備份最長保存 30 天。備份還原後，已刪除帳戶會自動再次刪除。",
    ],
    signIn: "登入以刪除帳戶",
    password: "目前的密碼",
    word: "確認字詞",
    wordValue: "刪除",
    warning: "你即將永久刪除 IRON FORCE 帳戶。你的個人資料、訓練歷史、計畫及其他個人資料將被刪除。此操作無法復原",
    finalConfirm: "確定要永久刪除帳戶嗎？",
    deleteForever: "永久刪除帳號",
    cancel: "取消",
    done: "你的帳戶已永久刪除。",
    failed: "無法刪除帳戶。請檢查密碼與確認字詞。",
    exportFirst: "下載我的資料匯出",
  },
} as const;

type DeleteCopy = (typeof deleteCopy)[keyof typeof deleteCopy];

function DeleteAccountPanel({ react, copy, openSupport }: { react: JuniorReact; copy: DeleteCopy; openSupport: () => void }) {
  const el = react.createElement;
  const [accountEmail, setAccountEmail] = react.useState<string | null>(null);
  const [loaded, setLoaded] = react.useState(false);
  const [showForm, setShowForm] = react.useState(false);
  const [busy, setBusy] = react.useState(false);
  const [done, setDone] = react.useState(false);
  const [failed, setFailed] = react.useState(false);

  react.useEffect(() => {
    let alive = true;
    void fetch("/api/v1/me", { credentials: "same-origin", cache: "no-store" })
      .then((response) => response.json())
      .then((value) => { if (alive && typeof value?.account?.email === "string") setAccountEmail(value.account.email); })
      .catch(() => undefined)
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    if (!window.confirm(copy.finalConfirm)) return;
    setBusy(true); setFailed(false);
    try {
      const response = await fetch("/api/v1/account/delete", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirm }),
      });
      if (!response.ok) throw new Error("delete failed");
      setDone(true); setAccountEmail(null);
      try { localStorage.clear(); } catch { /* private mode */ }
    } catch { setFailed(true); } finally { setBusy(false); }
  }

  if (!loaded) return el("p", { className: "help-text", "aria-live": "polite" }, "…");
  if (done) return el("p", { className: "help-text", role: "status" }, copy.done);
  if (!accountEmail) return el("button", { className: "button primary", onClick: openSupport }, copy.signIn);
  return el("section", { className: "danger-zone", "aria-label": copy.title },
    el("p", { className: "help-text" }, accountEmail),
    el("div", { className: "functional-actions" },
      el("a", { className: "button secondary", href: "/api/v1/account/export" }, copy.exportFirst),
      el("button", { className: "button danger", type: "button", disabled: busy, onClick: () => setShowForm((value) => !value) }, copy.deleteForever),
    ),
    showForm && el("form", { className: "functional-fieldset", onSubmit: (event: FormEvent<HTMLFormElement>) => void submit(event) },
      el("p", null, copy.warning),
      el("label", null, copy.password, el("input", { name: "password", type: "password", autoComplete: "current-password", required: true, minLength: 12, maxLength: 128 })),
      el("label", null, copy.word + " (" + copy.wordValue + ")", el("input", { name: "confirm", required: true, autoComplete: "off", placeholder: copy.wordValue })),
      el("div", { className: "functional-actions" },
        el("button", { className: "button danger", type: "submit", disabled: busy }, copy.deleteForever),
        el("button", { className: "button secondary", type: "button", disabled: busy, onClick: () => setShowForm(false) }, copy.cancel),
      ),
      failed && el("p", { className: "error", role: "alert" }, copy.failed),
    ),
  );
}

export function InformationPage({ react, path, label, locale, openSupport }: InformationPageProps) {
  const el = react.createElement;
  const page = Object.hasOwn(pages, path) ? pages[path] : undefined;
  const disclosure = Object.hasOwn(google, locale) ? google[locale as keyof typeof google] : google.uk;
  const production = document.documentElement.dataset.ironRelease === "production";
  const release = Object.hasOwn(releaseCopy, locale) ? releaseCopy[locale as keyof typeof releaseCopy] : releaseCopy.uk;
  const isDeleteAccount = path === "/delete-account";
  const deleteText: DeleteCopy = Object.hasOwn(deleteCopy, locale) ? deleteCopy[locale as keyof typeof deleteCopy] : deleteCopy.uk;
  const contact = "contact@broadsai.pp.ua";

  return el("article", { className: "max dashboard" },
    el("h1", null, isDeleteAccount ? deleteText.title : label(page?.title ?? "pageMissing")),
    ...((page?.paragraphs ?? []).map((key) =>
      el("p", { className: "help-text", key }, production && key === "termsPublic" ? release.terms : label(key)),
    )),
    ...(isDeleteAccount ? deleteText.intro.map((paragraph) => el("p", { className: "help-text", key: paragraph }, paragraph)) : []),
    isDeleteAccount && el(DeleteAccountPanel, { react, copy: deleteText, openSupport }),
    path === "/privacy" && el("section", { "aria-labelledby": "google-data-heading" },
      el("h2", { id: "google-data-heading" }, disclosure[0]),
      ...disclosure.slice(1).map((paragraph) => el("p", { className: "help-text", key: paragraph }, paragraph)),
      el("p", { className: "help-text" },
        el("a", { href: "https://developers.google.com/terms/api-services-user-data-policy" }, "Google API Services User Data Policy"),
      ),
    ),
    production && path === "/privacy" && el("p", { className: "help-text" }, release.privacy),
    path === "/privacy" && el("p", null, el("a", { href: "/delete-account" }, "/delete-account")),
    production && ["/privacy", "/terms", "/help"].includes(path) &&
      el("p", null, el("a", { href: "mailto:" + contact }, contact)),
    el(JuniorLegalNotice, { react, path, locale }),
    page
      ? el("button", { className: "button primary", onClick: openSupport }, label("support"))
      : el("a", { className: "button secondary", href: "/" }, label("home")),
  );
}
