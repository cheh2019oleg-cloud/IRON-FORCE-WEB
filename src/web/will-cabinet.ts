import type { createElement, useEffect, useState } from "react";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface WillReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: WillReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}

const copy = {
  title: ["IRON WILL · сила волі", "IRON WILL · willpower", "IRON WILL · сила воли", "IRON WILL · 意志力"],
  loginNeeded: ["Увійдіть як спортсмен, щоб відкрити IRON WILL.", "Sign in as an athlete to open IRON WILL.", "Войдите как спортсмен, чтобы открыть IRON WILL.", "請以運動員身分登入以開啟 IRON WILL。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  coachView: ["IRON WILL доступний спортсменам. Тренери не мають доступу до щоденника та звичок без окремої згоди.", "IRON WILL is for athletes. Coaches have no access to your diary or habits without separate consent.", "IRON WILL доступен спортсменам. У тренеров нет доступа к дневнику и привычкам без отдельного согласия.", "IRON WILL 供運動員使用。未經您另行同意，教練無法查看您的日記與習慣。"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "正在載入…"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  tabOverview: ["Моя сила волі", "My willpower", "Моя сила воли", "我的意志力"],
  tabBad: ["Шкідливі звички", "Harmful habits", "Вредные привычки", "有害習慣"],
  tabGood: ["Корисні звички", "Helpful habits", "Полезные привычки", "有益習慣"],
  tabDiary: ["Щоденник", "Diary", "Дневник", "日記"],
  tabGoals: ["Мої цілі", "My goals", "Мои цели", "我的目標"],
  tabStats: ["Статистика", "Statistics", "Статистика", "統計"],
  tabAchievements: ["Досягнення", "Achievements", "Достижения", "成就"],
  tabAi: ["Підтримка IRON AI", "IRON AI support", "Поддержка IRON AI", "IRON AI 支援"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  slogan: ["Переможи свої звички. Стань сильнішим за себе вчорашнього.", "Master your habits. Be stronger than you were yesterday.", "Победи свои привычки. Стань сильнее себя вчерашнего.", "掌握你的習慣，超越昨天的自己。"],
  today: ["Сьогодні", "Today", "Сегодня", "今天"],
  doneToday: ["Виконано сьогодні", "Done today", "Выполнено сегодня", "今日已完成"],
  pendingGood: ["Ще чекають на відмітку", "Still waiting to be marked", "Ещё ждут отметку", "尚待標記"],
  markDone: ["Відмітити день", "Mark day done", "Отметить день", "標記完成"],
  unmark: ["Скасувати відмітку", "Undo mark", "Снять отметку", "取消標記"],
  noRelapseToday: ["Сьогодні зриву не було", "No relapse today", "Срыва сегодня не было", "今天沒有破戒"],
  recordRelapse: ["Зафіксувати зрив", "Record a slip", "Зафиксировать срыв", "記錄一次失誤"],
  relapses: ["Зриви", "Slips", "Срывы", "失誤紀錄"],
  relapseNote: ["Що сталося? (необов’язково)", "What happened? (optional)", "Что произошло? (необязательно)", "發生了什麼？（選填）"],
  noShame: ["Зрив — це дані, а не вирок. Історія та серія зберігаються, наступний день можна почати знову.", "A slip is data, not a verdict. Your history is kept and you can restart the next day.", "Срыв — это данные, а не приговор. История и серия сохраняются, и следующий день можно начать заново.", "失誤是資訊，不是判決。歷史紀錄會保留，隔天可以重新開始。"],
  streak: ["Поточна серія, днів", "Current streak, days", "Текущая серия, дней", "目前連續天數"],
  bestStreak: ["Найкраща серія, днів", "Best streak, days", "Лучшая серия, дней", "最佳連續天數"],
  successDays: ["Успішні дні", "Successful days", "Успешные дни", "成功的日期"],
  percent30: ["Виконання за 30 днів", "Completion in 30 days", "Выполнение за 30 дней", "30 天完成率"],
  calendar90: ["Календар дисципліни · 90 днів", "Discipline calendar · 90 days", "Календарь дисциплины · 90 дней", "紀律行事曆 · 90 天"],
  addHabit: ["Додати звичку", "Add habit", "Добавить привычку", "新增習慣"],
  editHabit: ["Редагувати звичку", "Edit habit", "Изменить привычку", "編輯習慣"],
  titleField: ["Назва", "Title", "Название", "名稱"],
  kindBad: ["Шкідлива звичка", "Harmful habit", "Вредная привычка", "有害習慣"],
  kindGood: ["Корисна звичка", "Helpful habit", "Полезная привычка", "有益習慣"],
  category: ["Категорія", "Category", "Категория", "類別"],
  modeQuit: ["Повна відмова", "Quit completely", "Полный отказ", "完全戒除"],
  modeReduce: ["Поступове скорочення", "Gradual reduction", "Постепенное сокращение", "逐步減少"],
  startDay: ["Дата старту", "Start date", "Дата старта", "開始日期"],
  goalText: ["Ціль (необов’язково)", "Goal (optional)", "Цель (необязательно)", "目標（選填）"],
  motivation: ["Мотивація (необов’язково)", "Motivation (optional)", "Мотивация (необязательно)", "動機（選填）"],
  reminderTime: ["Час нагадування", "Reminder time", "Время напоминания", "提醒時間"],
  initialFreq: ["Початкова частота на день", "Starting frequency per day", "Начальная частота в день", "最初每日頻率"],
  cigarettesPerDay: ["Сигарет на день (раніше)", "Cigarettes per day (before)", "Сигарет в день (раньше)", "先前每日香菸數"],
  pricePerPack: ["Ціна пачки, грн", "Price per pack, UAH", "Цена пачки, грн", "每包價格（格里夫納）"],
  cigarettesPerPack: ["Сигарет у пачці", "Cigarettes per pack", "Сигарет в пачке", "每包香菸數"],
  dailyTarget: ["Ціль на день", "Daily target", "Цель на день", "每日目標"],
  targetUnit: ["Одиниця (напр., хв)", "Unit (e.g. min)", "Единица (напр., мин)", "單位（例如：分鐘）"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  cancel: ["Скасувати", "Cancel", "Отменить", "取消"],
  edit: ["Редагувати", "Edit", "Изменить", "編輯"],
  del: ["Видалити", "Delete", "Удалить", "刪除"],
  archive: ["Архівувати", "Archive", "Архивировать", "封存"],
  unarchive: ["Повернути з архіву", "Unarchive", "Вернуть из архива", "取消封存"],
  confirmDelete: ["Видалити назавжди разом з історією?", "Delete permanently including history?", "Удалить навсегда вместе с историей?", "確定永久刪除並連同歷史一起刪除嗎？"],
  details: ["Деталі", "Details", "Подробнее", "詳細資料"],
  back: ["Назад", "Back", "Назад", "返回"],
  iSmoked: ["Я щойно закурив(ла)", "I just smoked", "Я только что закурил(а)", "我剛抽了一根菸"],
  lastSmoked: ["Остання сигарета", "Last cigarette", "Последняя сигарета", "最後一根菸"],
  smokeFree: ["Без сигарет уже", "Smoke-free for", "Без сигарет уже", "已戒菸"],
  savedMoney: ["Заощаджено (розрахунок за вашими даними)", "Saved (calculated from your data)", "Сэкономлено (расчёт по вашим данным)", "已節省（依您的資料計算）"],
  alcoholWarn: ["Якщо припинення алкоголю чи інших речовин спричиняє сильне погіршення самопочуття, не відкладайте звернення по медичну допомогу.", "If stopping alcohol or other substances causes severe symptoms, seek medical help promptly.", "Если прекращение алкоголя или других веществ вызывает сильное ухудшение самочувствия, не откладывайте обращение за медицинской помощью.", "若戒酒或戒除其他物質出現嚴重不適，請立即尋求醫療協助。"],
  noHabits: ["Звичок ще немає. Додайте першу — маленькі кроки теж рахуються.", "No habits yet. Add your first one — small steps count too.", "Привычек ещё нет. Добавьте первую — маленькие шаги тоже считаются.", "尚無習慣。新增第一個吧——小步驟也算數。"],
  archivedList: ["Архівні", "Archived", "Архивные", "已封存"],
  // diary
  diaryPrivate: ["Щоденник приватний: тренер і спільнота його не бачать.", "Your diary is private: your coach and community cannot see it.", "Дневник приватный: тренер и сообщество его не видят.", "日記為隱私：教練與社群都看不到。"],
  diaryDay: ["Дата запису", "Entry date", "Дата записи", "紀錄日期"],
  mood: ["Настрій, 0–100", "Mood, 0–100", "Настроение, 0–100", "情緒，0–100"],
  wellbeing: ["Самопочуття, 0–100", "Wellbeing, 0–100", "Самочувствие, 0–100", "身心狀態，0–100"],
  stress: ["Стрес, 0–100", "Stress, 0–100", "Стресс, 0–100", "壓力，0–100"],
  motivationField: ["Мотивація, 0–100", "Motivation, 0–100", "Мотивация, 0–100", "動力，0–100"],
  craving: ["Потяг, 0–100", "Craving, 0–100", "Тяга, 0–100", "渴望，0–100"],
  triggers: ["Тригери / причини", "Triggers / reasons", "Триггеры / причины", "誘因／原因"],
  notes: ["Нотатки", "Notes", "Заметки", "備註"],
  wins: ["Успіхи дня", "Today’s wins", "Успехи дня", "今日的成功"],
  difficulties: ["Труднощі", "Difficulties", "Трудности", "困難"],
  saveEntry: ["Зберегти запис", "Save entry", "Сохранить запись", "儲存紀錄"],
  searchDiary: ["Пошук у щоденнику…", "Search diary…", "Поиск по дневнику…", "搜尋日記…"],
  noEntries: ["Записів ще немає.", "No entries yet.", "Записей ещё нет.", "尚無紀錄。"],
  // goals
  addGoal: ["Нова ціль", "New goal", "Новая цель", "新目標"],
  editGoal: ["Редагувати ціль", "Edit goal", "Изменить цель", "編輯目標"],
  period: ["Період, днів", "Period, days", "Период, дней", "期間（天）"],
  criteria: ["Критерій успіху", "Success criteria", "Критерий успеха", "成功標準"],
  steps: ["Етапи", "Steps", "Этапы", "步驟"],
  stepText: ["Текст етапу", "Step text", "Текст шага", "步驟內容"],
  addStep: ["Додати етап", "Add step", "Добавить этап", "新增步驟"],
  linkedHabit: ["Пов’язана звичка (необов’язково)", "Linked habit (optional)", "Связанная привычка (необязательно)", "關聯習慣（選填）"],
  noLink: ["Без звички", "No habit", "Без привычки", "不關聯習慣"],
  status: ["Статус", "Status", "Статус", "狀態"],
  stActive: ["Активна", "Active", "Активна", "進行中"],
  stPaused: ["Пауза", "Paused", "Пауза", "暫停"],
  stDone: ["Завершена", "Done", "Завершена", "已完成"],
  stArchived: ["Архівна", "Archived", "Архивная", "已封存"],
  pause: ["Пауза", "Pause", "Пауза", "暫停"],
  resume: ["Продовжити", "Resume", "Продолжить", "繼續"],
  complete: ["Завершити", "Complete", "Завершить", "完成"],
  goalProgress: ["Прогрес", "Progress", "Прогресс", "進度"],
  noGoals: ["Цілей ще немає.", "No goals yet.", "Целей ещё нет.", "尚無目標。"],
  // stats
  statsTitle: ["Фактична статистика за вашими відмітками", "Real statistics from your marks", "Фактическая статистика по вашим отметкам", "依您的標記所計算的真實統計"],
  last7: ["Останні 7 днів", "Last 7 days", "Последние 7 дней", "最近 7 天"],
  last30: ["Останні 30 днів", "Last 30 days", "Последние 30 дней", "最近 30 天"],
  last90: ["Останні 90 днів", "Last 90 days", "Последние 90 дней", "最近 90 天"],
  marks: ["відміток", "marks", "отметок", "次標記"],
  // achievements
  achieved: ["Отримано", "Earned", "Получено", "已達成"],
  locked: ["Ще попереду", "Not yet", "Впереди", "尚未達成"],
  achFirstStep: ["Перший крок", "First step", "Первый шаг", "第一步"],
  achFirstDay: ["Перший успішний день", "First successful day", "Первый успешный день", "第一個成功的日子"],
  achStreak3: ["3 дні поспіль", "3-day streak", "3 дня подряд", "連續 3 天"],
  achStreak7: ["Тиждень сили волі", "A week of willpower", "Неделя силы воли", "一週的意志力"],
  achStreak14: ["2 тижні", "2 weeks", "2 недели", "2 週"],
  achStreak30: ["Залізний місяць", "Iron month", "Железный месяц", "鐵血一個月"],
  achStreak60: ["60 днів", "60 days", "60 дней", "60 天"],
  achStreak90: ["90 днів", "90 days", "90 дней", "90 天"],
  achComeback: ["Повернення після зриву", "Comeback after a slip", "Возвращение после срыва", "失誤後的回歸"],
  achRecord: ["Особистий рекорд", "Personal record", "Личный рекорд", "個人紀錄"],
  // ai
  aiConsentNeeded: ["IRON AI у WILL працює лише з вашої згоди та використовує лише чинне спортивне ядро. Щоденник і звички тренеру не передаються.", "IRON AI in WILL works only with your consent and uses only the existing sports core. Your diary and habits are never shared with a coach.", "IRON AI в WILL работает только с вашего согласия и использует лишь существующее спортивное ядро. Дневник и привычки тренеру не передаются.", "IRON WILL 中的 IRON AI 僅在您同意後運作，且只使用現有的運動核心。您的日記與習慣絕不會分享給教練。"],
  aiConsent: ["Дозволяю IRON AI підтримувати мене в WILL", "Allow IRON AI to support me in WILL", "Разрешаю IRON AI поддерживать меня в WILL", "允許 IRON AI 在 WILL 中支援我"],
  aiDisclaimer: ["IRON AI — не лікар і не психотерапевт, не ставить діагнозів і не призначає лікування.", "IRON AI is not a doctor or psychotherapist, makes no diagnoses and prescribes no treatment.", "IRON AI — не врач и не психотерапевт, не ставит диагнозы и не назначает лечение.", "IRON AI 不是醫師或心理治療師，不做診斷，也不開處方。"],
  aiQuestion: ["Ваше запитання до IRON AI…", "Your question for IRON AI…", "Ваш вопрос к IRON AI…", "您想問 IRON AI 的問題…"],
  aiAsk: ["Запитати", "Ask", "Спросить", "提問"],
  aiThinking: ["Думаю…", "Thinking…", "Думаю…", "思考中…"],
  // settings
  reminders: ["Нагадування (внутрішні, показуються в кабінеті)", "Reminders (internal, shown in your cabinet)", "Напоминания (внутренние, показываются в кабинете)", "提醒（內部，顯示於您的控制台）"],
  diaryReminder: ["Нагадування про щоденник", "Diary reminder", "Напоминание о дневнике", "日記提醒"],
  goalReminder: ["Нагадування про цілі", "Goal reminder", "Напоминание о целях", "目標提醒"],
  dayCloseReminder: ["Нагадування завершити день", "End-of-day reminder", "Напоминание завершить день", "結束一天的提醒"],
  athleteLink: ["Тренування враховуються у вашому кабінеті IRON ATHLETE.", "Your training is tracked in your IRON ATHLETE cabinet.", "Тренировки учитываются в вашем кабинете IRON ATHLETE.", "您的訓練會記錄在 IRON ATHLETE 控制台中。"],
  openAthlete: ["Відкрити IRON ATHLETE", "Open IRON ATHLETE", "Открыть IRON ATHLETE", "開啟 IRON ATHLETE"],
  prevMonth: ["Попередній місяць", "Previous month", "Предыдущий месяц", "上個月"],
  nextMonth: ["Наступний місяць", "Next month", "Следующий месяц", "下個月"],
} as const;

type CopyKey = keyof typeof copy;
function loc(values: readonly string[], locale: string): string {
  const index = Math.max(0, locales.indexOf((locales.includes(locale as Locale) ? locale : "uk") as Locale));
  return values[index] ?? values[0];
}
const badCategories: Record<string, readonly string[]> = {
  smoking: ["Куріння", "Smoking", "Курение", "吸菸"],
  ecig: ["Е-сигарети / вейп", "E-cigarettes / vape", "Электронные сигареты / вейп", "電子菸"],
  nicotine: ["Нікотин", "Nicotine", "Никотин", "尼古丁"],
  alcohol: ["Алкоголь", "Alcohol", "Алкоголь", "酒精"],
  energy: ["Енергетики", "Energy drinks", "Энергетики", "能量飲料"],
  gambling: ["Азартні ігри", "Gambling", "Азартные игры", "賭博"],
  social: ["Соцмережі", "Social media", "Соцсети", "社群媒體"],
  phone: ["Телефон / екрани", "Phone / screens", "Телефон / экраны", "手機／螢幕"],
  sleep_bad: ["Пізній сон", "Late sleep", "Поздний сон", "晚睡"],
  procrastination: ["Відкладання справ", "Procrastination", "Прокрастинация", "拖延"],
  custom: ["Своя категорія", "Custom category", "Своя категория", "自訂類別"],
};
const goodCategories: Record<string, readonly string[]> = {
  training: ["Тренування", "Training", "Тренировки", "訓練"],
  morning: ["Ранок / подъем", "Morning routine", "Утро / подъём", "晨間習慣"],
  walks: ["Прогулянки", "Walks", "Прогулки", "散步"],
  sleep: ["Сон", "Sleep", "Сон", "睡眠"],
  water: ["Вода", "Water", "Вода", "飲水"],
  food: ["Харчування", "Nutrition", "Питание", "飲食"],
  reading: ["Читання", "Reading", "Чтение", "閱讀"],
  learning: ["Навчання", "Learning", "Обучение", "學習"],
  planning: ["Планування", "Planning", "Планирование", "規劃"],
  rest: ["Відпочинок", "Rest", "Отдых", "休息"],
  development: ["Розвиток", "Development", "Развитие", "自我發展"],
  custom: ["Своя категорія", "Custom category", "Своя категория", "自訂類別"],
};

function localDay(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(dayStr: string, delta: number): string {
  const [y, m, d] = dayStr.split("-").map(Number);
  return localDay(new Date(y, m - 1, d + delta));
}
function diffDays(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 864e5);
}
function streaks(days: string[], today: string) {
  const set = new Set(days);
  let current = 0;
  let cursor = set.has(today) ? 0 : 1;
  while (set.has(addDays(today, -cursor))) { current++; cursor++; }
  let best = 0, run = 0, prev: string | null = null;
  for (const day of [...set].sort()) {
    run = prev !== null && diffDays(prev, day) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }
  return { current, best };
}

interface HabitForm {
  title: string; kind: string; category: string; mode: string; startDay: string;
  goalText: string; motivation: string; reminderTime: string; initialFreq: string;
  cigarettesPerDay: string; pricePerPack: string; cigarettesPerPack: string;
  dailyTarget: string; targetUnit: string;
}
const emptyForm = (kind: string): HabitForm => ({
  title: "", kind, category: "custom", mode: kind === "bad" ? "quit" : "build",
  startDay: localDay(), goalText: "", motivation: "", reminderTime: "", initialFreq: "",
  cigarettesPerDay: "", pricePerPack: "", cigarettesPerPack: "", dailyTarget: "", targetUnit: "",
});

export function WillCabinet({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useState } = react;
  const text = (key: CopyKey) => loc(copy[key] as unknown as readonly string[], locale);
  const catName = (habit: any): string => {
    const map = habit?.kind === "bad" ? badCategories : goodCategories;
    const row = map[String(habit?.category ?? "custom")];
    return row ? loc(row, locale) : String(habit?.category ?? "");
  };
  const today = localDay();

  const [tab, setTabState] = useState<string>(() => {
    try { return window.localStorage.getItem("iron-will-tab-v1") || "overview"; } catch { return "overview"; }
  });
  const setTab = (next: string) => {
    setTabState(next);
    try { window.localStorage.setItem("iron-will-tab-v1", next); } catch { /* ignore */ }
  };
  const [loading, setLoading] = useState<boolean>(Boolean(accountId));
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [me, setMe] = useState<any>(null);
  const [overview, setOverview] = useState<any>(null);
  const [goals, setGoals] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [diaryEntries, setDiaryEntries] = useState<any[]>([]);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [monthCursor, setMonthCursor] = useState<string>(today.slice(0, 7));

  // habit form
  const [habitForm, setHabitForm] = useState<HabitForm>(emptyForm("bad"));
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [showHabitForm, setShowHabitForm] = useState<boolean>(false);
  const [relapseNote, setRelapseNote] = useState<string>("");
  const [confirmDeleteHabitId, setConfirmDeleteHabitId] = useState<string | null>(null);

  // diary form
  const [diaryDay, setDiaryDay] = useState<string>(today);
  const [diaryEntryId, setDiaryEntryId] = useState<string | null>(null);
  const [diaryFields, setDiaryFields] = useState<any>({ mood: "", wellbeing: "", stress: "", motivation: "", craving: "", triggers: "", notes: "", wins: "", difficulties: "" });
  const [diaryQuery, setDiaryQuery] = useState<string>("");

  // goal form
  const [goalForm, setGoalForm] = useState<any>({ title: "", periodDays: "30", criteria: "", linkedHabitId: "", steps: [{ text: "", done: false }] });
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [showGoalForm, setShowGoalForm] = useState<boolean>(false);

  // settings form
  const [setAiConsent, setSetAiConsent] = useState<boolean>(false);
  const [setDiaryReminder, setSetDiaryReminder] = useState<boolean>(false);
  const [setDiaryTime, setSetDiaryTime] = useState<string>("");
  const [setGoalReminder, setSetGoalReminder] = useState<boolean>(false);
  const [setDayClose, setSetDayClose] = useState<boolean>(false);

  // ai tab
  const [aiMessages, setAiMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [aiInput, setAiInput] = useState<string>("");
  const [aiBusy, setAiBusy] = useState<boolean>(false);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError("");
    try { await task(); }
    catch { setError(text("errorGeneric")); }
    finally { setBusy(false); }
  }
  function flashSaved() {
    setNotice(text("saved"));
    window.setTimeout(() => setNotice(""), 2600);
  }

  async function loadAll() {
    const [meData, overviewData, goalsData, settingsData, diaryData] = await Promise.all([
      api("me"),
      api("will/overview"),
      api("will/goals").catch(() => ({ goals: [] })),
      api("will/settings").catch(() => ({ settings: null })),
      api("will/diary").catch(() => ({ entries: [] })),
    ]);
    setMe((meData as any)?.account ?? null);
    setOverview(overviewData);
    setGoals((goalsData as any)?.goals ?? []);
    const s = (settingsData as any)?.settings ?? null;
    setSettings(s);
    if (s) {
      setSetAiConsent(Boolean(s.ai_consent));
      setSetDiaryReminder(Boolean(s.diary_reminder));
      setSetDiaryTime(s.diary_reminder_time ?? "");
      setSetGoalReminder(Boolean(s.goal_reminder));
      setSetDayClose(Boolean(s.day_close_reminder));
    }
    setDiaryEntries((diaryData as any)?.entries ?? []);
  }

  useEffect(() => {
    if (!accountId) return;
    let alive = true;
    (async () => {
      try { await loadAll(); } catch { if (alive) setError(text("errorGeneric")); }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  async function loadDiaryDay(dayStr: string) {
    const data: any = await api("will/diary?day=" + dayStr);
    const entry = data.entry ?? null;
    setDiaryEntryId(entry?.id ?? null);
    setDiaryFields(entry ? {
      mood: entry.mood ?? "", wellbeing: entry.wellbeing ?? "", stress: entry.stress ?? "",
      motivation: entry.motivation ?? "", craving: entry.craving ?? "",
      triggers: entry.triggers ?? "", notes: entry.notes ?? "", wins: entry.wins ?? "", difficulties: entry.difficulties ?? "",
    } : { mood: "", wellbeing: "", stress: "", motivation: "", craving: "", triggers: "", notes: "", wins: "", difficulties: "" });
  }
  useEffect(() => {
    if (!accountId || tab !== "diary") return;
    void loadDiaryDay(diaryDay).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, tab, diaryDay]);

  if (!accountId) {
    return el("div", { className: "will-cabinet" },
      el("p", null, text("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, text("login")),
    );
  }
  if (me?.role === "coach") {
    return el("div", { className: "will-cabinet" }, el("p", null, text("coachView")), el("a", { className: "button primary", href: "/coach" }, "COACH CENTER"));
  }
  if (loading) return el("div", { className: "will-cabinet" }, el("p", { role: "status" }, text("loading")));

  const habits: any[] = (overview?.habits ?? []).filter((h: any) => !h.archived);
  const archivedHabits: any[] = (overview?.habits ?? []).filter((h: any) => h.archived);
  const badHabits = habits.filter((h: any) => h.kind === "bad");
  const goodHabits = habits.filter((h: any) => h.kind === "good");
  const selectedHabit = (overview?.habits ?? []).find((h: any) => h.id === selectedHabitId) ?? null;
  const savings: any[] = overview?.savings ?? [];
  const achievements: any[] = overview?.achievements ?? [];
  const achNames: Record<string, CopyKey> = {
    "first-step": "achFirstStep", "first-day": "achFirstDay", "streak-3": "achStreak3",
    "streak-7": "achStreak7", "streak-14": "achStreak14", "streak-30": "achStreak30",
    "streak-60": "achStreak60", "streak-90": "achStreak90", "comeback": "achComeback", "personal-record": "achRecord",
  };

  const habitById = (id: string) => (overview?.habits ?? []).find((h: any) => h.id === id);

  async function toggleDay(habit: any, dayStr: string, done: boolean) {
    await run(async () => {
      if (done) await api(`habits/${habit.id}/days/${dayStr}`, "PUT");
      else await api(`habits/${habit.id}/days/${dayStr}`, "DELETE");
      await loadAll();
    });
  }

  function openHabitForm(kind: string, habit?: any) {
    if (habit) {
      setEditingHabitId(habit.id);
      setHabitForm({
        title: habit.title ?? "", kind: habit.kind ?? kind, category: habit.category ?? "custom",
        mode: habit.mode ?? (habit.kind === "bad" ? "quit" : "build"),
        startDay: habit.start_day ?? today, goalText: habit.goal_text ?? "", motivation: habit.motivation ?? "",
        reminderTime: habit.reminder_time ?? "", initialFreq: habit.initial_freq ?? "",
        cigarettesPerDay: habit.cigarettes_per_day ?? "", pricePerPack: habit.price_per_pack_cents != null ? String(habit.price_per_pack_cents / 100) : "",
        cigarettesPerPack: habit.cigarettes_per_pack ?? "", dailyTarget: habit.daily_target ?? "", targetUnit: habit.target_unit ?? "",
      });
    } else {
      setEditingHabitId(null);
      setHabitForm(emptyForm(kind));
    }
    setShowHabitForm(true);
    setTab(kind === "bad" ? "bad" : "good");
  }

  async function saveHabit(event: any) {
    event.preventDefault();
    await run(async () => {
      const f = habitForm;
      const numOrNull = (v: string) => v === "" ? null : Number(v);
      const payload: any = {
        title: f.title.trim(), kind: f.kind, category: f.category, mode: f.mode,
        startDay: f.startDay, goalText: f.goalText, motivation: f.motivation,
        reminderTime: f.reminderTime || null,
        initialFreq: numOrNull(f.initialFreq),
        cigarettesPerDay: numOrNull(f.cigarettesPerDay),
        pricePerPackCents: f.pricePerPack === "" ? null : Math.round(Number(f.pricePerPack) * 100),
        cigarettesPerPack: numOrNull(f.cigarettesPerPack),
        dailyTarget: numOrNull(f.dailyTarget),
        targetUnit: f.targetUnit,
      };
      if (editingHabitId) await api(`will/habits/${editingHabitId}`, "PUT", payload);
      else await api("will/habits", "POST", payload);
      setShowHabitForm(false);
      setEditingHabitId(null);
      await loadAll();
      flashSaved();
    });
  }

  async function saveDiary(event: any) {
    event.preventDefault();
    await run(async () => {
      const score = (v: any) => v === "" || v === null || v === undefined ? null : Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
      const payload: any = {
        date: diaryDay, mood: score(diaryFields.mood), wellbeing: score(diaryFields.wellbeing),
        stress: score(diaryFields.stress), motivation: score(diaryFields.motivation), craving: score(diaryFields.craving),
        triggers: diaryFields.triggers ?? "", notes: diaryFields.notes ?? "", wins: diaryFields.wins ?? "", difficulties: diaryFields.difficulties ?? "",
      };
      if (diaryEntryId) await api(`will/diary/${diaryEntryId}`, "PUT", payload);
      else await api("will/diary", "POST", payload);
      await loadAll();
      flashSaved();
    });
  }

  function openGoalForm(goal?: any) {
    if (goal) {
      setEditingGoalId(goal.id);
      setGoalForm({
        title: goal.title ?? "", periodDays: String(goal.period_days ?? 30), criteria: goal.criteria ?? "",
        linkedHabitId: goal.linked_habit_id ?? "", steps: (goal.steps ?? []).length ? goal.steps : [{ text: "", done: false }],
      });
    } else {
      setEditingGoalId(null);
      setGoalForm({ title: "", periodDays: "30", criteria: "", linkedHabitId: "", steps: [{ text: "", done: false }] });
    }
    setShowGoalForm(true);
  }

  async function saveGoal(event: any) {
    event.preventDefault();
    await run(async () => {
      const payload: any = {
        title: goalForm.title.trim(), periodDays: Number(goalForm.periodDays),
        criteria: goalForm.criteria ?? "", linkedHabitId: goalForm.linkedHabitId || null,
        steps: (goalForm.steps as any[]).filter((s) => String(s.text ?? "").trim()).map((s) => ({ text: String(s.text).trim(), done: s.done === true })),
      };
      if (editingGoalId) await api(`will/goals/${editingGoalId}`, "PUT", payload);
      else await api("will/goals", "POST", { ...payload, startDay: today });
      setShowGoalForm(false); setEditingGoalId(null);
      await loadAll(); flashSaved();
    });
  }

  async function setGoalStatus(goal: any, status: string) {
    await run(async () => {
      await api(`will/goals/${goal.id}`, "PUT", { status, title: goal.title, periodDays: goal.period_days, criteria: goal.criteria ?? "", steps: goal.steps ?? [], linkedHabitId: goal.linked_habit_id ?? null });
      await loadAll();
    });
  }

  async function saveSettings(event: any) {
    event.preventDefault();
    await run(async () => {
      await api("will/settings", "PUT", {
        aiConsent: setAiConsent, diaryReminder: setDiaryReminder,
        diaryReminderTime: setDiaryTime || null, goalReminder: setGoalReminder, dayCloseReminder: setDayClose,
      });
      await loadAll(); flashSaved();
    });
  }

  async function askAi(event: any) {
    event.preventDefault();
    const message = aiInput.trim();
    if (!message || aiBusy) return;
    setAiInput("");
    setAiMessages((prev) => [...prev, { role: "user", content: message }, { role: "assistant", content: text("aiThinking") }]);
    setAiBusy(true);
    try {
      const contextLine = `${text("tabOverview")}: ${badHabits.length} ${text("kindBad")}, ${goodHabits.length} ${text("kindGood")}.`;
      const data: any = await api("ai/chat", "POST", { message: `${contextLine}\n${message}`, locale });
      setAiMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", content: String(data.reply ?? text("errorGeneric")) };
        return next;
      });
    } catch {
      setAiMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", content: text("errorGeneric") };
        return next;
      });
    } finally { setAiBusy(false); }
  }

  const tabs: Array<[string, CopyKey]> = [
    ["overview", "tabOverview"], ["bad", "tabBad"], ["good", "tabGood"], ["diary", "tabDiary"],
    ["goals", "tabGoals"], ["stats", "tabStats"], ["achievements", "tabAchievements"], ["ai", "tabAi"], ["settings", "tabSettings"],
  ];

  const statCard = (label: string, value: string) => el("div", { className: "will-stat" }, el("strong", null, value), el("small", null, label));

  function habitCard(habit: any) {
    const days: string[] = habit.days ?? [];
    const s = streaks(days, today);
    const doneToday = days.includes(today);
    const isSmoking = ["smoking", "ecig", "nicotine"].includes(String(habit.category));
    const saving = savings.find((row: any) => row.habitId === habit.id);
    const smokeFreeHours = habit.last_smoked_at ? Math.max(0, Math.round((Date.now() - habit.last_smoked_at) / 36e5)) : null;
    return el("article", { className: "will-panel", key: habit.id },
      el("div", { className: "will-row" },
        el("div", null,
          el("h4", null, habit.title),
          el("small", null, `${catName(habit)}${habit.mode === "reduce" ? ` · ${text("modeReduce")}` : habit.mode === "quit" ? ` · ${text("modeQuit")}` : ""}`),
        ),
        el("span", { className: "will-badge" }, `${s.current} · ${text("streak").split(",")[0]}`),
      ),
      habit.goal_text ? el("p", null, habit.goal_text) : null,
      el("div", { className: "will-grid" },
        statCard(text("streak"), String(s.current)),
        statCard(text("bestStreak"), String(s.best)),
        statCard(text("successDays"), String(days.length)),
        statCard(text("percent30"), `${habit.stats?.percent30 ?? 0}%`),
      ),
      saving && saving.savedCents != null ? el("p", { className: "will-hint" }, `${text("savedMoney")}: ${(saving.savedCents / 100).toFixed(2)} · ${saving.avoided}`) : null,
      isSmoking && smokeFreeHours !== null ? el("p", { className: "will-hint" }, `${text("smokeFree")} ${smokeFreeHours} h`) : null,
      el("div", { className: "will-actions" },
        doneToday
          ? el("button", { className: "button secondary", disabled: busy, onClick: () => void toggleDay(habit, today, false) }, `${text("doneToday")} · ${text("unmark")}`)
          : el("button", { className: "button primary", disabled: busy, onClick: () => void toggleDay(habit, today, true) }, text("markDone")),
        isSmoking ? el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { await api(`will/habits/${habit.id}/smoke`, "POST", {}); await loadAll(); }) }, text("iSmoked")) : null,
        el("button", { className: "button secondary", onClick: () => { setSelectedHabitId(habit.id); setRelapseNote(""); } }, text("details")),
        el("button", { className: "button secondary", onClick: () => openHabitForm(habit.kind, habit) }, text("edit")),
      ),
    );
  }

  function habitFormView(kind: string) {
    const f = habitForm;
    const set = (patch: Partial<HabitForm>) => setHabitForm((prev) => ({ ...prev, ...patch }));
    const cats = f.kind === "bad" ? badCategories : goodCategories;
    const isSmokingCat = f.kind === "bad" && ["smoking", "ecig", "nicotine"].includes(f.category);
    return el("form", { className: "will-panel will-form", onSubmit: saveHabit },
      el("h4", null, editingHabitId ? text("editHabit") : text("addHabit")),
      el("label", null, text("titleField"), el("input", { value: f.title, maxLength: 70, required: true, onChange: (e: any) => set({ title: e.target.value }) })),
      el("label", null, text("kindBad") + " / " + text("kindGood"),
        el("select", { value: f.kind, onChange: (e: any) => set({ kind: e.target.value, category: "custom", mode: e.target.value === "bad" ? "quit" : "build" }) },
          el("option", { value: "bad" }, text("kindBad")),
          el("option", { value: "good" }, text("kindGood")))),
      el("label", null, text("category"),
        el("select", { value: f.category, onChange: (e: any) => set({ category: e.target.value }) },
          ...Object.keys(cats).map((key) => el("option", { key, value: key }, loc(cats[key], locale))))),
      f.kind === "bad" ? el("label", null, text("modeQuit") + " / " + text("modeReduce"),
        el("select", { value: f.mode, onChange: (e: any) => set({ mode: e.target.value }) },
          el("option", { value: "quit" }, text("modeQuit")),
          el("option", { value: "reduce" }, text("modeReduce")))) : null,
      el("label", null, text("startDay"), el("input", { type: "date", value: f.startDay, onChange: (e: any) => set({ startDay: e.target.value }) })),
      f.mode === "reduce" ? el("label", null, text("initialFreq"), el("input", { type: "number", min: 0, max: 1000, value: f.initialFreq, onChange: (e: any) => set({ initialFreq: e.target.value }) })) : null,
      isSmokingCat ? el("div", { className: "will-grid" },
        el("label", null, text("cigarettesPerDay"), el("input", { type: "number", min: 0, max: 200, value: f.cigarettesPerDay, onChange: (e: any) => set({ cigarettesPerDay: e.target.value }) })),
        el("label", null, text("pricePerPack"), el("input", { type: "number", min: 0, step: "0.01", value: f.pricePerPack, onChange: (e: any) => set({ pricePerPack: e.target.value }) })),
        el("label", null, text("cigarettesPerPack"), el("input", { type: "number", min: 1, max: 100, value: f.cigarettesPerPack, onChange: (e: any) => set({ cigarettesPerPack: e.target.value }) })),
      ) : null,
      f.kind === "good" ? el("div", { className: "will-grid" },
        el("label", null, text("dailyTarget"), el("input", { type: "number", min: 1, max: 10000, value: f.dailyTarget, onChange: (e: any) => set({ dailyTarget: e.target.value }) })),
        el("label", null, text("targetUnit"), el("input", { maxLength: 20, value: f.targetUnit, onChange: (e: any) => set({ targetUnit: e.target.value }) })),
      ) : null,
      el("label", null, text("goalText"), el("input", { maxLength: 200, value: f.goalText, onChange: (e: any) => set({ goalText: e.target.value }) })),
      el("label", null, text("motivation"), el("textarea", { maxLength: 300, value: f.motivation, onChange: (e: any) => set({ motivation: e.target.value }) })),
      el("label", null, text("reminderTime"), el("input", { type: "time", value: f.reminderTime, onChange: (e: any) => set({ reminderTime: e.target.value }) })),
      el("div", { className: "will-actions" },
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
        el("button", { className: "button secondary", type: "button", onClick: () => { setShowHabitForm(false); setEditingHabitId(null); } }, text("cancel")),
      ),
    );
  }

  function habitDetail(habit: any) {
    const days: string[] = habit.days ?? [];
    const setDays = new Set(days);
    const [y, m] = monthCursor.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const startBlank = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: any[] = [];
    for (let i = 0; i < startBlank; i++) cells.push(el("span", { className: "will-day empty", key: "e" + i }));
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push(el("button", {
        className: "will-day" + (setDays.has(dayStr) ? " has" : ""), key: dayStr, disabled: busy,
        onClick: () => void toggleDay(habit, dayStr, !setDays.has(dayStr)),
      }, String(d)));
    }
    const s = streaks(days, today);
    return el("div", { className: "will-stack" },
      el("button", { className: "button secondary", onClick: () => setSelectedHabitId(null) }, `← ${text("back")}`),
      el("section", { className: "will-panel" },
        el("h3", null, habit.title),
        el("p", null, catName(habit)),
        habit.goal_text ? el("p", null, habit.goal_text) : null,
        habit.motivation ? el("p", { className: "will-hint" }, habit.motivation) : null,
        el("div", { className: "will-grid" },
          statCard(text("streak"), String(s.current)),
          statCard(text("bestStreak"), String(s.best)),
          statCard(text("successDays"), String(days.length)),
          statCard(text("percent30"), `${habit.stats?.percent30 ?? 0}%`),
        ),
        el("div", { className: "will-row" },
          el("button", { className: "button secondary", onClick: () => { const [yy, mm] = monthCursor.split("-").map(Number); const prev = new Date(yy, mm - 2, 1); setMonthCursor(localDay(prev).slice(0, 7)); } }, text("prevMonth")),
          el("strong", null, monthCursor),
          el("button", { className: "button secondary", onClick: () => { const [yy, mm] = monthCursor.split("-").map(Number); const next = new Date(yy, mm, 1); setMonthCursor(localDay(next).slice(0, 7)); } }, text("nextMonth")),
        ),
        el("div", { className: "will-calendar" }, ...cells),
        el("div", { className: "will-actions" },
          el("button", { className: "button secondary", onClick: () => openHabitForm(habit.kind, habit) }, text("edit")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { await api(`will/habits/${habit.id}`, "PUT", { archived: !habit.archived }); await loadAll(); if (!habit.archived) setSelectedHabitId(null); }) }, habit.archived ? text("unarchive") : text("archive")),
          confirmDeleteHabitId === habit.id
            ? el("button", { className: "button danger", onClick: () => void run(async () => { await api(`will/habits/${habit.id}`, "DELETE"); setSelectedHabitId(null); setConfirmDeleteHabitId(null); await loadAll(); }) }, text("confirmDelete"))
            : el("button", { className: "button danger", onClick: () => setConfirmDeleteHabitId(habit.id) }, text("del")),
        ),
      ),
      habit.kind === "bad" ? el("section", { className: "will-panel" },
        el("h4", null, text("recordRelapse")),
        el("p", { className: "will-hint" }, text("noShame")),
        el("label", null, text("relapseNote"), el("input", { maxLength: 300, value: relapseNote, onChange: (e: any) => setRelapseNote(e.target.value) })),
        el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { await api(`will/habits/${habit.id}/relapse`, "POST", { date: today, note: relapseNote }); setRelapseNote(""); await loadAll(); flashSaved(); }) }, text("recordRelapse")),
        (habit.relapses ?? []).length ? el("ul", { className: "will-list" }, ...(habit.relapses as any[]).slice().reverse().map((r: any, idx: number) => el("li", { key: idx }, `${r.day}${r.note ? ` · ${r.note}` : ""}`))) : el("p", { className: "will-hint" }, text("noRelapseToday")),
        el("p", { className: "will-hint" }, text("alcoholWarn")),
      ) : null,
    );
  }

  let body: any = null;

  const allDaysUnion = new Set<string>();
  for (const h of habits) for (const d of (h.days ?? [])) allDaysUnion.add(d);
  const maxBest = Math.max(0, ...habits.map((h: any) => streaks(h.days ?? [], today).best));

  if (selectedHabit) {
    body = habitDetail(selectedHabit);
  } else if (tab === "overview") {
    const pendingGood = goodHabits.filter((h: any) => !(h.days ?? []).includes(today));
    const badOkToday = badHabits.filter((h: any) => (h.days ?? []).includes(today) || !(h.relapses ?? []).some((r: any) => r.day === today));
    const cal90: any[] = [];
    for (let i = 89; i >= 0; i--) cal90.push(addDays(today, -i));
    body = el("div", { className: "will-stack" },
      el("p", { className: "will-slogan" }, text("slogan")),
      el("div", { className: "will-grid" },
        statCard(text("tabBad"), String(badHabits.length)),
        statCard(text("tabGood"), String(goodHabits.length)),
        statCard(text("successDays"), String(allDaysUnion.size)),
        statCard(text("bestStreak"), String(maxBest)),
      ),
      el("section", { className: "will-panel" },
        el("h4", null, `${text("today")} · ${today}`),
        el("p", null, `${text("pendingGood")}: ${pendingGood.length}`),
        pendingGood.length ? el("ul", { className: "will-list" }, ...pendingGood.map((h: any) => el("li", { key: h.id }, h.title))) : null,
        el("p", null, `${text("noRelapseToday")}: ${badOkToday.length} / ${badHabits.length}`),
        el("div", { className: "will-actions" },
          el("button", { className: "button secondary", onClick: () => setTab("bad") }, text("tabBad")),
          el("button", { className: "button secondary", onClick: () => setTab("good") }, text("tabGood")),
          el("a", { className: "button secondary", href: "/athlete" }, text("openAthlete")),
        ),
        el("p", { className: "will-hint" }, text("athleteLink")),
      ),
      el("section", { className: "will-panel" },
        el("h4", null, text("calendar90")),
        el("div", { className: "will-cal90" }, ...cal90.map((d) => el("span", { className: "will-cal90-cell" + (allDaysUnion.has(d) ? " has" : "") + (d === today ? " today" : ""), key: d, title: d }))),
      ),
      savings.length ? el("section", { className: "will-panel" },
        el("h4", null, text("savedMoney")),
        el("ul", { className: "will-list" }, ...savings.map((row: any) => el("li", { key: row.habitId }, `${row.title}: ${row.savedCents != null ? (row.savedCents / 100).toFixed(2) : "—"} · ${row.smokeFreeDays}`))),
      ) : null,
      goals.filter((g: any) => g.status === "active").length ? el("section", { className: "will-panel" },
        el("h4", null, text("tabGoals")),
        el("ul", { className: "will-list" }, ...goals.filter((g: any) => g.status === "active").slice(0, 5).map((g: any) => el("li", { key: g.id }, g.title))),
      ) : null,
    );
  } else if (tab === "bad" || tab === "good") {
    const kind = tab === "bad" ? "bad" : "good";
    const list = kind === "bad" ? badHabits : goodHabits;
    body = el("div", { className: "will-stack" },
      el("div", { className: "will-row" },
        el("h3", null, kind === "bad" ? text("tabBad") : text("tabGood")),
        el("button", { className: "button primary", onClick: () => openHabitForm(kind) }, text("addHabit")),
      ),
      showHabitForm && habitForm.kind === kind ? habitFormView(kind) : null,
      list.length ? list.map(habitCard) : el("p", null, text("noHabits")),
      kind === "bad" ? el("p", { className: "will-hint" }, text("alcoholWarn")) : null,
      archivedHabits.filter((h: any) => h.kind === kind).length ? el("section", { className: "will-panel" },
        el("h4", null, text("archivedList")),
        el("ul", { className: "will-list" }, ...archivedHabits.filter((h: any) => h.kind === kind).map((h: any) => el("li", { key: h.id },
          `${h.title} `,
          el("button", { className: "button secondary", onClick: () => void run(async () => { await api(`will/habits/${h.id}`, "PUT", { archived: false }); await loadAll(); }) }, text("unarchive")),
        ))),
      ) : null,
    );
  } else if (tab === "diary") {
    const scoreField = (labelKey: CopyKey, field: string) => el("label", null, text(labelKey),
      el("input", { type: "number", min: 0, max: 100, value: diaryFields[field] ?? "", onChange: (e: any) => setDiaryFields((prev: any) => ({ ...prev, [field]: e.target.value })) }));
    const textField = (labelKey: CopyKey, field: string, max: number) => el("label", null, text(labelKey),
      el("textarea", { maxLength: max, value: diaryFields[field] ?? "", onChange: (e: any) => setDiaryFields((prev: any) => ({ ...prev, [field]: e.target.value })) }));
    body = el("div", { className: "will-stack" },
      el("p", { className: "will-hint" }, text("diaryPrivate")),
      el("form", { className: "will-panel will-form", onSubmit: saveDiary },
        el("h4", null, text("tabDiary")),
        el("label", null, text("diaryDay"), el("input", { type: "date", value: diaryDay, onChange: (e: any) => setDiaryDay(e.target.value) })),
        el("div", { className: "will-grid" },
          scoreField("mood", "mood"), scoreField("wellbeing", "wellbeing"), scoreField("stress", "stress"),
          scoreField("motivationField", "motivation"), scoreField("craving", "craving"),
        ),
        textField("triggers", "triggers", 500),
        textField("notes", "notes", 1500),
        textField("wins", "wins", 800),
        textField("difficulties", "difficulties", 800),
        el("div", { className: "will-actions" },
          el("button", { className: "button primary", type: "submit", disabled: busy }, text("saveEntry")),
          diaryEntryId ? el("button", { className: "button danger", type: "button", disabled: busy, onClick: () => void run(async () => { await api(`will/diary/${diaryEntryId}`, "DELETE"); setDiaryEntryId(null); setDiaryFields({ mood: "", wellbeing: "", stress: "", motivation: "", craving: "", triggers: "", notes: "", wins: "", difficulties: "" }); await loadAll(); }) }, text("del")) : null,
        ),
      ),
      el("section", { className: "will-panel" },
        el("h4", null, text("searchDiary")),
        el("input", { value: diaryQuery, placeholder: text("searchDiary"), onChange: (e: any) => setDiaryQuery(e.target.value) }),
        el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => {
          const data: any = diaryQuery.trim() ? await api("will/diary?q=" + encodeURIComponent(diaryQuery.trim())) : await api("will/diary");
          setDiaryEntries(data.entries ?? []);
        }) }, text("searchDiary")),
        diaryEntries.length ? el("ul", { className: "will-list" }, ...diaryEntries.slice(0, 20).map((entry: any) => el("li", { key: entry.id },
          el("button", { className: "button secondary", onClick: () => setDiaryDay(entry.day) }, entry.day),
          entry.mood != null ? ` · ${text("mood")}: ${entry.mood}` : "",
          entry.notes ? ` · ${String(entry.notes).slice(0, 80)}` : "",
        ))) : el("p", null, text("noEntries")),
      ),
    );
  } else if (tab === "goals") {
    body = el("div", { className: "will-stack" },
      el("div", { className: "will-row" },
        el("h3", null, text("tabGoals")),
        el("button", { className: "button primary", onClick: () => openGoalForm() }, text("addGoal")),
      ),
      showGoalForm ? el("form", { className: "will-panel will-form", onSubmit: saveGoal },
        el("h4", null, editingGoalId ? text("editGoal") : text("addGoal")),
        el("label", null, text("titleField"), el("input", { maxLength: 120, required: true, value: goalForm.title, onChange: (e: any) => setGoalForm((p: any) => ({ ...p, title: e.target.value })) })),
        el("label", null, text("period"),
          el("select", { value: goalForm.periodDays, onChange: (e: any) => setGoalForm((p: any) => ({ ...p, periodDays: e.target.value })) },
            ...[1, 7, 14, 30, 60, 90].map((n) => el("option", { key: n, value: String(n) }, `${n}`)),
          ),
          el("input", { type: "number", min: 1, max: 3650, value: goalForm.periodDays, onChange: (e: any) => setGoalForm((p: any) => ({ ...p, periodDays: e.target.value })) })),
        el("label", null, text("criteria"), el("textarea", { maxLength: 500, value: goalForm.criteria, onChange: (e: any) => setGoalForm((p: any) => ({ ...p, criteria: e.target.value })) })),
        el("label", null, text("linkedHabit"),
          el("select", { value: goalForm.linkedHabitId, onChange: (e: any) => setGoalForm((p: any) => ({ ...p, linkedHabitId: e.target.value })) },
            el("option", { value: "" }, text("noLink")),
            ...(overview?.habits ?? []).map((h: any) => el("option", { key: h.id, value: h.id }, h.title)))),
        el("fieldset", { className: "will-fieldset" },
          el("legend", null, text("steps")),
          ...(goalForm.steps as any[]).map((step: any, idx: number) => el("div", { className: "will-row", key: idx },
            el("input", { maxLength: 120, placeholder: text("stepText"), value: step.text, onChange: (e: any) => setGoalForm((p: any) => { const steps = [...p.steps]; steps[idx] = { ...steps[idx], text: e.target.value }; return { ...p, steps }; }) }),
            el("label", { className: "will-check" }, el("input", { type: "checkbox", checked: step.done === true, onChange: (e: any) => setGoalForm((p: any) => { const steps = [...p.steps]; steps[idx] = { ...steps[idx], done: e.target.checked }; return { ...p, steps }; }) }), "✓"),
            el("button", { className: "button secondary", type: "button", onClick: () => setGoalForm((p: any) => ({ ...p, steps: p.steps.filter((_: any, i: number) => i !== idx) })) }, "×"),
          )),
          el("button", { className: "button secondary", type: "button", onClick: () => setGoalForm((p: any) => ({ ...p, steps: [...p.steps, { text: "", done: false }] })) }, text("addStep")),
        ),
        el("div", { className: "will-actions" },
          el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
          el("button", { className: "button secondary", type: "button", onClick: () => { setShowGoalForm(false); setEditingGoalId(null); } }, text("cancel")),
        ),
      ) : null,
      goals.length ? goals.map((goal: any) => {
        const steps: any[] = goal.steps ?? [];
        const doneSteps = steps.filter((s: any) => s.done).length;
        const elapsed = Math.min(goal.period_days, Math.max(0, diffDays(goal.start_day ?? today, today) + 1));
        const periodPct = goal.period_days ? Math.round((elapsed / goal.period_days) * 100) : 0;
        const statusKey: CopyKey = goal.status === "paused" ? "stPaused" : goal.status === "done" ? "stDone" : goal.status === "archived" ? "stArchived" : "stActive";
        const linked = goal.linked_habit_id ? habitById(goal.linked_habit_id) : null;
        return el("article", { className: "will-panel", key: goal.id },
          el("div", { className: "will-row" }, el("h4", null, goal.title), el("span", { className: "will-badge" }, text(statusKey))),
          goal.criteria ? el("p", null, goal.criteria) : null,
          el("p", { className: "will-hint" }, `${text("goalProgress")}: ${steps.length ? Math.round((doneSteps / steps.length) * 100) : periodPct}% · ${goal.period_days} ${text("period").split(",")[0]}${linked ? ` · ${linked.title}` : ""}`),
          steps.length ? el("ul", { className: "will-list" }, ...steps.map((s: any, i: number) => el("li", { key: i }, `${s.done ? "✓" : "○"} ${s.text}`))) : null,
          el("div", { className: "will-actions" },
            el("button", { className: "button secondary", onClick: () => openGoalForm(goal) }, text("edit")),
            goal.status === "active" ? el("button", { className: "button secondary", disabled: busy, onClick: () => void setGoalStatus(goal, "paused") }, text("pause")) : null,
            goal.status === "paused" ? el("button", { className: "button secondary", disabled: busy, onClick: () => void setGoalStatus(goal, "active") }, text("resume")) : null,
            goal.status !== "done" ? el("button", { className: "button secondary", disabled: busy, onClick: () => void setGoalStatus(goal, "done") }, text("complete")) : null,
            goal.status !== "archived" ? el("button", { className: "button secondary", disabled: busy, onClick: () => void setGoalStatus(goal, "archived") }, text("archive")) : null,
            el("button", { className: "button danger", disabled: busy, onClick: () => void run(async () => { await api(`will/goals/${goal.id}`, "DELETE"); await loadAll(); }) }, text("del")),
          ),
        );
      }) : el("p", null, text("noGoals")),
    );
  } else if (tab === "stats") {
    const countIn = (days: string[], n: number) => days.filter((d) => diffDays(d, today) >= 0 && diffDays(d, today) < n).length;
    body = el("div", { className: "will-stack" },
      el("h3", null, text("tabStats")),
      el("p", { className: "will-hint" }, text("statsTitle")),
      habits.length ? habits.map((habit: any) => {
        const days: string[] = habit.days ?? [];
        const s = streaks(days, today);
        return el("article", { className: "will-panel", key: habit.id },
          el("h4", null, habit.title),
          el("div", { className: "will-grid" },
            statCard(text("last7"), `${countIn(days, 7)} ${text("marks")}`),
            statCard(text("last30"), `${countIn(days, 30)} ${text("marks")}`),
            statCard(text("last90"), `${countIn(days, 90)} ${text("marks")}`),
            statCard(text("streak"), String(s.current)),
            statCard(text("bestStreak"), String(s.best)),
            statCard(text("percent30"), `${habit.stats?.percent30 ?? 0}%`),
          ),
        );
      }) : el("p", null, text("noHabits")),
      savings.length ? el("section", { className: "will-panel" },
        el("h4", null, text("savedMoney")),
        el("ul", { className: "will-list" }, ...savings.map((row: any) => el("li", { key: row.habitId }, `${row.title}: ${row.savedCents != null ? (row.savedCents / 100).toFixed(2) : "—"} · ${row.avoided}`))),
      ) : null,
    );
  } else if (tab === "achievements") {
    body = el("div", { className: "will-stack" },
      el("h3", null, text("tabAchievements")),
      el("div", { className: "will-grid" },
        ...achievements.map((a: any) => {
          const key = achNames[String(a.id)];
          return el("div", { className: "will-stat" + (a.achieved ? " earned" : ""), key: a.id },
            el("strong", null, key ? text(key) : String(a.id)),
            el("small", null, a.achieved ? text("achieved") : text("locked")));
        }),
      ),
    );
  } else if (tab === "ai") {
    body = el("div", { className: "will-stack" },
      el("h3", null, text("tabAi")),
      el("p", { className: "will-hint" }, text("aiDisclaimer")),
      !settings?.ai_consent && !setAiConsent ? el("section", { className: "will-panel" },
        el("p", null, text("aiConsentNeeded")),
        el("button", { className: "button primary", disabled: busy, onClick: () => void run(async () => { await api("will/settings", "PUT", { aiConsent: true }); await loadAll(); flashSaved(); }) }, text("aiConsent")),
      ) : el("section", { className: "will-panel" },
        el("div", { className: "will-ai-messages" },
          ...aiMessages.map((m, i) => el("div", { className: "will-ai-message" + (m.role === "user" ? " user" : ""), key: i }, el("p", null, m.content))),
        ),
        el("form", { className: "will-form", onSubmit: askAi },
          el("label", null, text("aiQuestion"), el("textarea", { value: aiInput, onChange: (e: any) => setAiInput(e.target.value) })),
          el("button", { className: "button primary", type: "submit", disabled: aiBusy || !aiInput.trim() }, text("aiAsk")),
        ),
      ),
    );
  } else if (tab === "settings") {
    body = el("div", { className: "will-stack" },
      el("form", { className: "will-panel will-form", onSubmit: saveSettings },
        el("h4", null, text("tabSettings")),
        el("label", { className: "will-check" }, el("input", { type: "checkbox", checked: setAiConsent, onChange: (e: any) => setSetAiConsent(e.target.checked) }), text("aiConsent")),
        el("h5", null, text("reminders")),
        el("label", { className: "will-check" }, el("input", { type: "checkbox", checked: setDiaryReminder, onChange: (e: any) => setSetDiaryReminder(e.target.checked) }), text("diaryReminder")),
        el("label", null, text("reminderTime"), el("input", { type: "time", value: setDiaryTime, onChange: (e: any) => setSetDiaryTime(e.target.value) })),
        el("label", { className: "will-check" }, el("input", { type: "checkbox", checked: setGoalReminder, onChange: (e: any) => setSetGoalReminder(e.target.checked) }), text("goalReminder")),
        el("label", { className: "will-check" }, el("input", { type: "checkbox", checked: setDayClose, onChange: (e: any) => setSetDayClose(e.target.checked) }), text("dayCloseReminder")),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
      ),
      el("section", { className: "will-panel" },
        el("p", null, text("athleteLink")),
        el("a", { className: "button secondary", href: "/athlete" }, text("openAthlete")),
      ),
    );
  }

  return el("div", { className: "will-cabinet" },
    el("div", { className: "will-head" },
      el("h2", null, text("title")),
      el("p", { className: "will-hint" }, text("slogan")),
    ),
    el("nav", { className: "will-tabs", "aria-label": text("title") },
      ...tabs.map(([key, labelKey]) => el("button", {
        className: "will-tab" + (tab === key && !selectedHabit ? " active" : ""), key,
        onClick: () => { setSelectedHabitId(null); setTab(key); },
      }, text(labelKey))),
    ),
    error ? el("p", { className: "will-error", role: "alert" }, error) : null,
    notice ? el("p", { className: "will-notice", role: "status" }, notice) : null,
    body,
  );
}
