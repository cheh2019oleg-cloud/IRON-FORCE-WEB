import type { createElement, useEffect, useState } from "react";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface ArenaReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: ArenaReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}
type AnyMap = Record<string, any>;

const copy: Record<string, [string, string, string, string]> = {
  title: ["IRON ARENA · Твоя сила. Твої правила. Твоя перемога", "IRON ARENA · Your strength. Your rules. Your victory", "IRON ARENA · Твоя сила. Твои правила. Твоя победа", "IRON ARENA · 你的力量。你的規則。你的勝利"],
  slogan: ["Спортивні змагання, турніри, марафони, індивідуальні та командні виклики. Бери участь, підтверджуй результати, встановлюй рекорди.", "Sports competitions, tournaments, marathons, individual and team challenges. Take part, verify results, set records.", "Спортивные соревнования, турниры, марафоны, индивидуальные и командные вызовы. Участвуй, подтверждай результаты, устанавливай рекорды.", "體育競賽、錦標賽、馬拉松、個人與團體挑戰。參與、驗證成績、創下紀錄。"],
  loginNeeded: ["Увійдіть, щоб відкрити IRON ARENA: змагання, марафони, команди, рейтинги та досягнення.", "Sign in to open IRON ARENA: competitions, marathons, teams, rankings and achievements.", "Войдите, чтобы открыть IRON ARENA: соревнования, марафоны, команды, рейтинги и достижения.", "請登入以開啟 IRON ARENA：競賽、馬拉松、團隊、排名與成就。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "載入中…"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  errRate: ["Забагато дій за хвилину. Зачекайте трохи.", "Too many actions per minute. Wait a moment.", "Слишком много действий в минуту. Подождите немного.", "操作過於頻繁，請稍候。"],
  errConflict: ["Дія недоступна в поточному стані події або вже виконана.", "This action is not available in the current event state or already done.", "Действие недоступно в текущем состоянии события или уже выполнено.", "目前狀態無法執行此操作或已完成。"],
  errInvalid: ["Перевірте введені дані.", "Please check the entered data.", "Проверьте введённые данные.", "請檢查輸入資料。"],
  errMinor: ["Неповнолітні не допускаються до відкритих подій без кімнати IRON ROOM.", "Minors are not admitted to open events without an IRON ROOM.", "Несовершеннолетние не допускаются к открытым событиям без комнаты IRON ROOM.", "未成年者不得參加無 ROOM 的公開活動。"],
  errFull: ["Кількість учасників вичерпана.", "This event is full.", "Количество участников исчерпано.", "活動名額已滿。"],
  errRole: ["Недостатньо прав для цієї дії.", "You do not have permission for this action.", "Недостаточно прав для этого действия.", "權限不足。"],
  tabOverview: ["Огляд", "Overview", "Обзор", "總覽"],
  tabCompetitions: ["Змагання", "Competitions", "Соревнования", "競賽"],
  tabChallenges: ["Виклики", "Challenges", "Вызовы", "挑戰"],
  tabMarathons: ["Марафони", "Marathons", "Марафоны", "馬拉松"],
  tabMy: ["Мої участі", "My entries", "Мои участия", "我的參加"],
  tabTeams: ["Команди", "Teams", "Команды", "團隊"],
  tabRankings: ["Рейтинги", "Rankings", "Рейтинги", "排名"],
  tabAchievements: ["Досягнення", "Achievements", "Достижения", "成就"],
  tabOrganize: ["Організація подій", "Organize events", "Организация событий", "活動組織"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  myEvents: ["Мої події", "My events", "Мои события", "我的活動"],
  myEntries: ["Мої участі", "My entries", "Мои участия", "我的參加"],
  pendingReviews: ["Очікують перевірки", "Pending reviews", "Ожидают проверки", "待審核"],
  achievementsWord: ["Досягнення", "Achievements", "Достижения", "成就"],
  upcoming: ["Найближчі події", "Upcoming events", "Ближайшие события", "即將舉行"],
  recentAch: ["Останні досягнення", "Recent achievements", "Последние достижения", "最新成就"],
  noEvents: ["Поки немає подій.", "No events yet.", "Пока нет событий.", "尚無活動。"],
  details: ["Деталі", "Details", "Подробнее", "詳情"],
  join: ["Взяти участь", "Join", "Участвовать", "參加"],
  leave: ["Покинути", "Leave", "Покинуть", "離開"],
  participants: ["Учасники", "Participants", "Участники", "參賽者"],
  rules: ["Правила", "Rules", "Правила", "規則"],
  description: ["Опис", "Description", "Описание", "描述"],
  startsOn: ["Початок", "Starts", "Начало", "開始"],
  endsOn: ["Завершення", "Ends", "Завершение", "結束"],
  target: ["Ціль", "Target", "Цель", "目標"],
  myResult: ["Мій результат", "My result", "Мой результат", "我的成績"],
  resultManual: ["Ввести результат вручну", "Enter result manually", "Ввести результат вручную", "手動輸入成績"],
  resultWorkout: ["Зарахувати тренування", "Use a workout", "Зачесть тренировку", "使用訓練紀錄"],
  pickWorkout: ["Тренування", "Workout", "Тренировка", "訓練"],
  valueLabel: ["Значення", "Value", "Значение", "數值"],
  submitResult: ["Надіслати результат", "Submit result", "Отправить результат", "提交成績"],
  noResult: ["Результат ще не подано.", "No result submitted yet.", "Результат ещё не подан.", "尚未提交成績。"],
  statePending: ["На перевірці", "Pending review", "На проверке", "審核中"],
  stateVerified: ["Підтверджено", "Verified", "Подтверждено", "已驗證"],
  stateRejected: ["Відхилено", "Rejected", "Отклонено", "已拒絕"],
  stateDisputed: ["Скарга розглядається", "Under dispute review", "Рассматривается спор", "爭議審理中"],
  dispute: ["Оскаржити", "Dispute", "Оспорить", "提出爭議"],
  disputeNote: ["Причина оскарження", "Dispute reason", "Причина спора", "爭議原因"],
  history: ["Історія перегляду", "Review history", "История пересмотра", "審核歷史"],
  ranking: ["Рейтинг", "Ranking", "Рейтинг", "排名"],
  teamRanking: ["Командний рейтинг", "Team ranking", "Командный рейтинг", "團隊排名"],
  place: ["Місце", "Place", "Место", "名次"],
  nameWord: ["Учасник", "Participant", "Участник", "參賽者"],
  valueWord: ["Результат", "Result", "Результат", "成績"],
  tasks: ["Завдання марафону", "Marathon tasks", "Задания марафона", "馬拉松任務"],
  markDone: ["Виконано", "Done", "Выполнено", "完成"],
  reviewQueue: ["Черга перевірки", "Review queue", "Очередь проверки", "審核佇列"],
  verify: ["Підтвердити", "Verify", "Подтвердить", "驗證"],
  reject: ["Відхилити", "Reject", "Отклонить", "拒絕"],
  rejectReason: ["Причина відхилення", "Reject reason", "Причина отклонения", "拒絕原因"],
  createEvent: ["Створити подію", "Create event", "Создать событие", "建立活動"],
  editEvent: ["Редагувати подію", "Edit event", "Изменить событие", "編輯活動"],
  saveEvent: ["Зберегти подію", "Save event", "Сохранить событие", "儲存活動"],
  cancelEdit: ["Скасувати редагування", "Cancel editing", "Отменить редактирование", "取消編輯"],
  deleteEvent: ["Видалити чернетку", "Delete draft", "Удалить черновик", "刪除草稿"],
  eventTitle: ["Назва", "Title", "Название", "標題"],
  eventDesc: ["Опис", "Description", "Описание", "描述"],
  eventRules: ["Правила", "Rules", "Правила", "規則"],
  discipline: ["Дисципліна", "Discipline", "Дисциплина", "項目"],
  format: ["Формат", "Format", "Формат", "形式"],
  difficulty: ["Складність", "Difficulty", "Сложность", "難度"],
  unit: ["Одиниця виміру", "Unit", "Единица измерения", "單位"],
  winnerCriteria: ["Критерій перемоги", "Winning criteria", "Критерий победы", "勝負標準"],
  highMore: ["Більше — краще", "Higher is better", "Больше — лучше", "越高越好"],
  lowLess: ["Менше — краще", "Lower is better", "Меньше — лучше", "越低越好"],
  starts: ["Дата початку", "Start date", "Дата начала", "開始日期"],
  ends: ["Дата завершення", "End date", "Дата завершения", "結束日期"],
  maxParticipants: ["Макс. учасників (порожньо — без обмеження)", "Max participants (empty — unlimited)", "Макс. участников (пусто — без ограничения)", "最多參賽者（空白不限）"],
  targetValue: ["Цільове значення (необов’язково)", "Target value (optional)", "Целевое значение (необязательно)", "目標值（選填）"],
  teamMode: ["Командний формат", "Team format", "Командный формат", "團隊形式"],
  roomIdLabel: ["ID кімнати IRON ROOM (необов’язково)", "IRON ROOM id (optional)", "ID комнаты IRON ROOM (необязательно)", "IRON ROOM ID（選填）"],
  invitedLabel: ["ID запрошеного спортсмена (приватний виклик)", "Invited athlete ID (private challenge)", "ID приглашённого спортсмена (приватный вызов)", "受邀運動員 ID（私人挑戰）"],
  addTask: ["Додати завдання", "Add task", "Добавить задание", "新增任務"],
  dayOffset: ["День (0 — перший)", "Day (0 — first)", "День (0 — первый)", "天數（0 為第一天）"],
  taskTitle: ["Назва завдання", "Task title", "Название задания", "任務標題"],
  transitions: ["Змінити статус", "Change status", "Изменить статус", "變更狀態"],
  myTeams: ["Мої команди", "My teams", "Мои команды", "我的團隊"],
  createTeam: ["Створити команду", "Create team", "Создать команду", "建立團隊"],
  teamName: ["Назва команди", "Team name", "Название команды", "團隊名稱"],
  emblem: ["Емблема (до 8 символів)", "Emblem (up to 8 chars)", "Эмблема (до 8 символов)", "徽章（至多 8 字）"],
  members: ["Склад", "Members", "Состав", "成員"],
  invite: ["Запросити", "Invite", "Пригласить", "邀請"],
  requestJoin: ["Подати заявку", "Request to join", "Подать заявку", "申請加入"],
  userIdLabel: ["ID користувача", "User ID", "ID пользователя", "使用者 ID"],
  myRequests: ["Запити та запрошення", "Requests and invitations", "Запросы и приглашения", "申請與邀請"],
  accept: ["Прийняти", "Accept", "Принять", "接受"],
  decline: ["Відхилити", "Decline", "Отклонить", "拒絕"],
  leaveTeam: ["Покинути команду", "Leave team", "Покинуть команду", "離開團隊"],
  removeMember: ["Видалити учасника", "Remove member", "Удалить участника", "移除成員"],
  captain: ["Капітан", "Captain", "Капитан", "隊長"],
  member: ["Учасник", "Member", "Участник", "成員"],
  pickEvent: ["Оберіть подію", "Choose an event", "Выберите событие", "選擇活動"],
  publish: ["Опублікувати в IRON SOCIAL", "Publish to IRON SOCIAL", "Опубликовать в IRON SOCIAL", "發布到 IRON SOCIAL"],
  published: ["Опубліковано", "Published", "Опубликовано", "已發布"],
  showInRankings: ["Показувати мене в публічних рейтингах", "Show me in public rankings", "Показывать меня в публичных рейтингах", "在公開排名中顯示我"],
  notifyResults: ["Сповіщати про результати та події", "Notify me about results and events", "Уведомлять о результатах и событиях", "通知成績與活動"],
  close: ["Закрити", "Close", "Закрыть", "關閉"],
  searchEvents: ["Пошук подій", "Search events", "Поиск событий", "搜尋活動"],
  search: ["Знайти", "Search", "Найти", "搜尋"],
  allFormats: ["Усі формати", "All formats", "Все форматы", "所有形式"],
  reopen: ["Назад", "Back", "Назад", "返回"],
};

const disciplines = ["strength", "bodyweight", "endurance", "functional", "running", "walking", "cycling", "circuit", "zero", "team", "other"];
const formats = ["competition", "challenge", "marathon"];
const difficulties = ["beginner", "intermediate", "advanced", "all"];
const units = ["reps", "kg", "seconds", "minutes", "meters", "kilometers", "sessions", "tasks", "points"];
const nextStatus: Record<string, string[]> = {
  draft: ["registration", "cancelled"], registration: ["reg_closed", "cancelled"], reg_closed: ["active", "cancelled"],
  active: ["reviewing", "cancelled"], reviewing: ["finished", "cancelled"], finished: [], cancelled: [],
};
const statusLabels: Record<string, string> = {
  uk: "Статус", en: "Status", ru: "Статус", "zh-Hant": "狀態",
};

export function ArenaCabinet({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useState } = react;
  const li = Math.max(0, locales.indexOf(locale as Locale));
  const L = (key: string) => copy[key]?.[li] ?? copy[key]?.[0] ?? key;
  const dateFmt = (ts: number) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(ts)); } catch { return new Date(ts).toISOString(); } };
  const displayValue = (unit: string, stored: number) => {
    if (unit === "kg") return `${(stored / 1000).toLocaleString(locale)} kg`;
    if (unit === "kilometers") return `${(stored / 1000).toLocaleString(locale)} km`;
    return `${stored.toLocaleString(locale)} ${unit}`;
  };
  const inputValue = (unit: string, stored: number | null) => {
    if (stored === null || stored === undefined) return "";
    if (unit === "kg" || unit === "kilometers") return String(stored / 1000);
    return String(stored);
  };

  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [overview, setOverview] = useState<AnyMap | null>(null);
  const [events, setEvents] = useState<AnyMap[]>([]);
  const [listFormat, setListFormat] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AnyMap | null>(null);
  const [detail, setDetail] = useState<AnyMap | null>(null);
  const [detailEntries, setDetailEntries] = useState<AnyMap[]>([]);
  const [detailTasks, setDetailTasks] = useState<AnyMap[]>([]);
  const [detailHistory, setDetailHistory] = useState<AnyMap[]>([]);
  const [detailRanking, setDetailRanking] = useState<AnyMap[]>([]);
  const [resultMode, setResultMode] = useState("manual");
  const [resultValue, setResultValue] = useState("");
  const [workouts, setWorkouts] = useState<AnyMap[]>([]);
  const [workoutId, setWorkoutId] = useState("");
  const [disputeNote, setDisputeNote] = useState("");
  const [myTeams, setMyTeams] = useState<AnyMap[]>([]);
  const [myRequests, setMyRequests] = useState<AnyMap[]>([]);
  const [openTeam, setOpenTeam] = useState<AnyMap | null>(null);
  const [teamMembers, setTeamMembers] = useState<AnyMap[]>([]);
  const [teamFormName, setTeamFormName] = useState("");
  const [teamFormEmblem, setTeamFormEmblem] = useState("");
  const [teamFormDesc, setTeamFormDesc] = useState("");
  const [inviteUserId, setInviteUserId] = useState("");
  const [joinTeamId, setJoinTeamId] = useState("");
  const [rankEventId, setRankEventId] = useState("");
  const [rankRows, setRankRows] = useState<AnyMap[]>([]);
  const [teamRankRows, setTeamRankRows] = useState<AnyMap[]>([]);
  const [rankUnit, setRankUnit] = useState("");
  const [achievements, setAchievements] = useState<AnyMap[]>([]);
  const [prefs, setPrefs] = useState<AnyMap>({ showInRankings: 1, notifyResults: 1 });
  const [myEvents, setMyEvents] = useState<AnyMap[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [orgEventId, setOrgEventId] = useState("");
  const [reviews, setReviews] = useState<AnyMap[]>([]);
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({});
  const [taskDay, setTaskDay] = useState("0");
  const [taskTitle, setTaskTitle] = useState("");
  const [form, setForm] = useState<AnyMap>({
    title: "", description: "", rules: "", discipline: "strength", format: "competition", difficulty: "all",
    unit: "reps", winnerCriteria: "high", startsOn: "", endsOn: "", regOpensOn: "", regClosesOn: "",
    maxParticipants: "", targetValue: "", teamMode: false, roomId: "", invitedUserId: "",
  });

  const mapError = (e: unknown) => {
    const msg = String((e as { message?: string })?.message ?? e ?? "");
    if (msg.includes("rate")) return L("errRate");
    if (msg.includes("conflict")) return L("errConflict");
    if (msg.includes("minor")) return L("errMinor");
    if (msg.includes("full")) return L("errFull");
    if (msg.includes("role")) return L("errRole");
    if (msg.includes("invalid")) return L("errInvalid");
    return L("errorGeneric");
  };
  const get = async (path: string) => api("arena/" + path) as Promise<any>;
  async function act(fn: () => Promise<void>, okKey = "saved") {
    setBusy(true); setError(""); setFlash("");
    try { await fn(); setFlash(L(okKey)); }
    catch (e) { setError(mapError(e)); }
    finally { setBusy(false); }
  }

  async function loadOverview() { setOverview(await get("overview")); }
  async function loadEvents(format: string, q = "", mine = false, entered = false) {
    const params = new URLSearchParams();
    if (format) params.set("format", format);
    if (q) params.set("q", q);
    if (mine) params.set("mine", "1");
    if (entered) params.set("entered", "1");
    params.set("limit", "50");
    setEvents((await get("events?" + params.toString())).events ?? []);
  }
  async function loadDetail(eventId: string) {
    const data = await get(`events/${eventId}`);
    setDetail(data);
    setSelected(data.event);
    const [entries, tasks, ranking] = await Promise.all([
      get(`events/${eventId}/entries`).catch(() => ({ entries: [] })),
      data.event.format === "marathon" ? get(`events/${eventId}/tasks`).catch(() => ({ tasks: [] })) : Promise.resolve({ tasks: [] }),
      get(`events/${eventId}/ranking`).catch(() => ({ rankings: [] })),
    ]);
    setDetailEntries(entries.entries ?? []);
    setDetailTasks(tasks.tasks ?? []);
    setDetailRanking(ranking.rankings ?? []);
    if (data.myResult) {
      get(`events/${eventId}/results/${accountId}/history`).then((h) => setDetailHistory(h.history ?? [])).catch(() => setDetailHistory([]));
    } else setDetailHistory([]);
  }
  async function loadTeams() {
    setMyTeams((await get("teams/mine")).teams ?? []);
    setMyRequests((await get("teams/requests/mine")).requests ?? []);
  }
  async function loadAchievements() { setAchievements((await get("achievements/mine")).achievements ?? []); }
  async function loadPrefs() { setPrefs((await get("prefs")).prefs ?? { showInRankings: 1, notifyResults: 1 }); }
  async function loadWorkouts() { setWorkouts((await get("workouts/mine")).workouts ?? []); }
  async function loadMyEvents() { setMyEvents((await get("events?mine=1&limit=50")).events ?? []); }
  async function loadReviews(eventId: string, state = "pending") {
    setOrgEventId(eventId);
    setReviews((await get(`events/${eventId}/reviews?state=${state}`)).results ?? []);
  }
  async function refreshTab(current: string) {
    if (current === "overview") await loadOverview();
    else if (current === "competitions" || current === "challenges" || current === "marathons") { setListFormat(current === "competitions" ? "competition" : current === "challenges" ? "challenge" : "marathon"); await loadEvents(current === "competitions" ? "competition" : current === "challenges" ? "challenge" : "marathon", query); }
    else if (current === "my") await loadEvents("", "", false, true);
    else if (current === "teams") await loadTeams();
    else if (current === "rankings") await loadEvents("");
    else if (current === "achievements") await loadAchievements();
    else if (current === "organize") await loadMyEvents();
    else if (current === "settings") await loadPrefs();
  }

  useEffect(() => {
    if (!accountId) return;
    refreshTab(tab).catch((e) => setError(mapError(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, tab]);

  if (!accountId) {
    return el("section", { className: "arena-cabinet" },
      el("div", { className: "arena-cabinet-head" }, el("h2", null, L("title")), el("p", null, L("slogan"))),
      el("p", null, L("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, L("login")),
    );
  }

  const field = (label: string, node: any, key: string) =>
    el("label", { key, className: "arena-field" }, el("span", null, label), node);
  const textInput = (value: string, onChange: (v: string) => void, extra: AnyMap = {}) =>
    el("input", { ...extra, value, onChange: (e: { target: HTMLInputElement }) => onChange(e.target.value) });
  const select = (value: string, onChange: (v: string) => void, options: string[], labels?: Record<string, string>) =>
    el("select", { value, onChange: (e: { target: HTMLSelectElement }) => onChange(e.target.value) },
      options.map((o) => el("option", { key: o, value: o }, labels?.[o] ?? o)));

  function eventCard(ev: AnyMap) {
    return el("article", { key: ev.id, className: "arena-card" },
      el("h3", null, ev.title),
      el("p", { className: "arena-meta" }, `${ev.format} · ${ev.discipline} · ${statusLabels[ev.status] ?? ev.status}: ${ev.status} · ${L("participants")}: ${ev.participants ?? 0}${ev.maxParticipants ? ` / ${ev.maxParticipants}` : ""}`),
      el("p", { className: "arena-meta" }, `${L("startsOn")}: ${ev.startsOn} · ${L("endsOn")}: ${ev.endsOn} · ${ev.unit} (${ev.winnerCriteria === "low" ? L("lowLess") : L("highMore")})${ev.targetValue ? ` · ${L("target")}: ${displayValue(ev.unit, ev.targetValue)}` : ""}`),
      ev.description ? el("p", null, ev.description) : null,
      el("div", { className: "arena-actions" },
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadDetail(ev.id); }) }, L("details")),
        ev.status === "registration" ? el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${ev.id}/entry`, "POST", {}); await loadEvents(listFormat, query, false, tab === "my"); await loadOverview(); }) }, L("join")) : null,
        tab === "my" && !["finished", "cancelled"].includes(ev.status) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${ev.id}/entry`, "DELETE"); await loadEvents("", "", false, true); }) }, L("leave")) : null,
      ),
    );
  }

  function rankingTable(rows: AnyMap[], unit: string) {
    if (!rows.length) return el("p", { className: "arena-empty" }, L("noEvents"));
    return el("table", { className: "arena-table" },
      el("thead", null, el("tr", null, el("th", null, L("place")), el("th", null, L("nameWord")), el("th", null, L("valueWord")))),
      el("tbody", null, rows.map((r) => el("tr", { key: r.userId ?? r.teamId ?? r.place },
        el("td", null, `#${r.place}`), el("td", null, r.name ?? r.teamName ?? ""), el("td", null, displayValue(unit, r.value))))),
    );
  }

  function detailView() {
    if (!selected || !detail) return null;
    const ev = selected;
    const mine = detail.myResult;
    const stateLabel = mine?.state === "pending" ? L("statePending") : mine?.state === "verified" ? L("stateVerified") : mine?.state === "rejected" ? L("stateRejected") : mine?.state === "disputed" ? L("stateDisputed") : "";
    return el("section", { className: "arena-detail", "aria-label": L("details") },
      el("div", { className: "arena-detail-head" },
        el("h3", null, ev.title),
        el("button", { className: "button secondary", onClick: () => { setSelected(null); setDetail(null); } }, L("close")),
      ),
      el("p", { className: "arena-meta" }, `${ev.format} · ${ev.discipline} · ${ev.status} · ${ev.unit} · ${L("startsOn")}: ${ev.startsOn} · ${L("endsOn")}: ${ev.endsOn}`),
      ev.description ? el("div", null, el("h4", null, L("description")), el("p", null, ev.description)) : null,
      ev.rules ? el("div", null, el("h4", null, L("rules")), el("p", null, ev.rules)) : null,
      el("h4", null, L("participants")),
      el("p", null, detailEntries.map((en) => en.name + (en.teamName ? ` (${en.teamName})` : "")).join(", ") || L("noEvents")),
      ev.format === "marathon" ? el("div", null,
        el("h4", null, L("tasks")),
        el("ul", { className: "arena-list" }, detailTasks.map((task: AnyMap) =>
          el("li", { key: task.id }, `${L("dayOffset")}: ${task.dayOffset} — ${task.title}${task.description ? ` · ${task.description}` : ""} `,
            !task.mine && ev.status === "active" ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${ev.id}/tasks/${task.id}/done`, "POST", {}); await loadDetail(ev.id); }) }, L("markDone")) : el("span", null, task.mine ? "✓" : "")))),
      ) : null,
      detail.myEntry ? el("div", null,
        el("h4", null, L("myResult")),
        mine ? el("p", null, `${displayValue(ev.unit, mine.value)} · ${stateLabel}${mine.rejectReason ? ` · ${mine.rejectReason}` : ""}`) : el("p", { className: "arena-empty" }, L("noResult")),
        ev.status === "active" && (!mine || ["pending", "rejected"].includes(mine.state)) ? el("div", { className: "arena-form" },
          field(L("resultManual") + " / " + L("resultWorkout"),
            el("select", { value: resultMode, onChange: (e: { target: HTMLSelectElement }) => setResultMode(e.target.value) },
              [el("option", { key: "manual", value: "manual" }, L("resultManual")), el("option", { key: "workout", value: "workout" }, L("resultWorkout"))]), "mode"),
          resultMode === "manual"
            ? field(`${L("valueLabel")} (${ev.unit})`, textInput(resultValue, setResultValue, { inputMode: "decimal", placeholder: ev.unit === "kg" ? "82.5" : ev.unit === "kilometers" ? "10.5" : "100" }), "value")
            : field(L("pickWorkout"),
              el("select", { value: workoutId, onChange: (e: { target: HTMLSelectElement }) => setWorkoutId(e.target.value) },
                workouts.map((w) => el("option", { key: w.id, value: w.id }, `${w.title} · ${w.minutes} min · ${w.completedOn} · reps ${w.reps} · max ${w.maxGrams / 1000} kg`))), "workout"),
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            const body = resultMode === "manual" ? { source: "manual", value: Number(resultValue) } : { source: "workout", workoutId };
            if (resultMode === "manual" && (resultValue === "" || Number.isNaN(Number(resultValue)))) throw new Error("invalid");
            if (resultMode === "workout" && !workoutId) throw new Error("invalid");
            await api(`arena/events/${ev.id}/result`, "PUT", body);
            await loadDetail(ev.id);
          }) }, L("submitResult")),
        ) : null,
        mine?.state === "rejected" ? el("div", { className: "arena-form" },
          field(L("disputeNote"), textInput(disputeNote, setDisputeNote), "dispute"),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${ev.id}/result/dispute`, "POST", { note: disputeNote }); setDisputeNote(""); await loadDetail(ev.id); }) }, L("dispute")),
        ) : null,
        detailHistory.length ? el("div", null, el("h4", null, L("history")),
          el("ul", { className: "arena-list" }, detailHistory.map((h: AnyMap) => el("li", { key: h.id }, `${dateFmt(h.createdAt)} · ${h.action} · ${h.actorName}${h.note ? ` · ${h.note}` : ""}`)))) : null,
        !["finished", "cancelled"].includes(ev.status) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${ev.id}/entry`, "DELETE"); setSelected(null); setDetail(null); await loadEvents(listFormat, query, false, tab === "my"); }) }, L("leave")) : null,
      ) : null,
      el("h4", null, L("ranking")),
      rankingTable(detailRanking, ev.unit),
    );
  }

  function overviewView() {
    const counts = overview?.counts ?? {};
    return el("div", null,
      el("div", { className: "arena-stats" },
        el("div", { className: "arena-stat" }, el("strong", null, String(counts.myEvents ?? 0)), el("span", null, L("myEvents"))),
        el("div", { className: "arena-stat" }, el("strong", null, String(counts.myEntries ?? 0)), el("span", null, L("myEntries"))),
        el("div", { className: "arena-stat" }, el("strong", null, String(counts.pendingReviews ?? 0)), el("span", null, L("pendingReviews"))),
        el("div", { className: "arena-stat" }, el("strong", null, String(counts.achievements ?? 0)), el("span", null, L("achievementsWord"))),
      ),
      el("h3", null, L("upcoming")),
      (overview?.upcoming ?? []).length ? el("div", { className: "arena-grid" }, (overview?.upcoming ?? []).map((ev: AnyMap) => eventCard(ev))) : el("p", { className: "arena-empty" }, L("noEvents")),
      el("h3", null, L("recentAch")),
      (overview?.recentAchievements ?? []).length ? el("ul", { className: "arena-list" }, (overview?.recentAchievements ?? []).map((a: AnyMap) => el("li", { key: a.id }, `${a.kind} · ${a.eventTitle ?? ""} · ${dateFmt(a.createdAt)}`))) : el("p", { className: "arena-empty" }, L("noEvents")),
    );
  }

  function listView(withSearch: boolean) {
    return el("div", null,
      withSearch ? el("div", { className: "arena-form-row" },
        textInput(query, setQuery, { placeholder: L("searchEvents") }),
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadEvents(listFormat, query); }) }, L("search")),
      ) : null,
      events.length ? el("div", { className: "arena-grid" }, events.map(eventCard)) : el("p", { className: "arena-empty" }, L("noEvents")),
      detailView(),
    );
  }

  function teamsView() {
    return el("div", null,
      el("h3", null, L("createTeam")),
      el("div", { className: "arena-form" },
        field(L("teamName"), textInput(teamFormName, setTeamFormName), "tname"),
        field(L("emblem"), textInput(teamFormEmblem, setTeamFormEmblem), "temblem"),
        field(L("description"), textInput(teamFormDesc, setTeamFormDesc), "tdesc"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          if (teamFormName.trim().length < 2) throw new Error("invalid");
          await api("arena/teams", "POST", { name: teamFormName, emblem: teamFormEmblem, description: teamFormDesc });
          setTeamFormName(""); setTeamFormEmblem(""); setTeamFormDesc(""); await loadTeams();
        }) }, L("createTeam")),
      ),
      el("h3", null, L("myTeams")),
      myTeams.length ? el("div", { className: "arena-grid" }, myTeams.map((team) => el("article", { key: team.id, className: "arena-card" },
        el("h4", null, `${team.emblem ? team.emblem + " " : ""}${team.name}`),
        el("p", { className: "arena-meta" }, `${team.role === "captain" ? L("captain") : L("member")} · ${L("members")}: ${team.members}`),
        team.description ? el("p", null, team.description) : null,
        el("div", { className: "arena-actions" },
          el("button", { className: "button secondary", onClick: () => act(async () => { const data = await get(`teams/${team.id}`); setOpenTeam(data.team); setTeamMembers(data.members ?? []); }) }, L("details")),
          team.role === "captain" ? null : el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/teams/${team.id}/members/me`, "DELETE"); await loadTeams(); setOpenTeam(null); }) }, L("leaveTeam")),
        ),
      ))) : el("p", { className: "arena-empty" }, L("noEvents")),
      joinTeamId ? null : null,
      el("div", { className: "arena-form" },
        field(L("teamName") + " ID", textInput(joinTeamId, setJoinTeamId), "joinid"),
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
          if (!/^[0-9a-f-]{36}$/i.test(joinTeamId)) throw new Error("invalid");
          await api(`arena/teams/${joinTeamId}/request`, "POST", {});
          setJoinTeamId(""); await loadTeams();
        }) }, L("requestJoin")),
      ),
      openTeam ? el("section", { className: "arena-detail" },
        el("div", { className: "arena-detail-head" }, el("h3", null, openTeam.name), el("button", { className: "button secondary", onClick: () => setOpenTeam(null) }, L("close"))),
        el("h4", null, L("members")),
        el("ul", { className: "arena-list" }, teamMembers.map((m: AnyMap) => el("li", { key: m.userId }, `${m.name} · ${m.role === "captain" ? L("captain") : L("member")}`,
          openTeam.captainId === accountId && m.userId !== accountId ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/teams/${openTeam.id}/members/${m.userId}`, "DELETE"); const data = await get(`teams/${openTeam.id}`); setTeamMembers(data.members ?? []); await loadTeams(); }) }, L("removeMember")) : null))),
        openTeam.captainId === accountId ? el("div", { className: "arena-form" },
          field(L("userIdLabel"), textInput(inviteUserId, setInviteUserId), "invite"),
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            if (!/^[0-9a-f-]{36}$/i.test(inviteUserId)) throw new Error("invalid");
            await api(`arena/teams/${openTeam.id}/invite`, "POST", { userId: inviteUserId });
            setInviteUserId(""); await loadTeams();
          }) }, L("invite")),
        ) : null,
      ) : null,
      el("h3", null, L("myRequests")),
      myRequests.length ? el("ul", { className: "arena-list" }, myRequests.map((r) => el("li", { key: r.id },
        `${r.teamName} · ${r.type} · ${r.status} `,
        r.status === "pending" ? el("span", null,
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`arena/teams/${r.teamId}/requests/${r.id}/decide`, "POST", { decision: "accept" }); await loadTeams(); }) }, L("accept")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/teams/${r.teamId}/requests/${r.id}/decide`, "POST", { decision: "decline" }); await loadTeams(); }) }, L("decline")),
        ) : null,
      ))) : el("p", { className: "arena-empty" }, L("noEvents")),
    );
  }

  function rankingsView() {
    return el("div", null,
      field(L("pickEvent"),
        el("select", { value: rankEventId, onChange: (e: { target: HTMLSelectElement }) => setRankEventId(e.target.value) },
          [el("option", { key: "empty", value: "" }, L("pickEvent")), ...events.map((ev) => el("option", { key: ev.id, value: ev.id }, ev.title))]), "rankevent"),
      el("button", { className: "button primary", disabled: busy || !rankEventId, onClick: () => act(async () => {
        const [ranking, teamRanking] = await Promise.all([
          get(`events/${rankEventId}/ranking`),
          get(`events/${rankEventId}/team-ranking`),
        ]);
        setRankRows(ranking.rankings ?? []); setTeamRankRows(teamRanking.rankings ?? []); setRankUnit(ranking.unit ?? "");
      }) }, L("ranking")),
      el("h3", null, L("ranking")),
      rankingTable(rankRows, rankUnit),
      el("h3", null, L("teamRanking")),
      rankingTable(teamRankRows, rankUnit),
    );
  }

  function achievementsView() {
    return el("div", null,
      achievements.length ? el("ul", { className: "arena-list" }, achievements.map((a) => el("li", { key: a.id, className: "arena-ach" },
        el("span", null, `${a.kind} · ${a.eventTitle ?? a.detail ?? ""} · ${dateFmt(a.createdAt)}`),
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/achievements/${a.id}/publish`, "POST", {}); }, "published") }, L("publish")),
      ))) : el("p", { className: "arena-empty" }, L("noEvents")),
    );
  }

  function organizeView() {
    const setF = (key: string, value: string | boolean) => setForm((prev: AnyMap) => ({ ...prev, [key]: value }));
    const ev = myEvents.find((e) => e.id === orgEventId);
    return el("div", null,
      el("h3", null, editingId ? L("editEvent") : L("createEvent")),
      el("div", { className: "arena-form" },
        field(L("eventTitle"), textInput(form.title, (v) => setF("title", v)), "title"),
        field(L("eventDesc"), textInput(form.description, (v) => setF("description", v)), "desc"),
        field(L("eventRules"), textInput(form.rules, (v) => setF("rules", v)), "rules"),
        field(L("discipline"), select(form.discipline, (v) => setF("discipline", v), disciplines), "discipline"),
        field(L("format"), select(form.format, (v) => setF("format", v), formats), "format"),
        field(L("difficulty"), select(form.difficulty, (v) => setF("difficulty", v), difficulties), "difficulty"),
        field(L("unit"), select(form.unit, (v) => setF("unit", v), units), "unit"),
        field(L("winnerCriteria"), select(form.winnerCriteria, (v) => setF("winnerCriteria", v), ["high", "low"], { high: L("highMore"), low: L("lowLess") }), "criteria"),
        field(L("starts"), textInput(form.startsOn, (v) => setF("startsOn", v), { type: "date" }), "starts"),
        field(L("ends"), textInput(form.endsOn, (v) => setF("endsOn", v), { type: "date" }), "ends"),
        field(L("maxParticipants"), textInput(form.maxParticipants, (v) => setF("maxParticipants", v), { inputMode: "numeric" }), "maxp"),
        field(L("targetValue"), textInput(form.targetValue, (v) => setF("targetValue", v), { inputMode: "decimal" }), "target"),
        field(L("roomIdLabel"), textInput(form.roomId, (v) => setF("roomId", v)), "room"),
        field(L("invitedLabel"), textInput(form.invitedUserId, (v) => setF("invitedUserId", v)), "invited"),
        el("label", { className: "arena-field arena-check" },
          el("input", { type: "checkbox", checked: !!form.teamMode, onChange: (e: { target: HTMLInputElement }) => setF("teamMode", e.target.checked) }),
          el("span", null, L("teamMode"))),
        el("div", { className: "arena-actions" },
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            const body = {
              title: form.title, description: form.description, rules: form.rules, discipline: form.discipline, format: form.format,
              difficulty: form.difficulty, unit: form.unit, winnerCriteria: form.winnerCriteria, startsOn: form.startsOn, endsOn: form.endsOn,
              regOpensOn: form.regOpensOn || null, regClosesOn: form.regClosesOn || null,
              maxParticipants: form.maxParticipants === "" ? null : Number(form.maxParticipants),
              targetValue: form.targetValue === "" ? null : Number(form.targetValue),
              teamMode: !!form.teamMode, roomId: form.roomId || null, invitedUserId: form.invitedUserId || null,
            };
            if (editingId) await api(`arena/events/${editingId}`, "PUT", body);
            else await api("arena/events", "POST", body);
            setEditingId(null);
            setForm({ title: "", description: "", rules: "", discipline: "strength", format: "competition", difficulty: "all", unit: "reps", winnerCriteria: "high", startsOn: "", endsOn: "", regOpensOn: "", regClosesOn: "", maxParticipants: "", targetValue: "", teamMode: false, roomId: "", invitedUserId: "" });
            await loadMyEvents();
          }) }, editingId ? L("saveEvent") : L("createEvent")),
          editingId ? el("button", { className: "button secondary", onClick: () => setEditingId(null) }, L("cancelEdit")) : null,
        ),
      ),
      el("h3", null, L("myEvents")),
      myEvents.length ? el("div", { className: "arena-grid" }, myEvents.map((item) => el("article", { key: item.id, className: "arena-card" },
        el("h4", null, item.title),
        el("p", { className: "arena-meta" }, `${item.format} · ${item.status} · ${L("participants")}: ${item.participants ?? 0} · ${item.startsOn} — ${item.endsOn}`),
        el("div", { className: "arena-actions" },
          el("button", { className: "button secondary", onClick: () => act(async () => { await loadDetail(item.id); }) }, L("details")),
          ["draft", "registration"].includes(item.status) ? el("button", { className: "button secondary", onClick: () => {
            setEditingId(item.id);
            setForm({
              title: item.title, description: item.description ?? "", rules: item.rules ?? "", discipline: item.discipline, format: item.format,
              difficulty: item.difficulty, unit: item.unit, winnerCriteria: item.winnerCriteria, startsOn: item.startsOn, endsOn: item.endsOn,
              regOpensOn: item.regOpensOn ?? "", regClosesOn: item.regClosesOn ?? "", maxParticipants: item.maxParticipants ? String(item.maxParticipants) : "",
              targetValue: inputValue(item.unit, item.targetValue), teamMode: !!item.teamMode, roomId: item.roomId ?? "", invitedUserId: item.invitedUserId ?? "",
            });
          } }, L("editEvent")) : null,
          item.status === "draft" ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${item.id}`, "DELETE"); await loadMyEvents(); }) }, L("deleteEvent")) : null,
        ),
        (nextStatus[item.status] ?? []).length ? el("div", { className: "arena-actions" },
          el("span", null, L("transitions") + ":"),
          (nextStatus[item.status] ?? []).map((target: string) => el("button", { key: target, className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${item.id}/transition`, "POST", { status: target }); await loadMyEvents(); if (selected?.id === item.id) await loadDetail(item.id); }) }, target)),
        ) : null,
        item.format === "marathon" ? el("div", { className: "arena-form" },
          field(L("dayOffset"), textInput(taskDay, setTaskDay, { inputMode: "numeric" }), "day" + item.id),
          field(L("taskTitle"), textInput(taskTitle, setTaskTitle), "task" + item.id),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(`arena/events/${item.id}/tasks`, "POST", { dayOffset: Number(taskDay), title: taskTitle, description: "" });
            setTaskTitle(""); if (selected?.id === item.id) await loadDetail(item.id);
          }) }, L("addTask")),
        ) : null,
      ))) : el("p", { className: "arena-empty" }, L("noEvents")),
      detailView(),
      el("h3", null, L("reviewQueue")),
      field(L("pickEvent"),
        el("select", { value: orgEventId, onChange: (e: { target: HTMLSelectElement }) => { if (e.target.value) act(async () => { await loadReviews(e.target.value); }); } },
          [el("option", { key: "empty", value: "" }, L("pickEvent")), ...myEvents.map((item) => el("option", { key: item.id, value: item.id }, item.title))]), "orgevent"),
      ev ? el("div", { className: "arena-actions" },
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadReviews(ev.id, "pending"); }) }, L("statePending")),
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadReviews(ev.id, "disputed"); }) }, L("stateDisputed")),
      ) : null,
      reviews.length ? el("ul", { className: "arena-list" }, reviews.map((r) => el("li", { key: r.userId, className: "arena-review" },
        el("span", null, `${r.name} · ${displayValue(ev?.unit ?? "", r.value)} · ${r.state}`),
        field(L("rejectReason"), textInput(reviewReasons[r.userId] ?? "", (v) => setReviewReasons((prev) => ({ ...prev, [r.userId]: v }))), "reason" + r.userId),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${orgEventId}/results/${r.userId}/review`, "POST", { decision: "verify" }); await loadReviews(orgEventId, r.state); }) }, L("verify")),
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`arena/events/${orgEventId}/results/${r.userId}/review`, "POST", { decision: "reject", reason: reviewReasons[r.userId] ?? "" }); await loadReviews(orgEventId, r.state); }) }, L("reject")),
      ))) : el("p", { className: "arena-empty" }, L("noEvents")),
    );
  }

  function settingsView() {
    return el("div", { className: "arena-form" },
      el("label", { className: "arena-check" },
        el("input", { type: "checkbox", checked: prefs.showInRankings === 1, onChange: (e: { target: HTMLInputElement }) => setPrefs((p: AnyMap) => ({ ...p, showInRankings: e.target.checked ? 1 : 0 })) }),
        el("span", null, L("showInRankings"))),
      el("label", { className: "arena-check" },
        el("input", { type: "checkbox", checked: prefs.notifyResults === 1, onChange: (e: { target: HTMLInputElement }) => setPrefs((p: AnyMap) => ({ ...p, notifyResults: e.target.checked ? 1 : 0 })) }),
        el("span", null, L("notifyResults"))),
      el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
        setPrefs((await api("arena/prefs", "PUT", { showInRankings: prefs.showInRankings === 1, notifyResults: prefs.notifyResults === 1 }) as AnyMap).prefs);
      }) }, L("saved")),
    );
  }

  const tabs: [string, string][] = [
    ["overview", "tabOverview"], ["competitions", "tabCompetitions"], ["challenges", "tabChallenges"], ["marathons", "tabMarathons"],
    ["my", "tabMy"], ["teams", "tabTeams"], ["rankings", "tabRankings"], ["achievements", "tabAchievements"], ["organize", "tabOrganize"], ["settings", "tabSettings"],
  ];

  return el("section", { className: "arena-cabinet" },
    el("div", { className: "arena-cabinet-head" }, el("h2", null, L("title")), el("p", null, L("slogan"))),
    error ? el("p", { className: "alert", role: "alert" }, error) : null,
    flash ? el("p", { className: "arena-flash", role: "status" }, flash) : null,
    busy ? el("p", { className: "arena-loading", role: "status" }, L("loading")) : null,
    el("nav", { className: "arena-tabs", "aria-label": "IRON ARENA" },
      tabs.map(([key, label]) => el("button", {
        key, type: "button", role: "tab", "aria-selected": tab === key,
        className: "button secondary" + (tab === key ? " arena-active" : ""),
        onClick: () => { setTab(key); if (key !== "my" && key !== "competitions" && key !== "challenges" && key !== "marathons") setSelected(null); },
      }, L(label)))),
    tab === "overview" ? overviewView()
      : tab === "competitions" || tab === "challenges" || tab === "marathons" ? listView(true)
      : tab === "my" ? listView(false)
      : tab === "teams" ? teamsView()
      : tab === "rankings" ? rankingsView()
      : tab === "achievements" ? achievementsView()
      : tab === "organize" ? organizeView()
      : settingsView(),
  );
}
