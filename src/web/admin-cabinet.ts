import type { FormEvent, createElement, useEffect, useState } from "react";

type ReactApi = { createElement: typeof createElement; useEffect: typeof useEffect; useState: typeof useState };
type LocaleKey = "uk" | "en" | "ru" | "zh-Hant";
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface AdminCabinetProps { react: ReactApi; t: (key: string) => string; locale: string; api: Api; accountId: string | null; onLogin: () => void }

const L = (locale: string, values: Record<LocaleKey, string>) => values[(["uk", "en", "ru", "zh-Hant"].includes(locale) ? locale : "uk") as LocaleKey];
const tabsDef: { id: string; name: Record<LocaleKey, string> }[] = [
  { id: "dashboard", name: { uk: "Центр управління", en: "Control center", ru: "Центр управления", "zh-Hant": "管理中心" } },
  { id: "users", name: { uk: "Користувачі", en: "Users", ru: "Пользователи", "zh-Hant": "使用者" } },
  { id: "coaches", name: { uk: "Тренери", en: "Coaches", ru: "Тренеры", "zh-Hant": "教練" } },
  { id: "rooms", name: { uk: "IRON ROOM", en: "IRON ROOM", ru: "IRON ROOM", "zh-Hant": "IRON ROOM" } },
  { id: "junior", name: { uk: "IRON JUNIOR", en: "IRON JUNIOR", ru: "IRON JUNIOR", "zh-Hant": "IRON JUNIOR" } },
  { id: "moderation", name: { uk: "Модерація", en: "Moderation", ru: "Модерация", "zh-Hant": "審核" } },
  { id: "arena", name: { uk: "IRON ARENA", en: "IRON ARENA", ru: "IRON ARENA", "zh-Hant": "IRON ARENA" } },
  { id: "eco", name: { uk: "IRON ECO", en: "IRON ECO", ru: "IRON ECO", "zh-Hant": "IRON ECO" } },
  { id: "ai", name: { uk: "Управління IRON AI", en: "IRON AI control", ru: "Управление IRON AI", "zh-Hant": "IRON AI 管理" } },
  { id: "modules", name: { uk: "Управління модулями", en: "Module management", ru: "Управление модулями", "zh-Hant": "模組管理" } },
  { id: "catalogs", name: { uk: "Каталоги та контент", en: "Catalogs & content", ru: "Каталоги и контент", "zh-Hant": "目錄與內容" } },
  { id: "analytics", name: { uk: "Аналітика платформи", en: "Platform analytics", ru: "Аналитика платформы", "zh-Hant": "平台分析" } },
  { id: "infra", name: { uk: "Інфраструктура та ресурси", en: "Infrastructure & resources", ru: "Инфраструктура и ресурсы", "zh-Hant": "基礎設施與資源" } },
  { id: "mail", name: { uk: "Електронна пошта", en: "Email", ru: "Электронная почта", "zh-Hant": "電子郵件" } },
  { id: "security", name: { uk: "Безпека", en: "Security", ru: "Безопасность", "zh-Hant": "安全" } },
  { id: "audit", name: { uk: "Журнал аудиту", en: "Audit log", ru: "Журнал аудита", "zh-Hant": "稽核日誌" } },
  { id: "backups", name: { uk: "Резервні копії", en: "Backups", ru: "Резервные копии", "zh-Hant": "備份" } },
  { id: "settings", name: { uk: "Системні налаштування", en: "System settings", ru: "Системные настройки", "zh-Hant": "系統設定" } },
];

