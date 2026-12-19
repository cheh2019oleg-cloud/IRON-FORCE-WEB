import type { createElement, ReactNode, useEffect, useRef, useState } from "react";
import { ZERO_EXERCISES } from "./zero-catalog.js";
import type { Localized } from "./zero-catalog.js";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface AiReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}

type Api = (path: string, method?: string, body?: object) => Promise<unknown>;

interface Props {
  react: AiReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}

const copy = {
  title: ["IRON AI · Ваш персональний тренер", "IRON AI · Your personal coach", "IRON AI · Ваш персональный тренер", "IRON AI · 您的個人教練"],
  loginNeeded: ["Увійдіть, щоб IRON AI міг аналізувати ваш профіль і тренування.", "Sign in so IRON AI can analyze your profile and training.", "Войдите, чтобы IRON AI мог анализировать ваш профиль и тренировки.", "請登入，讓 IRON AI 分析您的個人資料與訓練。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження кабінету…", "Loading your coach cabinet…", "Загрузка кабинета…", "載入中…"],
  tabTrainer: ["МІЙ AI-ТРЕНЕР", "MY AI COACH", "МОЙ AI-ТРЕНЕР", "我的 AI 教練"],
  tabChat: ["ДІАЛОГ ІЗ ТРЕНЕРОМ", "CHAT WITH COACH", "ДИАЛОГ С ТРЕНЕРОМ", "與教練對話"],
  tabProgram: ["МОЯ ПРОГРАМА", "MY PROGRAM", "МОЯ ПРОГРАММА", "我的計畫"],
  tabProgress: ["МІЙ ПРОГРЕС", "MY PROGRESS", "МОЙ ПРОГРЕСС", "我的進展"],
  tabRecovery: ["ВІДНОВЛЕННЯ", "RECOVERY", "ВОССТАНОВЛЕНИЕ", "恢復"],
  tabSettings: ["НАЛАШТУВАННЯ", "SETTINGS", "НАСТРОЙКИ", "設定"],
  modeAutonomous: ["AUTONOMOUS COACH · самостійний спортсмен", "AUTONOMOUS COACH · independent athlete", "AUTONOMOUS COACH · самостоятельный спортсмен", "AUTONOMOUS COACH · 獨立運動員"],
  modeCoach: ["COACH ASSISTANT · програма тренера активна", "COACH ASSISTANT · your coach program is active", "COACH ASSISTANT · программа тренера активна", "COACH ASSISTANT · 教練計畫進行中"],
  coachView: ["Для тренера IRON AI формує звіти про виконання програм у COACH CENTER. Цей кабінет доступний спортсменам.", "For coaches, IRON AI builds program completion reports in COACH CENTER. This cabinet is for athletes.", "Для тренера IRON AI формирует отчёты о выполнении программ в COACH CENTER. Этот кабинет доступен спортсменам.", "教練的 IRON AI 報告在 COACH CENTER 中產生。此櫃檯供運動員使用。"],
  goalLabel: ["Поточна мета", "Current goal", "Текущая цель", "目前目標"],
  planStatus: ["Статус плану", "Plan status", "Статус плана", "計畫狀態"],
  noProgram: ["Програму ще не складено", "No program yet", "Программа ещё не составлена", "尚未建立計畫"],
  activeProgram: ["Активна програма", "Active program", "Активная программа", "進行中的計畫"],
  aiAvailable: ["Мовну модель підключено", "Language model connected", "Языковая модель подключена", "語言模型已連接"],
  aiUnavailable: ["Мовна модель тимчасово недоступна — працює спортивне ядро", "Language model temporarily unavailable — the sports engine is working", "Языковая модель временно недоступна — работает спортивное ядро", "語言模型暫時不可用——運動核心運作中"],
  aiToday: ["Рекомендації на сьогодні", "Recommendations for today", "Рекомендации на сегодня", "今日建議"],
  warmup: ["Розминка", "Warm-up", "Разминка", "熱身"],
  mainPart: ["Основна частина", "Main part", "Основная часть", "主要部分"],
  cooldown: ["Завершальна частина", "Cool-down", "Завершающая часть", "收尾"],
  minutesWord: ["хвилин", "min", "минут", "分鐘"],
  restWord: ["відпочинок", "rest", "отдых", "休息"],
  secWord: ["с", "s", "с", "秒"],
  repsWord: ["повт.", "reps", "повт.", "次"],
  setsWord: ["підходи", "sets", "подходы", "組"],
  openZero: ["Виконати в ZERO EQUIPMENT", "Do it in ZERO EQUIPMENT", "Выполнить в ZERO EQUIPMENT", "在 ZERO EQUIPMENT 執行"],
  coachToday: ["Програма тренера: виконано сесій", "Coach program: completed sessions", "Программа тренера: выполнено сессий", "教練計畫：已完成次數"],
  quick1: ["Склади мені тренування на сьогодні", "Build my workout for today", "Составь мне тренировку на сегодня", "為我安排今天的訓練"],
  quick2: ["Проаналізуй мій прогрес", "Analyze my progress", "Проанализируй мой прогресс", "分析我的進展"],
  quick3: ["Мені сьогодні важко тренуватися", "Training feels hard today", "Мне сегодня тяжело тренироваться", "我今天覺得很難訓練"],
  quick4: ["Підбери вправи без обладнання", "Pick exercises with no equipment", "Подбери упражнения без оборудования", "挑選免器材的動作"],
  quick5: ["Чи потрібно мені збільшити навантаження?", "Should I increase my load?", "Нужно ли мне увеличить нагрузку?", "我需要增加負荷嗎？"],
  chatPlaceholder: ["Напишіть тренеру…", "Message your coach…", "Напишите тренеру…", "寫訊息給教練…"],
  send: ["Надіслати", "Send", "Отправить", "傳送"],
  newChat: ["Нова розмова", "New conversation", "Новый разговор", "新對話"],
  deleteChat: ["Видалити цю розмову", "Delete this conversation", "Удалить этот разговор", "刪除此對話"],
  pickChat: ["Історія діалогів", "Conversation history", "История диалогов", "對話記錄"],
  engineModel: ["відповідь мовної моделі", "language model reply", "ответ языковой модели", "語言模型回覆"],
  engineRules: ["відповідь спортивного ядра", "sports engine reply", "ответ спортивного ядра", "運動核心回覆"],
  generate: ["Скласти програму", "Build program", "Составить программу", "建立計畫"],
  period: ["Період програми", "Program period", "Период программы", "計畫週期"],
  days: ["днів", "days", "дней", "天"],
  completeTitle: ["Позначити тренування виконаним", "Mark workout completed", "Отметить тренировку выполненной", "標記訓練完成"],
  minutes: ["Тривалість, хв", "Duration, min", "Длительность, мин", "時長（分鐘）"],
  exertion: ["Суб’єктивна складність (1–10)", "Perceived effort (1–10)", "Субъективная сложность (1–10)", "主觀強度（1–10）"],
  date: ["Дата", "Date", "Дата", "日期"],
  saveCompletion: ["Зберегти результат і адаптувати далі", "Save result and adapt next", "Сохранить результат и адаптировать дальше", "儲存結果並調整後續"],
  adjustmentDeload: ["Наступне тренування буде легшим: суб’єктивна складність висока.", "Next workout will be lighter: perceived effort was high.", "Следующая тренировка будет легче: субъективная сложность высокая.", "下次訓練將較輕鬆：主觀強度偏高。"],
  adjustmentProgress: ["Складність була легкою: наступного тижня можливий невеликий крок уперед.", "Effort felt easy: a small step up is possible next week.", "Сложность была лёгкой: на следующей неделе возможен небольшой шаг вперёд.", "強度感覺輕鬆：下週可小步進階。"],
  adjustmentHold: ["Обсяг наступного тренування зберігаємо без змін.", "Next workload stays unchanged.", "Объём следующей тренировки оставляем без изменений.", "下次訓練量維持不變。"],
  coachProgramNote: ["Програму призначено тренером. IRON AI аналізує виконання та не змінює її самовільно.", "This program was assigned by your coach. IRON AI analyzes completion and never changes it on its own.", "Программу назначил тренер. IRON AI анализирует выполнение и не меняет её самостоятельно.", "此計畫由教練指派。IRON AI 分析執行情況，不會自行更改。"],
  statSessions7: ["Тренувань за 7 днів", "Sessions in 7 days", "Тренировок за 7 дней", "7 天訓練次數"],
  statSessions30: ["Тренувань за 30 днів", "Sessions in 30 days", "Тренировок за 30 дней", "30 天訓練次數"],
  statMinutes30: ["Хвилин за 30 днів", "Minutes in 30 days", "Минут за 30 дней", "30 天分鐘數"],
  statStreak: ["Дні поспіль із тренуванням", "Day streak", "Дней подряд с тренировкой", "連續訓練天數"],
  statHabits: ["Днів звичок за 7 днів", "Habit days in 7 days", "Дней привычек за 7 дней", "7 天習慣天數"],
  records: ["Персональні рекорди (макс. повторень у підході)", "Personal records (max reps in a set)", "Персональные рекорды (макс. повторений в подходе)", "個人紀錄（單組最大次數）"],
  noRecords: ["Рекордів ще немає — виконайте перше тренування з підходами в журналі.", "No records yet — complete a first workout with sets in your log.", "Рекордов ещё нет — выполните первую тренировку с подходами в журнале.", "尚無紀錄——先在日誌完成第一次含組數的訓練。"],
  wellbeing: ["Самопочуття (1–5)", "Wellbeing (1–5)", "Самочувствие (1–5)", "身心狀態（1–5）"],
  sleepHours: ["Сон, годин (необов’язково)", "Sleep, hours (optional)", "Сон, часов (необязательно)", "睡眠（小時，選填）"],
  soreness: ["Біль у м’язах (0–3)", "Muscle soreness (0–3)", "Боль в мышцах (0–3)", "肌肉痠痛（0–3）"],
  recoverySave: ["Оцінити відновлення", "Assess recovery", "Оценить восстановление", "評估恢復"],
  recRest: ["Рекомендація: день відпочинку або дуже легка активність і мобільність.", "Recommendation: a rest day or very light activity and mobility.", "Рекомендация: день отдыха или очень лёгкая активность и мобильность.", "建議：休息一天，或非常輕鬆的活動與活動度訓練。"],
  recLight: ["Рекомендація: легке тренування з меншим обсягом.", "Recommendation: a lighter workout with reduced volume.", "Рекомендация: лёгкая тренировка с меньшим объёмом.", "建議：減少訓練量的輕鬆訓練。"],
  recFull: ["Рекомендація: тренуйтеся за планом у звичному обсязі.", "Recommendation: train as planned at your usual volume.", "Рекомендация: тренируйтесь по плану в обычном объёме.", "建議：依計畫以平常訓練量訓練。"],
  overuseWarning: ["Попередження: навантаження останніх днів високе — слідкуйте за відновленням.", "Warning: recent load is high — watch your recovery.", "Предупреждение: нагрузка последних дней высокая — следите за восстановлением.", "警告：最近負荷偏高——請留意恢復。"],
  goalStrength: ["Сила", "Strength", "Сила", "力量"],
  goalEndurance: ["Витривалість", "Endurance", "Выносливость", "耐力"],
  goalFitness: ["Фізична форма", "Fitness", "Физическая форма", "體能"],
  goalFatloss: ["Поступове зниження ваги (дорослі)", "Gradual weight loss (adults)", "Постепенное снижение веса (взрослые)", "逐步減重（成人）"],
  goalReturn: ["Повернення після перерви", "Return after a break", "Возвращение после перерыва", "中斷後復訓"],
  goalMobility: ["Мобільність", "Mobility", "Мобильность", "活動度"],
  goalConditioning: ["Покращення форми та кондицій", "Improving conditioning", "Улучшение кондиций", "改善體能"],
  levelBeginner: ["Початківець", "Beginner", "Начинающий", "初學者"],
  levelIntermediate: ["Середній", "Intermediate", "Средний", "中階"],
  levelAdvanced: ["Підготовлений", "Advanced", "Подготовленный", "進階"],
  invNone: ["Лише власна вага", "Bodyweight only", "Только собственный вес", "僅自體重量"],
  invBottles: ["Пляшки води", "Water bottles", "Бутылки воды", "水瓶"],
  invBench: ["Лавка / стілець", "Bench / chair", "Скамья / стул", "長凳／椅子"],
  invWall: ["Стіна", "Wall", "Стена", "牆面"],
  limitations: ["Обмеження та особливості (необов’язково)", "Limitations and notes (optional)", "Ограничения и особенности (необязательно)", "限制與備註（選填）"],
  daysPerWeek: ["Тренувань на тиждень", "Sessions per week", "Тренировок в неделю", "每週訓練次數"],
  minutesPerSession: ["Хвилин на тренування", "Minutes per session", "Минут на тренировку", "每堂訓練分鐘"],
  birthYear: ["Рік народження (для вікових правил)", "Birth year (for age rules)", "Год рождения (для возрастных правил)", "出生年（用於年齡規則）"],
  shareProgress: ["Дозволяю тренеру бачити звіти IRON AI про мій прогрес", "Allow my coach to see IRON AI progress reports", "Разрешаю тренеру видеть отчёты IRON AI о моём прогрессе", "允許教練查看 IRON AI 進展報告"],
  saveSettings: ["Зберегти налаштування", "Save settings", "Сохранить настройки", "儲存設定"],
  deleteAiData: ["Видалити всі дані IRON AI (діалоги, програму, налаштування)", "Delete all IRON AI data (chats, program, settings)", "Удалить все данные IRON AI (диалоги, программа, настройки)", "刪除所有 IRON AI 資料（對話、計畫、設定）"],
  deleteConfirm: ["Видалити всі дані IRON AI? Дію не можна скасувати.", "Delete all IRON AI data? This cannot be undone.", "Удалить все данные IRON AI? Действие нельзя отменить.", "要刪除所有 IRON AI 資料嗎？此操作無法復原。"],
  setupHint: ["Заповніть налаштування, щоб програми відповідали вашому інвентарю та графіку.", "Complete settings so programs match your equipment and schedule.", "Заполните настройки, чтобы программы соответствовали вашему инвентарю и графику.", "請完成設定，讓計畫符合您的器材與行程。"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  level: ["Рівень підготовки", "Training level", "Уровень подготовки", "訓練程度"],
  thinking: ["IRON AI формує відповідь…", "IRON AI is composing a reply…", "IRON AI формирует ответ…", "IRON AI 正在撰寫回覆…"],
  cancel: ["Скасувати", "Cancel", "Отменить", "取消"],
  cancelled: ["Запит скасовано.", "Request cancelled.", "Запрос отменён.", "請求已取消。"],
  startWorkout: ["Почати тренування", "Start workout", "Начать тренировку", "開始訓練"],
  weeks: ["тижнів у програмі", "weeks in the program", "недель в программе", "計畫週數"],
} as const;

type CopyKey = keyof typeof copy;

function loc(values: Localized, locale: string): string {
  const index = Math.max(0, locales.indexOf(locale as Locale));
  return values[index] ?? values[0];
}

const exerciseNames = new Map(ZERO_EXERCISES.map((item) => [item.id, item.name]));
function exerciseName(id: string, locale: string): string {
  const name = exerciseNames.get(id);
  return name ? loc(name, locale) : id;
}

function goalText(goal: string, text: (key: CopyKey) => string): string {
  const keys: Record<string, CopyKey> = {
    strength: "goalStrength", endurance: "goalEndurance", fitness: "goalFitness", fatloss: "goalFatloss",
    return: "goalReturn", mobility: "goalMobility", conditioning: "goalConditioning",
  };
  return text(keys[goal] ?? "goalFitness");
}

export function IronAiPanel({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useState, useEffect } = react;
  const text = (key: CopyKey) => copy[key][Math.max(0, locales.indexOf(locale as Locale))];
  const [tab, setTab] = useState("trainer");
  const [overview, setOverview] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: string; content: string; engine?: string; workout?: { items?: unknown[] } | null }>>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [chats, setChats] = useState<Array<{ id: string; title: string }>>([]);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [days, setDays] = useState("30");
  const [recoveryReply, setRecoveryReply] = useState<any>(null);
  const abortRef = react.useRef<AbortController | null>(null);

  async function loadOverview() {
    const data: any = await api("ai/overview", "GET");
    setOverview(data);
    setLoaded(true);
    return data;
  }
  async function loadChats() {
    try {
      const data: any = await api("ai/chats", "GET");
      setChats(data.chats ?? []);
    } catch { /* history is optional */ }
  }
  useEffect(() => {
    if (!accountId) return;
    loadOverview().catch(() => setError(text("errorGeneric")));
    loadChats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch { setError(text("errorGeneric")); } finally { setBusy(false); }
  }

  async function sendChat(messageText: string) {
    const message = messageText.trim();
    if (!message || busy) return;
    setMessages((prev) => [...prev, { role: "user", content: message }, { role: "assistant", content: "", engine: "model" }]);
    setDraft("");
    setError("");
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    const patchAssistant = (patch: (current: { role: string; content: string; engine?: string; workout?: { items?: unknown[] } | null }) => object) => {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant") next[next.length - 1] = { ...last, ...patch(last) };
        return next;
      });
    };
    try {
      const response = await fetch("/api/v1/ai/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ message, locale, chatId: chatId ?? undefined }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error("stream-unavailable");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          let event: any;
          try { event = JSON.parse(trimmed.slice(5)); } catch { continue; }
          if (event.type === "delta") patchAssistant((current) => ({ content: current.content + event.text }));
          else if (event.type === "replace") patchAssistant(() => ({ content: event.text }));
          else if (event.type === "done") {
            patchAssistant(() => ({ content: event.reply ?? "", engine: event.engine, workout: event.workout ?? null }));
            if (event.chatId) setChatId(event.chatId);
          }
        }
      }
      await loadChats();
    } catch (error: any) {
      if (error?.name === "AbortError") {
        patchAssistant(() => ({ content: text("cancelled"), engine: "rules", workout: null }));
      } else {
        try {
          const data: any = await api("ai/chat", "POST", { message, locale, chatId: chatId ?? undefined });
          patchAssistant(() => ({ content: data.reply, engine: data.engine, workout: data.workout ?? null }));
          if (data.chatId) setChatId(data.chatId);
          await loadChats();
        } catch {
          setError(text("errorGeneric"));
          patchAssistant(() => ({ content: "" }));
        }
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  async function openChat(id: string) {
    setChatId(id);
    await run(async () => {
      const data: any = await api("ai/chats/" + id, "GET");
      setMessages(data.messages ?? []);
    });
  }

  async function deleteAiData() {
    if (!window.confirm(text("deleteConfirm"))) return;
    await run(async () => {
      await api("ai/data", "DELETE");
      setMessages([]); setChatId(null); setChats([]);
      await loadOverview();
    });
  }

  if (!accountId) {
    return el("section", { className: "iron-ai-login card" },
      el("h2", null, text("title")),
      el("p", null, text("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin ? onLogin() : window.location.assign("/dashboard") }, text("login")),
    );
  }
  if (!loaded) return el("section", { className: "iron-ai card" }, el("p", null, text("loading")), error ? el("p", { role: "alert", className: "error" }, error) : null);

  const settings = overview?.settings ?? {};
  const today = overview?.today ?? {};
  const progress = overview?.progress ?? {};
  const recovery = overview?.recovery ?? recoveryReply;
  const isCoachAccount = overview?.role === "coach";
  const coachMode = overview?.mode === "coach";

  const renderSession = (session: any) => {
    if (!session) return null;
    const itemList = (ids: string[] | undefined, label: string) => ids?.length
      ? el("div", { key: label, className: "iron-ai-phase" }, el("strong", null, label), el("ul", { className: "functional-list" }, ...ids.map((id) => el("li", { key: id }, exerciseName(id, locale)))))
      : null;
    const items = (session.items ?? []).map((item: any) => {
      const dose = item.unit === "seconds" ? `${item.reps} ${text("secWord")}` : `${item.reps} ${text("repsWord")}`;
      return el("li", { key: item.exercise }, `${exerciseName(item.exercise, locale)} · ${item.sets} ${text("setsWord")} × ${dose} · ${text("restWord")} ${item.rest} ${text("secWord")}`);
    });
    return el("div", { className: "iron-ai-session" },
      itemList(session.warmup, text("warmup")),
      el("div", { className: "iron-ai-phase" }, el("strong", null, text("mainPart")), el("ul", { className: "functional-list" }, ...items)),
      itemList(session.cooldown, text("cooldown")),
      session.minutes ? el("small", null, `~${session.minutes} ${text("minutesWord")}`) : null,
    );
  };

  const tabs = [
    ["trainer", text("tabTrainer")], ["chat", text("tabChat")], ["program", text("tabProgram")],
    ["progress", text("tabProgress")], ["recovery", text("tabRecovery")], ["settings", text("tabSettings")],
  ] as Array<[string, string]>;

  let body: ReactNode = null;
  if (isCoachAccount) {
    body = el("p", null, text("coachView"));
  } else if (tab === "trainer") {
    body = el("div", { className: "iron-ai-stack" },
      el("div", { className: "iron-ai-grid" },
        el("div", { className: "iron-ai-stat" }, el("span", null, text("goalLabel")), el("strong", null, goalText(settings.goal ?? "fitness", text))),
        el("div", { className: "iron-ai-stat" }, el("span", null, text("planStatus")), el("strong", null, overview?.program ? text("activeProgram") + ": " + overview.program.title : text("noProgram"))),
        el("div", { className: "iron-ai-stat" }, el("span", null, "IRON AI"), el("strong", null, overview?.status?.available ? text("aiAvailable") : text("aiUnavailable"))),
      ),
      !settings.configured ? el("p", { className: "iron-ai-hint" }, text("setupHint")) : null,
      el("h3", null, text("aiToday")),
      today.source === "coach"
        ? el("p", null, `${text("coachToday")} ${today.assignment?.doneSessions ?? 0} / ${today.assignment?.plannedItems ?? 0} · ${today.assignment?.title ?? ""}`)
        : renderSession(today),
      el("div", { className: "iron-ai-quick-row" },
        ...["quick1", "quick2", "quick3", "quick4", "quick5"].map((key) => el("button", {
          key, className: "button secondary iron-ai-quick", disabled: busy,
          onClick: () => { setTab("chat"); void sendChat(text(key as CopyKey)); },
        }, text(key as CopyKey))),
      ),
      el("a", { className: "button primary iron-ai-quick", href: "/zero" }, text("openZero")),
    );
  } else if (tab === "chat") {
    body = el("div", { className: "iron-ai-stack" },
      el("div", { className: "iron-ai-chat-tools" },
        el("button", { className: "button secondary", onClick: () => { setChatId(null); setMessages([]); } }, text("newChat")),
        chats.length ? el("select", { "aria-label": text("pickChat"), value: chatId ?? "", onChange: (event: any) => { if (event.target.value) void openChat(event.target.value); } },
          el("option", { value: "" }, text("pickChat")),
          ...chats.map((chat) => el("option", { key: chat.id, value: chat.id }, chat.title || chat.id))) : null,
        chatId ? el("button", { className: "button secondary", onClick: () => run(async () => { await api("ai/chats/" + chatId, "DELETE"); setChatId(null); setMessages([]); await loadChats(); }) }, text("deleteChat")) : null,
      ),
      el("div", { className: "iron-ai-messages", "aria-live": "polite" },
        ...messages.map((message, index) => el("div", { key: index, className: "iron-ai-message iron-ai-message-" + message.role },
          el("p", null, message.content || (busy && message.role === "assistant" ? "…" : "")),
          message.workout?.items?.length ? el("a", { className: "button primary iron-ai-start", href: "/zero" }, text("startWorkout")) : null,
          message.role === "assistant" && message.content ? el("small", null, message.engine === "model" ? text("engineModel") : text("engineRules")) : null,
        )),
        busy ? el("div", { className: "iron-ai-thinking", role: "status" }, el("span", { className: "iron-ai-dots" }, "•••"), el("span", null, text("thinking")),
          el("button", { className: "button secondary", type: "button", onClick: () => abortRef.current?.abort() }, text("cancel"))) : null,
      ),
      el("form", {
        className: "iron-ai-composer",
        onSubmit: (event: any) => { event.preventDefault(); void sendChat(draft); },
      },
        el("input", { value: draft, onChange: (event: any) => setDraft(event.target.value), placeholder: text("chatPlaceholder"), "aria-label": text("chatPlaceholder"), maxLength: 2000 }),
        el("button", { className: "button primary", type: "submit", disabled: busy || !draft.trim() }, text("send")),
        busy ? el("button", { className: "button secondary iron-ai-cancel", type: "button", onClick: () => abortRef.current?.abort() }, text("cancel")) : null,
      ),
    );
  } else if (tab === "program") {
    const plan = overview?.program?.plan;
    body = el("div", { className: "iron-ai-stack" },
      coachMode
        ? el("div", null,
            el("p", null, text("coachProgramNote")),
            el("strong", null, overview.coachProgram?.title),
            renderSession({ items: overview.coachProgram?.items ?? [] }),
          )
        : el("div", { className: "iron-ai-stack" },
            overview?.program
              ? el("div", null,
                  el("strong", null, overview.program.title),
                  el("p", null, `${goalText(overview.program.goal, text)} · ${overview.program.totalDays} ${text("days")} · ${(plan?.weeks ?? []).length} ${text("weeks")}`),
                  (plan?.adjustments ?? []).slice(-3).map((adj: any, index: number) => el("p", { key: index, className: "iron-ai-hint" }, adj.action === "deload_next" ? text("adjustmentDeload") : adj.action === "progress_next" ? text("adjustmentProgress") : text("adjustmentHold"))),
                )
              : el("p", null, text("noProgram")),
            el("form", {
              className: "iron-ai-inline-form",
              onSubmit: (event: any) => { event.preventDefault(); run(async () => { await api("ai/program", "POST", { days: Number(days) }); await loadOverview(); }); },
            },
              el("label", null, text("period"), el("select", { value: days, onChange: (event: any) => setDays(event.target.value) },
                ...[7, 30, 60, 90].map((value) => el("option", { key: value, value: String(value) }, `${value} ${text("days")}`)))),
              el("button", { className: "button primary", type: "submit", disabled: busy }, text("generate")),
            ),
            overview?.program ? el("form", {
              className: "functional-fieldset",
              onSubmit: (event: any) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                run(async () => {
                  const data: any = await api("ai/program/complete", "POST", { minutes: Number(form.get("minutes")), exertion: Number(form.get("exertion")), date: String(form.get("date")) });
                  setNotice(data.adjustment === "deload_next" ? text("adjustmentDeload") : data.adjustment === "progress_next" ? text("adjustmentProgress") : text("adjustmentHold"));
                  await loadOverview();
                });
              },
            },
              el("legend", null, text("completeTitle")),
              el("label", null, text("minutes"), el("input", { name: "minutes", type: "number", min: 1, max: 600, required: true, defaultValue: 30 })),
              el("label", null, text("exertion"), el("select", { name: "exertion", defaultValue: "6" }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => el("option", { key: value, value: String(value) }, String(value))))),
              el("label", null, text("date"), el("input", { name: "date", type: "date", required: true, defaultValue: new Date().toISOString().slice(0, 10) })),
              el("button", { className: "button primary", type: "submit", disabled: busy }, text("saveCompletion")),
            ) : null,
            el("a", { className: "button secondary", href: "/zero" }, text("openZero")),
          ),
    );
  } else if (tab === "progress") {
    body = el("div", { className: "iron-ai-stack" },
      el("div", { className: "iron-ai-grid" },
        el("div", { className: "iron-ai-stat" }, el("span", null, text("statSessions7")), el("strong", null, String(progress.sessions7 ?? 0))),
        el("div", { className: "iron-ai-stat" }, el("span", null, text("statSessions30")), el("strong", null, String(progress.sessions30 ?? 0))),
        el("div", { className: "iron-ai-stat" }, el("span", null, text("statMinutes30")), el("strong", null, String(progress.minutes30 ?? 0))),
        el("div", { className: "iron-ai-stat" }, el("span", null, text("statStreak")), el("strong", null, String(progress.streak ?? 0))),
        el("div", { className: "iron-ai-stat" }, el("span", null, text("statHabits")), el("strong", null, String(progress.habitsDone7 ?? 0))),
      ),
      el("h3", null, text("records")),
      (progress.personalRecords ?? []).length
        ? el("ul", { className: "functional-list" }, ...(progress.personalRecords ?? []).map((record: any) => el("li", { key: record.exercise }, `${exerciseName(record.exercise, locale)} · ${record.maxReps} ${text("repsWord")}`)))
        : el("p", null, text("noRecords")),
    );
  } else if (tab === "recovery") {
    const current = recoveryReply ?? recovery;
    body = el("div", { className: "iron-ai-stack" },
      el("form", {
        className: "functional-fieldset",
        onSubmit: (event: any) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const sleepHours = String(form.get("sleepHours") ?? "").trim();
          run(async () => {
            const data: any = await api("ai/recovery", "POST", {
              wellbeing: Number(form.get("wellbeing")),
              soreness: Number(form.get("soreness")),
              sleepMinutes: sleepHours ? Math.round(Number(sleepHours) * 60) : null,
            });
            setRecoveryReply(data.recovery);
            setOverview((prev: any) => prev ? { ...prev, recovery: data.recovery } : prev);
          });
        },
      },
        el("label", null, text("wellbeing"), el("select", { name: "wellbeing", defaultValue: "3" }, ...[1, 2, 3, 4, 5].map((value) => el("option", { key: value, value: String(value) }, String(value))))),
        el("label", null, text("sleepHours"), el("input", { name: "sleepHours", type: "number", min: 0, max: 24, step: 0.5 })),
        el("label", null, text("soreness"), el("select", { name: "soreness", defaultValue: "0" }, ...[0, 1, 2, 3].map((value) => el("option", { key: value, value: String(value) }, String(value))))),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("recoverySave")),
      ),
      current ? el("div", { className: "iron-ai-recovery-result" },
        el("p", null, current.recommendation === "rest" ? text("recRest") : current.recommendation === "light" ? text("recLight") : text("recFull")),
        (current.sessions7 ?? 0) >= 5 ? el("p", { className: "iron-ai-hint" }, text("overuseWarning")) : null,
      ) : null,
    );
  } else {
    body = el("div", { className: "iron-ai-stack" },
      el("form", {
        className: "functional-fieldset",
        onSubmit: (event: any) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const birthYearValue = String(form.get("birthYear") ?? "").trim();
          run(async () => {
            await api("ai/settings", "PUT", {
              goal: String(form.get("goal")),
              level: String(form.get("level")),
              inventory: form.getAll("inventory").map(String),
              limitations: String(form.get("limitations") ?? ""),
              daysPerWeek: Number(form.get("daysPerWeek")),
              minutes: Number(form.get("minutes")),
              birthYear: birthYearValue ? Number(birthYearValue) : null,
              shareProgress: form.get("shareProgress") === "on",
            });
            setNotice(text("saveSettings") + " ✓");
            await loadOverview();
          });
        },
      },
        el("label", null, text("goalLabel"), el("select", { name: "goal", defaultValue: settings.goal ?? "fitness" },
          ...[["strength", "goalStrength"], ["endurance", "goalEndurance"], ["fitness", "goalFitness"], ["fatloss", "goalFatloss"], ["return", "goalReturn"], ["mobility", "goalMobility"], ["conditioning", "goalConditioning"]].map(([value, label]) => el("option", { key: value, value }, text(label as CopyKey))))),
        el("label", null, text("level"), el("select", { name: "level", defaultValue: settings.level ?? "beginner" },
          ...[["beginner", "levelBeginner"], ["intermediate", "levelIntermediate"], ["advanced", "levelAdvanced"]].map(([value, label]) => el("option", { key: value, value }, text(label as CopyKey))))),
        el("fieldset", { className: "iron-ai-inventory" },
          ...[["none", "invNone"], ["bottles", "invBottles"], ["bench", "invBench"], ["wall", "invWall"]].map(([value, label]) => el("label", { key: value, className: "functional-checkbox" },
            el("input", { type: "checkbox", name: "inventory", value, defaultChecked: (settings.inventory ?? ["none"]).includes(value) }), text(label as CopyKey)))),
        el("label", null, text("limitations"), el("input", { name: "limitations", defaultValue: settings.limitations ?? "", maxLength: 500 })),
        el("label", null, text("daysPerWeek"), el("input", { name: "daysPerWeek", type: "number", min: 1, max: 7, required: true, defaultValue: settings.daysPerWeek ?? 3 })),
        el("label", null, text("minutesPerSession"), el("input", { name: "minutes", type: "number", min: 10, max: 180, required: true, defaultValue: settings.minutes ?? 30 })),
        el("label", null, text("birthYear"), el("input", { name: "birthYear", type: "number", min: 1920, max: 2026, defaultValue: settings.birthYear ?? "" })),
        el("label", { className: "functional-checkbox" }, el("input", { type: "checkbox", name: "shareProgress", defaultChecked: settings.shareProgress === true }), text("shareProgress")),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("saveSettings")),
      ),
      el("button", { className: "button secondary iron-ai-danger", disabled: busy, onClick: () => void deleteAiData() }, text("deleteAiData")),
    );
  }

  return el("section", { className: "iron-ai card", id: "iron-ai-tools", "aria-label": "IRON AI" },
    el("h2", null, text("title")),
    el("p", { className: "iron-ai-mode" }, coachMode ? text("modeCoach") : text("modeAutonomous")),
    el("nav", { className: "iron-ai-tabs", "aria-label": "IRON AI" },
      ...tabs.map(([id, label]) => el("button", {
        key: id, className: "iron-ai-tab" + (tab === id ? " is-active" : ""), "aria-current": tab === id ? "page" : undefined,
        onClick: () => setTab(id),
      }, label)),
    ),
    error ? el("p", { role: "alert", className: "error" }, error) : null,
    notice ? el("p", { className: "iron-ai-notice" }, notice) : null,
    body,
  );
}
