const copy = {
  uk: {
    verify: ["Підтвердьте електронну адресу", "Хтось указав цю адресу під час реєстрації в IRON FORCE.", "Підтвердьте адресу за посиланням. Воно діє 24 години."],
    reset: ["Скиньте пароль", "Ми отримали запит на скидання пароля вашого акаунта IRON FORCE.", "Встановіть новий пароль за посиланням. Воно діє 20 хвилин."],
    ignore: "Якщо ви не надсилали цей запит, проігноруйте лист. Для зв’язку з підтримкою дайте відповідь на цей лист.",
    site: "Адреса сайту для цього запиту",
  },
  en: {
    verify: ["Verify your email", "Someone entered this address when registering for IRON FORCE.", "Use the link to confirm the address. It expires in 24 hours."],
    reset: ["Reset your password", "We received a request to reset the password for your IRON FORCE account.", "Use the link to set a new password. It expires in 20 minutes."],
    ignore: "If you did not make this request, ignore this email. Reply to this message to contact support.",
    site: "Website for this request",
  },
  ru: {
    verify: ["Подтвердите адрес электронной почты", "Кто-то указал этот адрес при регистрации в IRON FORCE.", "Подтвердите адрес по ссылке. Она действует 24 часа."],
    reset: ["Сбросьте пароль", "Мы получили запрос на сброс пароля вашего аккаунта IRON FORCE.", "Установите новый пароль по ссылке. Она действует 20 минут."],
    ignore: "Если вы не отправляли запрос, проигнорируйте письмо. Чтобы связаться с поддержкой, ответьте на это письмо.",
    site: "Адрес сайта для этого запроса",
  },
  "zh-Hant": {
    verify: ["驗證電子郵件地址", "有人在註冊 IRON FORCE 時輸入了此電子郵件地址。", "請使用連結驗證地址。連結在 24 小時後失效。"],
    reset: ["重設密碼", "我們收到重設 IRON FORCE 帳戶密碼的要求。", "請使用連結設定新密碼。連結在 20 分鐘後失效。"],
    ignore: "如果您未提出此要求，請忽略此郵件。如需協助，請回覆此郵件。",
    site: "此要求使用的網站",
  },
};

export function accountMailLocale(header) {
  return (header ?? "").split(",", 10).map((item) => {
    const [tag, ...params] = item.toLowerCase().trim().split(";");
    const quality = params.find((param) => param.trim().startsWith("q="));
    const weight = quality === undefined ? 1 : Number(quality.trim().slice(2));
    const locale = /^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(tag) ? "zh-Hant" : tag.split("-")[0];
    return { locale, weight };
  }).filter(({ locale, weight }) => Object.hasOwn(copy, locale) && weight > 0 && weight <= 1)
    .sort((a, b) => b.weight - a.weight)[0]?.locale ?? "uk";
}

export function accountMailMessage(kind, locale, link) {
  const labels = copy[locale] ?? copy.uk;
  const [title, reason, timing] = labels[kind];
  const host = new URL(link).hostname;
  return {
    subject: `IRON FORCE · ${title}`,
    text: [reason, timing, link, `${labels.site}: ${host}`, labels.ignore, "IRON FORCE"].join("\n\n"),
  };
}