export function AdminCabinet({ react, t, locale, api, accountId, onLogin }: AdminCabinetProps) {
  const { createElement: el, useEffect, useState } = react;
  const [role, setRole] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [deniedAccess, setDeniedAccess] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [data, setData] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [range, setRange] = useState("month");
  const loc = (v: Record<LocaleKey, string>) => L(locale, v);
  const run = (action: () => Promise<void>) => { if (busy) return; setFailed(false); setBusy(true); void action().catch(() => setFailed(true)).finally(() => setBusy(false)); };

  useEffect(() => {
    if (!accountId) return;
    void api("admin/cabinet/access").then((r: any) => { setRole(r.role); setUnlocked(!!r.unlocked); }).catch(() => setDeniedAccess(true));
  }, [accountId]);

  const load = (section: string) => run(async () => {
    const paths: Record<string, string> = {
      dashboard: "admin/cabinet/dashboard", users: `admin/cabinet/users?page=1&q=${encodeURIComponent(userQuery)}`,
      coaches: "admin/cabinet/coaches", rooms: "admin/cabinet/rooms", junior: "admin/cabinet/junior/stats",
      moderation: "admin/cabinet/moderation/queue", arena: "admin/cabinet/arena", eco: "admin/cabinet/eco",
      ai: "admin/cabinet/ai", modules: "admin/cabinet/modules", catalogs: "admin/cabinet/catalogs",
      analytics: `admin/cabinet/analytics?range=${range}`, infra: "admin/cabinet/infra", mail: "admin/cabinet/mail",
      security: "admin/cabinet/security", audit: "admin/cabinet/audit?page=1", backups: "admin/cabinet/backups", settings: "admin/cabinet/settings",
    };
    setData(await api(paths[section]));
  });
  useEffect(() => { if (unlocked) load(tab); /* eslint-disable-next-line */ }, [unlocked, tab, range]);

  if (!accountId) {
    return el("div", { className: "module-dashboard admin-cabinet" },
      el("p", null, loc({ uk: "ADMIN CENTER доступний лише уповноваженим особам після входу.", en: "ADMIN CENTER is available only to authorized persons after sign-in.", ru: "ADMIN CENTER доступен только уполномоченным лицам после входа.", "zh-Hant": "ADMIN CENTER 僅限授權人員登入後使用。" })),
      el("button", { className: "button primary", onClick: onLogin }, t("join")));
  }
  if (deniedAccess) {
    return el("div", { className: "module-dashboard admin-cabinet" }, el("p", { role: "alert" }, loc({ uk: "Доступу до ADMIN CENTER немає. Зверніться до власника платформи.", en: "No access to ADMIN CENTER. Contact the platform owner.", ru: "Нет доступа к ADMIN CENTER. Обратитесь к владельцу платформы.", "zh-Hant": "無權存取 ADMIN CENTER，請聯絡平台擁有者。" })));
  }
  if (!unlocked) {
    return el("div", { className: "module-dashboard admin-cabinet" },
      el("p", null, loc({ uk: "Роль", en: "Role", ru: "Роль", "zh-Hant": "角色" }), ": ", role ?? "…"),
      form2(el("input", { type: "password", name: "password", required: true, autoComplete: "current-password" }),
        el("button", { className: "button primary", disabled: busy }, loc({ uk: "Підтвердити та відкрити центр", en: "Confirm and open center", ru: "Подтвердить и открыть центр", "zh-Hant": "確認並開啟中心" }))),
      failed && el("p", { role: "alert", className: "error" }, loc({ uk: "Не вдалося розблокувати.", en: "Unlock failed.", ru: "Не удалось разблокировать.", "zh-Hant": "解鎖失敗。" })));
  }

  function form2(...children: any[]) {
    return el("form", { className: "functional-fieldset", onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault(); const pw = String(new FormData(event.currentTarget).get("password") ?? "");
      run(async () => { await api("admin/cabinet/unlock-password", "POST", { password: pw }); setUnlocked(true); });
    } }, ...children);
  }
  const form = (handler: (data: FormData) => Promise<void>, key: string, ...children: any[]) =>
    el("form", { className: "functional-fieldset", key, onSubmit: (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const d = new FormData(event.currentTarget); run(async () => { await handler(d); load(tab); }); } }, ...children);
  const field = (label: string, name: string, type = "text", required = true) => el("label", { key: name }, label, el("input", { type, name, required }));
  const btn = (label: string, perform: () => Promise<void>) => el("button", { className: "button secondary", type: "button", disabled: busy, onClick: () => run(perform) }, label);
  const send = (label: string, key?: string) => el("button", { className: "button primary", key, disabled: busy }, label);
  const card = (title: string, ...children: any[]) => el("article", { className: "functional-card" }, el("h3", null, title), ...children);
  const num = (label: string, value: unknown) => el("p", null, label, ": ", value === null || value === undefined ? "—" : String(value));

  let body: any = null;
  if (tab === "dashboard" && data?.counts) {
    const c = data.counts;
    body = el("div", { className: "admin-grid" },
      card(loc({ uk: "Користувачі", en: "Users", ru: "Пользователи", "zh-Hant": "使用者" }), num("accounts", c.accounts), num(loc({ uk: "підтверджені", en: "verified", ru: "подтверждённые", "zh-Hant": "已驗證" }), c.verified), num(loc({ uk: "заблоковані", en: "suspended", ru: "заблокированные", "zh-Hant": "已停權" }), c.suspended)),
      card(loc({ uk: "Платформа", en: "Platform", ru: "Платформа", "zh-Hant": "平台" }), num(loc({ uk: "тренери", en: "coaches", ru: "тренеры", "zh-Hant": "教練" }), c.coaches), num("IRON ROOM", c.rooms), num("JUNIOR (" + loc({ uk: "агрегат", en: "aggregate", ru: "агрегат", "zh-Hant": "彙總" }) + ")", c.juniorProfiles), num(loc({ uk: "тренування", en: "workouts", ru: "тренировки", "zh-Hant": "訓練" }), c.workouts)),
      card("IRON ARENA / ECO", num(loc({ uk: "активні змагання", en: "active events", ru: "активные соревнования", "zh-Hant": "進行中賽事" }), c.arenaActive), num(loc({ uk: "еко-активності", en: "eco records", ru: "эко-активности", "zh-Hant": "環保紀錄" }), c.ecoRecords)),
      card(loc({ uk: "Модерація та підтримка", en: "Moderation & support", ru: "Модерация и поддержка", "zh-Hant": "審核與支援" }), num(loc({ uk: "відкриті кейси", en: "open cases", ru: "открытые кейсы", "zh-Hant": "開啟中案件" }), c.openCases), num(loc({ uk: "скарги постів/коментарів/SOCIAL", en: "post/comment/social reports", ru: "жалобы постов/комментариев/SOCIAL", "zh-Hant": "貼文／留言／SOCIAL 檢舉" }), `${c.openPostReports}/${c.openCommentReports}/${c.openSocialReports}`), num(loc({ uk: "звернення підтримки", en: "support requests", ru: "обращения поддержки", "zh-Hant": "支援請求" }), c.openSupport)),
      card("IRON AI", num("cloud", data.ai?.cloudConfigured ? "yes" : "no"), num(loc({ uk: "модель", en: "model", ru: "модель", "zh-Hant": "模型" }), data.ai?.model ?? "—"), num(loc({ uk: "викликів у вікні", en: "calls in window", ru: "вызовов в окне", "zh-Hant": "視窗內呼叫" }), data.ai?.callsInWindow)),
      card(loc({ uk: "Система", en: "System", ru: "Система", "zh-Hant": "系統" }), num("API", "ok"), num("D1", data.database), num(loc({ uk: "таблиць бази", en: "db tables", ru: "таблиц базы", "zh-Hant": "資料表" }), data.tables), num(loc({ uk: "пошта", en: "mail", ru: "почта", "zh-Hant": "郵件" }), data.mailConfigured ? "configured" : "—"), num(loc({ uk: "production-версія", en: "production version", ru: "production-версия", "zh-Hant": "正式版版本" }), "—")),
      el("p", { className: "help-text" }, loc({ uk: "Показники без фактичного джерела позначаються як недоступні.", en: "Metrics without a factual source are marked unavailable.", ru: "Показатели без фактического источника обозначены как недоступные.", "zh-Hant": "無實際來源的指標標示為不可用。" })));
  } else if (tab === "users" && data?.users) {
    body = el("div", null,
      form(async (d) => { setUserQuery(String(d.get("q") ?? "")); }, "search",
        field(loc({ uk: "Пошук (ім'я або пошта)", en: "Search (name or email)", ru: "Поиск (имя или почта)", "zh-Hant": "搜尋（姓名或郵件）" }), "q"),
        send(loc({ uk: "Шукати", en: "Search", ru: "Искать", "zh-Hant": "搜尋" }))),
      btn(loc({ uk: "Оновити", en: "Refresh", ru: "Обновить", "zh-Hant": "重新整理" }), async () => load("users")),
      ...data.users.map((u: any) => el("article", { className: "functional-card", key: u.id },
        el("h3", null, u.name), el("p", null, u.email, " · ", u.role, " · ", u.verified ? "verified" : "unverified", " · ", String(u.ageCategory), u.suspended ? " · suspended" : "", u.restricted ? " · restricted" : ""),
        form(async (d) => { await api(`admin/cabinet/users/${u.id}/suspend`, "POST", { reason: d.get("reason") }); }, `s-${u.id}`,
          field(loc({ uk: "Причина", en: "Reason", ru: "Причина", "zh-Hant": "原因" }), "reason"),
          send(loc({ uk: "Заблокувати", en: "Suspend", ru: "Заблокировать", "zh-Hant": "停權" }))),
        btn(loc({ uk: "Розблокувати", en: "Restore", ru: "Разблокировать", "zh-Hant": "解除停權" }), async () => { await api(`admin/cabinet/users/${u.id}/restore`, "POST", { reason: "" }); load("users"); }),
        btn(loc({ uk: "Відкликати сесії", en: "Revoke sessions", ru: "Отозвать сессии", "zh-Hant": "撤銷工作階段" }), async () => { await api(`admin/cabinet/users/${u.id}/revoke-sessions`, "POST", { reason: "" }); load("users"); }),
        form(async (d) => { await api(`admin/cabinet/users/${u.id}/warning`, "POST", { reason: d.get("reason") }); }, `w-${u.id}`,
          field(loc({ uk: "Попередження", en: "Warning", ru: "Предупреждение", "zh-Hant": "警告" }), "reason"),
          send(loc({ uk: "Видати попередження", en: "Issue warning", ru: "Выдать предупреждение", "zh-Hant": "發出警告" }))),
        form(async (d) => { await api(`admin/cabinet/users/${u.id}/restriction`, "POST", { reason: d.get("reason"), days: Number(d.get("days")) }); }, `r-${u.id}`,
          field(loc({ uk: "Причина обмеження", en: "Restriction reason", ru: "Причина ограничения", "zh-Hant": "限制原因" }), "reason"),
          field(loc({ uk: "Днів", en: "Days", ru: "Дней", "zh-Hant": "天數" }), "days", "number"),
          send(loc({ uk: "Тимчасово обмежити", en: "Restrict temporarily", ru: "Временно ограничить", "zh-Hant": "暫時限制" }))),
        btn(loc({ uk: "Зняти обмеження", en: "Remove restriction", ru: "Снять ограничение", "zh-Hant": "解除限制" }), async () => { await api(`admin/cabinet/users/${u.id}/unrestrict`, "POST", { reason: "" }); load("users"); }),
        btn(loc({ uk: "Історія дій", en: "Action history", ru: "История действий", "zh-Hant": "操作記錄" }), async () => { setData({ ...(await api("admin/cabinet/users") as any), users: data.users, lastHistory: (await api(`admin/cabinet/users/${u.id}/history`, "POST", {}) as any).history }); }))),
      data.lastHistory && el("div", null, el("h3", null, loc({ uk: "Остання історія вибраного", en: "Last selected history", ru: "Последняя история выбранного", "zh-Hant": "所選最新記錄" })), ...data.lastHistory.slice(0, 10).map((h: any, i: number) => el("p", { key: i }, h.action, " · ", new Date(h.createdAt).toISOString()))));
  } else if (tab === "coaches" && data?.coaches) {
    body = el("div", null, ...data.coaches.map((c: any) => el("article", { className: "functional-card", key: c.id },
      el("h3", null, c.name), el("p", null, c.email, c.specialty ? ` · ${c.specialty}` : ""), el("p", null, loc({ uk: "активні клієнти", en: "active clients", ru: "активные клиенты", "zh-Hant": "活躍客戶" }), ": ", String(c.activeClients), " · ", loc({ uk: "кімнати", en: "rooms", ru: "комнаты", "zh-Hant": "房間" }), ": ", String(c.rooms), c.suspended ? " · suspended" : ""))));
  } else if (tab === "rooms" && data?.rooms) {
    body = el("div", null, ...data.rooms.map((rm: any) => el("article", { className: "functional-card", key: rm.id },
      el("h3", null, rm.title), el("p", null, rm.owner, " · ", String(rm.accessMode ?? "—"), " · ", loc({ uk: "учасників", en: "members", ru: "участников", "zh-Hant": "成員" }), ": ", String(rm.members), rm.archived ? " · archived" : ""),
      btn(rm.admissionPaused ? loc({ uk: "Відкрити набір", en: "Open admission", ru: "Открыть набор", "zh-Hant": "開放加入" }) : loc({ uk: "Призупинити набір", en: "Pause admission", ru: "Приостановить набор", "zh-Hant": "暫停加入" }), async () => { await api(`admin/cabinet/rooms/${rm.id}/admission`, "POST", { paused: !rm.admissionPaused, reason: "" }); load("rooms"); }),
      btn(rm.archived ? loc({ uk: "Відновити з архіву", en: "Restore from archive", ru: "Восстановить из архива", "zh-Hant": "自封存復原" }) : loc({ uk: "Архівувати", en: "Archive", ru: "Архивировать", "zh-Hant": "封存" }), async () => { await api(`admin/cabinet/rooms/${rm.id}/archive`, "POST", { archived: !rm.archived, reason: "" }); load("rooms"); }))));
  } else if (tab === "junior" && data?.aggregate) {
    body = el("div", null,
      el("p", { className: "help-text" }, loc({ uk: "Лише агреговані метадані; персональні дані дітей тут не відображаються й не вивантажуються.", en: "Aggregate metadata only; no child personal data is shown or exported here.", ru: "Только агрегированные метаданные; персональные данные детей здесь не отображаются и не выгружаются.", "zh-Hant": "僅彙總中繼資料；此處不顯示或匯出兒童個資。" }),
      card("IRON JUNIOR", num(loc({ uk: "профілі (агрегат)", en: "profiles (aggregate)", ru: "профили (агрегат)", "zh-Hant": "檔案（彙總）" }), data.aggregate.profiles), num(loc({ uk: "активні згоди", en: "active consents", ru: "активные согласия", "zh-Hant": "有效同意" }), data.aggregate.activeConsents), num(loc({ uk: "відкликані запрошення", en: "revoked invitations", ru: "отозванные приглашения", "zh-Hant": "已撤回邀請" }), data.aggregate.revokedInvitations), num(loc({ uk: "виправлення дати (усього)", en: "birth-date corrections (total)", ru: "исправления даты (всего)", "zh-Hant": "出生日期更正（總計）" }), data.ageCorrections),
        el("p", null, loc({ uk: "Стани запрошень", en: "Invitation states", ru: "Состояния приглашений", "zh-Hant": "邀請狀態" }), ": ", data.invitationStates.map((s: any) => `${s.state}=${s.n}`).join(", ")))),
      data.reviewsNote && el("p", null, data.reviewsNote));
  } else if (tab === "moderation" && data?.cases) {
    body = el("div", null,
      form(async (d) => { await api("admin/cabinet/moderation/cases", "POST", { source: d.get("source"), sourceId: d.get("sourceId"), detail: d.get("detail") }); }, "case",
        el("select", { name: "source" }, ...["post", "comment", "profile", "message", "room", "arena", "eco", "privacy", "junior"].map((s) => el("option", { key: s, value: s }, s))),
        field("sourceId", "sourceId"), field(loc({ uk: "Деталі", en: "Details", ru: "Детали", "zh-Hant": "詳細資訊" }), "detail"),
        send(loc({ uk: "Створити кейс", en: "Open case", ru: "Создать кейс", "zh-Hant": "建立案件" }))),
      el("h3", null, loc({ uk: "Кейси", en: "Cases", ru: "Кейсы", "zh-Hant": "案件" })),
      ...data.cases.map((c: any) => el("article", { className: "functional-card", key: c.id },
        el("p", null, c.source, " · ", c.sourceId, " · ", c.status),
        form(async (d) => { await api(`admin/cabinet/moderation/cases/${c.id}/decide`, "POST", { decision: d.get("decision"), action: d.get("action"), reason: d.get("reason") }); }, `d-${c.id}`,
          el("select", { name: "decision" }, el("option", { value: "upheld" }, "upheld"), el("option", { value: "rejected" }, "rejected")),
          el("select", { name: "action" }, ...["none", "hide", "restore", "warn", "suspend", "delete"].map((a) => el("option", { key: a, value: a }, a))),
          field(loc({ uk: "Причина рішення", en: "Decision reason", ru: "Причина решения", "zh-Hant": "決定原因" }), "reason"),
          send(loc({ uk: "Ухвалити рішення", en: "Decide", ru: "Принять решение", "zh-Hant": "作出決定" }))))),
      el("h3", null, loc({ uk: "Очікують (пости/коментарі/SOCIAL)", en: "Pending (posts/comments/SOCIAL)", ru: "Ожидают (посты/комментарии/SOCIAL)", "zh-Hant": "待處理（貼文／留言／SOCIAL）" })),
      ...[...(data.pendingPosts ?? []), ...(data.pendingComments ?? []), ...(data.pendingSocial ?? [])].slice(0, 20).map((x: any, i: number) => el("p", { key: i }, x.sourceId ?? x.targetId, " · ", x.reason)));
  } else if (tab === "arena" && data?.events) {
    body = el("div", null, ...data.events.map((e: any) => el("article", { className: "functional-card", key: e.id },
      el("h3", null, e.title), el("p", null, e.owner, " · ", e.status, " · ", loc({ uk: "учасників", en: "participants", ru: "участников", "zh-Hant": "參加者" }), ": ", String(e.participants)),
      form(async (d) => { await api(`admin/cabinet/arena/${e.id}/cancel`, "POST", { reason: d.get("reason") }); }, `a-${e.id}`,
        field(loc({ uk: "Причина скасування", en: "Cancellation reason", ru: "Причина отмены", "zh-Hant": "取消原因" }), "reason"),
        send(loc({ uk: "Скасувати подію", en: "Cancel event", ru: "Отменить событие", "zh-Hant": "取消活動" }))))));
  } else if (tab === "eco" && data?.events) {
    body = el("div", null,
      data.aggregate && card("ECO", num(loc({ uk: "записи", en: "records", ru: "записи", "zh-Hant": "紀錄" }), data.aggregate.records), num(loc({ uk: "виклики", en: "challenges", ru: "вызовы", "zh-Hant": "挑戰" }), data.aggregate.challenges)),
      ...data.events.map((e: any) => el("article", { className: "functional-card", key: e.id },
        el("h3", null, e.title), el("p", null, e.status),
        form(async (d) => { await api(`admin/cabinet/eco/${e.id}/cancel`, "POST", { reason: d.get("reason") }); }, `e-${e.id}`,
          field(loc({ uk: "Причина скасування", en: "Cancellation reason", ru: "Причина отмены", "zh-Hant": "取消原因" }), "reason"),
          send(loc({ uk: "Скасувати захід", en: "Cancel event", ru: "Отменить мероприятие", "zh-Hant": "取消活動" }))))));
  } else if (tab === "ai" && data) {
    body = el("div", null,
      card("IRON AI", num("cloud", data.cloudConfigured ? "yes" : "no"), num(loc({ uk: "модель", en: "model", ru: "модель", "zh-Hant": "模型" }), data.directModel ?? "—"), num(loc({ uk: "ліміт/добу (env)", en: "daily limit (env)", ru: "лимит/сутки (env)", "zh-Hant": "每日上限（env）" }), data.dailyLimitEnv ?? "—"), num(loc({ uk: "викликів у вікні", en: "calls in window", ru: "вызовов в окне", "zh-Hant": "視窗內呼叫" }), data.callsInWindow), el("p", null, "Safety Engine: ", data.safetyEngine), el("p", null, "Sport Engine: ", data.sportEngine)),
      form(async (d) => { await api("admin/cabinet/ai/config", "POST", { key: d.get("key"), value: d.get("key") === "daily_limit" ? Number(d.get("value")) : d.get("value") }); }, "ai",
        el("select", { name: "key" }, el("option", { value: "cloud_enabled" }, "cloud_enabled"), el("option", { value: "daily_limit" }, "daily_limit"), el("option", { value: "fallback_enabled" }, "fallback_enabled")),
        field(loc({ uk: "Значення", en: "Value", ru: "Значение", "zh-Hant": "數值" }), "value"),
        send(loc({ uk: "Застосувати", en: "Apply", ru: "Применить", "zh-Hant": "套用" }))),
      btn(loc({ uk: "Перевірити конфігурацію", en: "Check configuration", ru: "Проверить конфигурацию", "zh-Hant": "檢查設定" }), async () => { setData({ ...data, testNote: (await api("admin/cabinet/ai/test", "POST", {}) as any).note }); load("ai"); }),
      data.testNote && el("p", null, data.testNote));
  } else if (tab === "modules" && data?.modules) {
    body = el("div", null, ...data.modules.map((m: any) => el("article", { className: "functional-card", key: m.name },
      el("h3", null, m.name), el("p", null, m.maintenance ? loc({ uk: "технічне обслуговування", en: "maintenance", ru: "техническое обслуживание", "zh-Hant": "維護中" }) : "active", m.note ? ` · ${m.note}` : ""),
      form(async (d) => { await api(`admin/cabinet/modules/${m.name}`, "PUT", { maintenance: d.get("maintenance") === "on", note: d.get("note") }); }, `m-${m.name}`,
        el("label", null, el("input", { type: "checkbox", name: "maintenance", defaultChecked: m.maintenance }), loc({ uk: "режим обслуговування", en: "maintenance mode", ru: "режим обслуживания", "zh-Hant": "維護模式" })),
        field(loc({ uk: "Нотатка", en: "Note", ru: "Примечание", "zh-Hant": "備註" }), "note", "text", false),
        send(loc({ uk: "Зберегти", en: "Save", ru: "Сохранить", "zh-Hant": "儲存" }))))));
  } else if (tab === "catalogs" && data) {
    body = el("div", null, card(loc({ uk: "Каталоги", en: "Catalogs", ru: "Каталоги", "zh-Hant": "目錄" }),
      num("IRON JUNIOR exercises", data.juniorExercises), num(loc({ uk: "рядки прогресу ECO-завдань", en: "ECO task-progress rows", ru: "строки прогресса ECO-задач", "zh-Hant": "ECO 任務進度列" }), data.ecoTaskProgressRows), el("p", { className: "help-text" }, data.note)));
  } else if (tab === "analytics" && data) {
    body = el("div", null,
      el("select", { value: range, onChange: (e: any) => setRange(e.currentTarget.value) },
        ...["day", "week", "month", "90d", "all"].map((r) => el("option", { key: r, value: r }, r))),
      card(loc({ uk: "Активність за період", en: "Activity for period", ru: "Активность за период", "zh-Hant": "期間活動" }),
        num(loc({ uk: "тренування", en: "workouts", ru: "тренировки", "zh-Hant": "訓練" }), data.workouts), num(loc({ uk: "публікації SOCIAL", en: "SOCIAL posts", ru: "публикации SOCIAL", "zh-Hant": "SOCIAL 貼文" }), data.socialPosts),
        num("ECO", data.ecoRecords), num(loc({ uk: "результати ARENA", en: "ARENA results", ru: "результаты ARENA", "zh-Hant": "ARENA 成績" }), data.arenaResults),
        num(loc({ uk: "скарги", en: "reports", ru: "жалобы", "zh-Hant": "檢舉" }), data.reports), num("registrations", data.registrations),
        el("p", { className: "help-text" }, data.registrationsNote ?? "")));
  } else if (tab === "infra" && data) {
    body = el("div", null, card(loc({ uk: "Інфраструктура", en: "Infrastructure", ru: "Инфраструктура", "zh-Hant": "基礎設施" }),
      num("D1", data.database), num(loc({ uk: "таблиць", en: "tables", ru: "таблиц", "zh-Hant": "資料表" }), data.tables), num("mail", data.mailConfigured ? "configured" : "—"), num("AI", data.aiConfigured ? "configured" : "—"),
      el("p", { className: "help-text" }, data.quotas), el("p", { className: "help-text" }, data.productionVersionNote)));
  } else if (tab === "mail" && data) {
    body = el("div", null,
      card(loc({ uk: "Пошта", en: "Email", ru: "Почта", "zh-Hant": "郵件" }), num(loc({ uk: "налаштовано", en: "configured", ru: "настроено", "zh-Hant": "已設定" }), data.configured ? "yes" : "no"), el("p", null, data.transport), el("p", { className: "help-text" }, data.note)),
      form(async (d) => { await api("admin/cabinet/mail/test", "POST", { to: d.get("to") }); }, "mail",
        field(loc({ uk: "Тестова адреса", en: "Test address", ru: "Тестовый адрес", "zh-Hant": "測試地址" }), "to", "email"),
        send(loc({ uk: "Надіслати тест", en: "Send test", ru: "Отправить тест", "zh-Hant": "寄送測試" }))));
  } else if (tab === "security" && data) {
    body = el("div", null, card(loc({ uk: "Безпека", en: "Security", ru: "Безопасность", "zh-Hant": "安全" }),
      num(loc({ uk: "активні адмін-сесії", en: "active admin sessions", ru: "активные админ-сессии", "zh-Hant": "有效管理員工作階段" }), data.activeAdminSessions),
      num(loc({ uk: "активні гранти", en: "active grants", ru: "активные гранты", "zh-Hant": "有效授權" }), data.activeGrants),
      num(loc({ uk: "обмеження", en: "restrictions", ru: "ограничения", "zh-Hant": "限制" }), data.activeRestrictions),
      el("p", { className: "help-text" }, data.note)),
      role === "owner" && form(async (d) => { await api("admin/cabinet/grants", "POST", { userId: d.get("userId"), role: d.get("role"), reason: d.get("reason") }); }, "grant",
        field(loc({ uk: "ID користувача", en: "User ID", ru: "ID пользователя", "zh-Hant": "使用者 ID" }), "userId"),
        el("select", { name: "role" }, ...["admin", "moderator", "support", "junior_operator", "observer"].map((x) => el("option", { key: x, value: x }, x))),
        field(loc({ uk: "Причина", en: "Reason", ru: "Причина", "zh-Hant": "原因" }), "reason", "text", false),
        send(loc({ uk: "Надати роль", en: "Grant role", ru: "Выдать роль", "zh-Hant": "授予角色" })),
        el("p", { className: "help-text" }, loc({ uk: "Лише власник може надавати ролі; користувач не може підвищити себе сам.", en: "Only the owner can grant roles; users cannot elevate themselves.", ru: "Только владелец может выдавать роли; пользователь не может повысить себя сам.", "zh-Hant": "僅擁有者可授權；使用者無法自行升級。" }))));
  } else if (tab === "audit" && data?.audit) {
    body = el("div", null, el("table", { className: "admin-table" },
      el("tbody", null,
        el("tr", null, el("th", null, "time"), el("th", null, "actor"), el("th", null, "action"), el("th", null, "target"), el("th", null, "reason")),
        ...data.audit.map((a: any) => el("tr", { key: a.id }, el("td", null, new Date(a.createdAt).toISOString()), el("td", null, a.actorName ?? a.actorId), el("td", null, a.action), el("td", null, a.targetId), el("td", null, a.reason ?? ""))))));
  } else if (tab === "backups" && data?.backups) {
    body = el("div", null,
      el("p", { className: "help-text" }, data.restoreNote),
      ...data.backups.map((b: any) => el("p", { key: b.id }, b.label, " · ", new Date(b.createdAt).toISOString(), " · ", String(b.sizeBytes), " · ", b.status, " · ", b.sha256.slice(0, 16) + "…")),
      role === "owner" && form(async (d) => {
        await api("admin/cabinet/backups", "POST", { label: d.get("label"), sizeBytes: Number(d.get("sizeBytes")), sha256: d.get("sha256"), status: d.get("status"), note: d.get("note") });
      }, "backup",
        field(loc({ uk: "Мітка", en: "Label", ru: "Метка", "zh-Hant": "標籤" }), "label"),
        field(loc({ uk: "Розмір (байтів)", en: "Size (bytes)", ru: "Размер (байтов)", "zh-Hant": "大小（位元組）" }), "sizeBytes", "number"),
        field("SHA-256", "sha256"),
        el("select", { name: "status" }, el("option", { value: "recorded" }, "recorded"), el("option", { value: "verified" }, "verified"), el("option", { value: "failed" }, "failed")),
        field(loc({ uk: "Нотатка", en: "Note", ru: "Примечание", "zh-Hant": "備註" }), "note", "text", false),
        send(loc({ uk: "Зареєструвати копію", en: "Register backup", ru: "Зарегистрировать копию", "zh-Hant": "登記備份" }))));
  } else if (tab === "settings" && data?.settings) {
    const s = data.settings;
    body = el("div", null,
      form(async (d) => {
        await api("admin/cabinet/settings", "PUT", { settings: { platform_name: d.get("platform_name"), contact_email: d.get("contact_email"), announcement: d.get("announcement"), registration_open: d.get("registration_open") === "on" ? "1" : "0", maintenance_global: d.get("maintenance_global") === "on" ? "1" : "0" } });
      }, "settings",
        field(loc({ uk: "Назва платформи", en: "Platform name", ru: "Название платформы", "zh-Hant": "平台名稱" }), "platform_name", "text", false),
        field(loc({ uk: "Контактна пошта", en: "Contact email", ru: "Контактная почта", "zh-Hant": "聯絡郵件" }), "contact_email", "text", false),
        field(loc({ uk: "Оголошення", en: "Announcement", ru: "Объявление", "zh-Hant": "公告" }), "announcement", "text", false),
        el("label", null, el("input", { type: "checkbox", name: "registration_open", defaultChecked: s.registration_open !== "0" }), loc({ uk: "відкрита реєстрація", en: "registration open", ru: "регистрация открыта", "zh-Hant": "開放註冊" })),
        el("label", null, el("input", { type: "checkbox", name: "maintenance_global", defaultChecked: s.maintenance_global === "1" }), loc({ uk: "глобальне обслуговування (API 503 для звичайних користувачів)", en: "global maintenance (API 503 for regular users)", ru: "глобальное обслуживание (API 503 для обычных пользователей)", "zh-Hant": "全域維護（一般使用者 API 503）" })),
        send(loc({ uk: "Зберегти налаштування", en: "Save settings", ru: "Сохранить настройки", "zh-Hant": "儲存設定" })),
        el("p", { className: "help-text" }, loc({ uk: "Вікову політику та Safety Engine через ці налаштування вимкнути не можна.", en: "Age policy and Safety Engine cannot be disabled through these settings.", ru: "Возрастную политику и Safety Engine через эти настройки отключить нельзя.", "zh-Hant": "無法透過這些設定停用年齡政策與 Safety Engine。" }))));
  }

  return el("div", { className: "module-dashboard admin-cabinet" },
    el("div", { className: "admin-layout" },
      el("nav", { className: "admin-sidenav" }, ...tabsDef.map((tb) => el("button", {
        key: tb.id, type: "button", className: "button secondary admin-navbtn" + (tab === tb.id ? " junior-selected" : ""),
        onClick: () => setTab(tb.id),
      }, loc(tb.name)))),
      el("div", { className: "admin-main" },
        el("p", { className: "help-text" }, loc({ uk: "Роль", en: "Role", ru: "Роль", "zh-Hant": "角色" }), ": ", role),
        failed && el("p", { role: "alert", className: "error" }, loc({ uk: "Дію не виконано.", en: "Action failed.", ru: "Действие не выполнено.", "zh-Hant": "操作未完成。" })),
        body ?? el("p", null, "…"))));
}
