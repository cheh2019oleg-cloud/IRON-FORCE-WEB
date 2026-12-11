import type { createElement, useEffect, useState } from "react";
import { ZERO_EXERCISES } from "./zero-catalog.js";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface CoachReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: CoachReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}
type AnyMap = Record<string, any>;

const copy: Record<string, [string, string, string, string]> = {
  title: ["COACH CENTER · Твій досвід. Їхня сила. Спільна перемога", "COACH CENTER · Your experience. Their strength. Shared victory", "COACH CENTER · Твой опыт. Их сила. Общая победа", "COACH CENTER · 你的經驗。他們的力量。共同的勝利"],
  slogan: ["Професійний кабінет тренера: спортсмени, групи, програми, календар, аналітика та IRON AI.", "Professional coach cabinet: athletes, groups, programs, calendar, analytics and IRON AI.", "Профессиональный кабинет тренера: спортсмены, группы, программы, календарь, аналитика и IRON AI.", "專業教練室：運動員、團體、課程、日曆、分析與 IRON AI。"],
  loginNeeded: ["Увійдіть як тренер, щоб відкрити COACH CENTER.", "Sign in as a coach to open COACH CENTER.", "Войдите как тренер, чтобы открыть COACH CENTER.", "請以教練身分登入以開啟 COACH CENTER。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "載入中…"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  errRate: ["Забагато дій за хвилину. Зачекайте трохи.", "Too many actions per minute. Wait a moment.", "Слишком много действий в минуту. Подождите немного.", "操作過於頻繁，請稍候。"],
  errConflict: ["Дія недоступна в поточному стані або вже виконана.", "This action is not available in the current state or already done.", "Действие недоступно в текущем состоянии или уже выполнено.", "目前狀態無法執行或已完成。"],
  errInvalid: ["Перевірте введені дані.", "Please check the entered data.", "Проверьте введённые данные.", "請檢查輸入資料。"],
  errRole: ["Недостатньо прав для цієї дії.", "You do not have permission for this action.", "Недостаточно прав для этого действия.", "權限不足。"],
  errMinor: ["Неповнолітнього можна запросити лише через вашу кімнату IRON ROOM.", "A minor can only be invited through your IRON ROOM.", "Несовершеннолетнего можно пригласить только через вашу комнату IRON ROOM.", "未成年者只能透過您的 IRON ROOM 邀請。"],
  errConsent: ["Спортсмен не надав відповідної згоди.", "The athlete has not granted the required consent.", "Спортсмен не дал соответствующего согласия.", "運動員尚未同意此存取。"],
  tabOverview: ["Огляд", "Overview", "Обзор", "總覽"],
  tabClients: ["Мої спортсмени", "My athletes", "Мои спортсмены", "我的運動員"],
  tabGroups: ["Спортивні групи", "Sport groups", "Спортивные группы", "運動團體"],
  tabPrograms: ["Тренувальні програми", "Training programs", "Тренировочные программы", "訓練課程"],
  tabBuilder: ["Конструктор тренувань", "Workout builder", "Конструктор тренировок", "訓練設計師"],
  tabCalendar: ["Календар", "Calendar", "Календарь", "日曆"],
  tabAttendance: ["Відвідуваність", "Attendance", "Посещаемость", "出席紀錄"],
  tabAnalytics: ["Аналітика", "Analytics", "Аналитика", "分析"],
  tabReports: ["Звіти", "Reports", "Отчёты", "報告"],
  tabAi: ["IRON AI — помічник тренера", "IRON AI — coach assistant", "IRON AI — помощник тренера", "IRON AI — 教練助理"],
  tabComms: ["Комунікація", "Communication", "Коммуникация", "溝通"],
  tabCompetitions: ["Змагання та марафони", "Competitions & marathons", "Соревнования и марафоны", "競賽與馬拉松"],
  tabRoom: ["Мій IRON ROOM", "My IRON ROOM", "Мой IRON ROOM", "我的 IRON ROOM"],
  tabProfile: ["Професійний профіль", "Professional profile", "Профессиональный профиль", "專業檔案"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  activeClients: ["Активні клієнти", "Active clients", "Активные клиенты", "活躍客戶"],
  groupsWord: ["Групи", "Groups", "Группы", "團體"],
  todaySessions: ["Сьогодні занять", "Sessions today", "Сеансов сегодня", "今日課程"],
  overdue: ["Прострочені призначення", "Overdue assignments", "Просроченные назначения", "逾期指派"],
  newReports: ["Нові звіти", "New reports", "Новые отчёты", "新報告"],
  joinRequests: ["Запити на приєднання", "Join requests", "Запросы на присоединение", "加入請求"],
  unread: ["Непрочитані сповіщення", "Unread notifications", "Непрочитанные уведомления", "未讀通知"],
  activeMarathons: ["Активні марафони", "Active marathons", "Активные марафоны", "進行中的馬拉松"],
  activeCompetitions: ["Активні змагання", "Active competitions", "Активные соревнования", "進行中的競賽"],
  upcoming: ["Найближчі заняття", "Upcoming sessions", "Ближайшие занятия", "即將舉行的課程"],
  workStats: ["Статистика роботи", "Work statistics", "Статистика работы", "工作統計"],
  aiRecs: ["Рекомендації IRON AI", "IRON AI recommendations", "Рекомендации IRON AI", "IRON AI 建議"],
  quickActions: ["Швидкі дії", "Quick actions", "Быстрые действия", "快速操作"],
  qaAddAthlete: ["Додати спортсмена", "Add athlete", "Добавить спортсмена", "新增運動員"],
  qaProgram: ["Створити програму", "Create program", "Создать программу", "建立課程"],
  qaAssign: ["Призначити тренування", "Assign workout", "Назначить тренировку", "指派訓練"],
  qaSchedule: ["Запланувати заняття", "Schedule session", "Запланировать занятие", "排定課程"],
  qaGroup: ["Створити групу", "Create group", "Создать группу", "建立團體"],
  qaMarathon: ["Створити марафон", "Create marathon", "Создать марафон", "建立馬拉松"],
  qaRoom: ["Відкрити IRON ROOM", "Open IRON ROOM", "Открыть IRON ROOM", "開啟 IRON ROOM"],
  qaReport: ["Сформувати звіт", "Make report", "Сформировать отчёт", "建立報告"],
  search: ["Пошук", "Search", "Поиск", "搜尋"],
  stateWord: ["Стан", "State", "Статус", "狀態"],
  allWord: ["Усі", "All", "Все", "全部"],
  inviteAthlete: ["Запросити спортсмена (ID користувача)", "Invite athlete (user ID)", "Пригласить спортсмена (ID пользователя)", "邀請運動員（使用者 ID）"],
  invite: ["Запросити", "Invite", "Пригласить", "邀請"],
  accept: ["Прийняти", "Accept", "Принять", "接受"],
  decline: ["Відхилити", "Decline", "Отклонить", "拒絕"],
  pause: ["Призупинити", "Pause", "Приостановить", "暫停"],
  archive: ["Архівувати", "Archive", "Архивировать", "封存"],
  endCollab: ["Припинити співпрацю", "End collaboration", "Прекратить сотрудничество", "結束合作"],
  details: ["Деталі", "Details", "Подробнее", "詳情"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  notesWord: ["Нотатки тренера", "Coach notes", "Заметки тренера", "教練備註"],
  consentWord: ["Згоди спортсмена", "Athlete consents", "Согласия спортсмена", "運動員同意"],
  locked: ["Немає доступу без відповідної згоди спортсмена.", "No access without the athlete's corresponding consent.", "Нет доступа без соответствующего согласия спортсмена.", "未經運動員同意無法存取。"],
  catProfile: ["Профіль і обмеження", "Profile & limitations", "Профиль и ограничения", "檔案與限制"],
  catTraining: ["Тренування", "Training", "Тренировки", "訓練"],
  catBody: ["Виміри тіла", "Body measurements", "Замеры тела", "身體測量"],
  catRecovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
  catAttendance: ["Відвідуваність", "Attendance", "Посещаемость", "出席"],
  createGroup: ["Створити групу", "Create group", "Создать группу", "建立團體"],
  groupName: ["Назва групи", "Group name", "Название группы", "團體名稱"],
  direction: ["Напрямок", "Direction", "Направление", "方向"],
  levelWord: ["Рівень", "Level", "Уровень", "程度"],
  members: ["Учасники", "Members", "Участники", "成員"],
  createProgram: ["Створити програму", "Create program", "Создать программу", "建立課程"],
  programTitle: ["Назва програми", "Program title", "Название программы", "課程名稱"],
  kindWord: ["Тип", "Type", "Тип", "類型"],
  durationDays: ["Тривалість (днів)", "Duration (days)", "Длительность (дней)", "持續天數"],
  goalWord: ["Мета", "Goal", "Цель", "目標"],
  duplicate: ["Копіювати", "Duplicate", "Дублировать", "複製"],
  template: ["Шаблон", "Template", "Шаблон", "範本"],
  versions: ["Версії", "Versions", "Версии", "版本"],
  activate: ["Активувати", "Activate", "Активировать", "啟用"],
  finishProgram: ["Завершити", "Finish", "Завершить", "完成"],
  pauseProgram: ["Призупинити", "Pause", "Приостановить", "暫停"],
  assignWorkout: ["Призначити тренування", "Assign workout", "Назначить тренировку", "指派訓練"],
  assignTo: ["Призначити спортсмену (ID)", "Assign to athlete (ID)", "Назначить спортсмену (ID)", "指派給運動員（ID）"],
  orRoom: ["Або групі (ID кімнати)", "Or group (room ID)", "Или группе (ID комнаты)", "或團體（房間 ID）"],
  scheduledOn: ["Дата виконання", "Scheduled date", "Дата выполнения", "排定日期"],
  instructions: ["Інструкції", "Instructions", "Инструкции", "說明"],
  builderTitle: ["Назва тренування", "Workout title", "Название тренировки", "訓練名稱"],
  warmup: ["Розминка", "Warm-up", "Разминка", "熱身"],
  mainPart: ["Основна частина", "Main part", "Основная часть", "主要部分"],
  cooldown: ["Завершальна частина", "Cool-down", "Завершающая часть", "收操"],
  exercise: ["Вправа", "Exercise", "Упражнение", "動作"],
  sets: ["Підходи", "Sets", "Подходы", "組數"],
  reps: ["Повторення", "Reps", "Повторения", "次數"],
  weightKg: ["Вага (кг)", "Weight (kg)", "Вес (кг)", "重量（公斤）"],
  restSec: ["Відпочинок (с)", "Rest (sec)", "Отдых (с)", "休息（秒）"],
  plannedMin: ["Планова тривалість (хв)", "Planned minutes", "Плановая длительность (мин)", "預期時長（分）"],
  addExercise: ["Додати вправу", "Add exercise", "Добавить упражнение", "新增動作"],
  saveWorkout: ["Зберегти тренування", "Save workout", "Сохранить тренировку", "儲存訓練"],
  saveAsTemplate: ["Зберегти як шаблон", "Save as template", "Сохранить как шаблон", "存為範本"],
  remove: ["Видалити", "Remove", "Удалить", "移除"],
  createSession: ["Створити заняття", "Create session", "Создать занятие", "建立課程"],
  sessionTitle: ["Назва заняття", "Session title", "Название занятия", "課程名稱"],
  startsAt: ["Початок", "Starts", "Начало", "開始"],
  endsAt: ["Завершення", "Ends", "Завершение", "結束"],
  cancelSession: ["Скасувати", "Cancel", "Отменить", "取消"],
  overlaps: ["Накладання", "Overlaps", "Пересечения", "時間重疊"],
  markAttendance: ["Відмітити відвідуваність", "Mark attendance", "Отметить посещаемость", "記錄出席"],
  present: ["Присутній", "Present", "Присутствует", "出席"],
  absent: ["Відсутній", "Absent", "Отсутствует", "缺席"],
  late: ["Запізнився", "Late", "Опоздал", "遲到"],
  selfDone: ["Виконано самостійно", "Done independently", "Выполнено самостоятельно", "自行完成"],
  analyticsFor: ["Аналітика спортсмена", "Athlete analytics", "Аналитика спортсмена", "運動員分析"],
  daysWord: ["Період (днів)", "Period (days)", "Период (дней)", "期間（天）"],
  completion: ["Виконання призначень", "Assignment completion", "Выполнение назначений", "指派完成率"],
  sessionsWord: ["Тренування", "Workouts", "Тренировки", "訓練"],
  minutesWord: ["Хвилини", "Minutes", "Минуты", "分鐘"],
  recordsWord: ["Персональні рекорди", "Personal records", "Личные рекорды", "個人紀錄"],
  generateReport: ["Сформувати звіт", "Generate report", "Сформировать отчёт", "產生報告"],
  reportKind: ["Тип звіту", "Report type", "Тип отчёта", "報告類型"],
  periodStart: ["Початок періоду", "Period start", "Начало периода", "期間開始"],
  periodEnd: ["Кінець періоду", "Period end", "Конец периода", "期間結束"],
  sendReport: ["Надіслати спортсмену", "Send to athlete", "Отправить спортсмену", "寄送給運動員"],
  printReport: ["Друк", "Print", "Печать", "列印"],
  commentWord: ["Коментар тренера", "Coach comment", "Комментарий тренера", "教練評語"],
  aiInsights: ["Висновки IRON AI (детерміновано, за фактами)", "IRON AI insights (deterministic, factual)", "Выводы IRON AI (детерминированно, по фактам)", "IRON AI 洞察（確定性，依事實）"],
  aiDraftSummary: ["Чернетка звіту", "Summary draft", "Черновик отчёта", "摘要草稿"],
  aiDraftProgram: ["Чернетка програми", "Program draft", "Черновик программы", "課程草稿"],
  aiDraftPlan: ["План занять", "Session plan", "План занятий", "課程計畫"],
  applyDraft: ["Застосувати чернетку", "Apply draft", "Применить черновик", "套用草稿"],
  discardDraft: ["Відхилити чернетку", "Discard draft", "Отклонить черновик", "捨棄草稿"],
  draftsWord: ["Чернетки IRON AI", "IRON AI drafts", "Черновики IRON AI", "IRON AI 草稿"],
  commNote: ["Листування відбувається через чинний IRON SOCIAL — окремої системи повідомлень немає.", "Messaging uses the existing IRON SOCIAL — there is no separate messaging system.", "Переписка идёт через существующий IRON SOCIAL — отдельной системы сообщений нет.", "訊息功能使用既有的 IRON SOCIAL，沒有獨立的訊息系統。"],
  messageWord: ["Повідомлення", "Message", "Сообщение", "訊息"],
  sendWord: ["Надіслати", "Send", "Отправить", "送出"],
  writeMessage: ["Написати спортсмену", "Message an athlete", "Написать спортсмену", "寫訊息給運動員"],
  competitionsNote: ["Змагання та марафони організовуються через завершений IRON ARENA, екологічні заходи — через IRON ECO.", "Competitions and marathons are organized through the completed IRON ARENA, eco events through IRON ECO.", "Соревнования и марафоны организуются через завершённый IRON ARENA, эко-мероприятия — через IRON ECO.", "競賽與馬拉松透過已完成的 IRON ARENA 舉辦，環保活動透過 IRON ECO 舉辦。"],
  createMarathon: ["Створити марафон (ARENA)", "Create marathon (ARENA)", "Создать марафон (ARENA)", "建立馬拉松（ARENA）"],
  roomNote: ["Керування доступом, оголошення та матеріали — чинний IRON ROOM; повна фіналізація кімнати буде окремим завданням.", "Access management, announcements and materials — the existing IRON ROOM; full room finalization will be a separate task.", "Управление доступом, объявления и материалы — существующий IRON ROOM; полная финализация комнаты будет отдельной задачей.", "存取管理、公告與資料使用既有的 IRON ROOM；房間完整定版將另行處理。"],
  rotateInvite: ["Оновити код запрошення", "Rotate invite code", "Обновить код приглашения", "更新邀請碼"],
  inviteCode: ["Код запрошення", "Invite code", "Код приглашения", "邀請碼"],
  profilePhoto: ["Фотографія (до 256 КБ)", "Photo (up to 256 KB)", "Фото (до 256 КБ)", "照片（至多 256 KB）"],
  specialty: ["Спеціалізація", "Specialty", "Специализация", "專長"],
  bioWord: ["Професійний опис", "Professional bio", "Профессиональное описание", "專業簡介"],
  experience: ["Досвід (років)", "Experience (years)", "Опыт (лет)", "經驗（年）"],
  education: ["Освіта", "Education", "Образование", "學歷"],
  qualification: ["Кваліфікація", "Qualification", "Квалификация", "資格"],
  certificates: ["Сертифікати (текстом)", "Certificates (text)", "Сертификаты (текстом)", "證照（文字）"],
  directions: ["Напрямки (через кому)", "Directions (comma separated)", "Направления (через запятую)", "方向（以逗號分隔）"],
  formats: ["Формати роботи (через кому)", "Work formats (comma separated)", "Форматы работы (через запятую)", "工作形式（以逗號分隔）"],
  accepting: ["Доступний для нових клієнтів", "Accepting new clients", "Доступен для новых клиентов", "接受新客戶"],
  contactEmail: ["Робочий email", "Work email", "Рабочий email", "工作電子郵件"],
  contactPhone: ["Робочий телефон", "Work phone", "Рабочий телефон", "工作電話"],
  publicPreview: ["Попередній перегляд публічного профілю", "Public profile preview", "Предпросмотр публичного профиля", "公開檔案預覽"],
  noVerifiedBadge: ["Статус «перевірений тренер» не присвоюється без фактичної перевірки.", "The “verified coach” status is not granted without actual verification.", "Статус «проверенный тренер» не присваивается без фактической проверки.", "未經實際驗證不會授予「已驗證教練」身分。"],
  settingsNote: ["Сповіщення про результати і видимість профілю. Згоди спортсменів керуються самими спортсменами та припиняються миттєво після відкликання.", "Result notifications and profile visibility. Athlete consents are managed by athletes themselves and stop immediately upon revocation.", "Уведомления о результатах и видимость профиля. Согласия спортсменов управляются самими спортсменами и прекращаются сразу после отзыва.", "成績通知與檔案能見度。運動員同意由運動員自行管理，撤回後立即停止。"],
  notifyResults: ["Сповіщення про результати", "Result notifications", "Уведомления о результатах", "成績通知"],
  athletePanelTitle: ["Мій тренер і призначення", "My coach and assignments", "Мой тренер и назначения", "我的教練與指派"],
  athletePanelNote: ["Приймайте запрошення тренера, керуйте згодами на доступ до даних і виконуйте призначення. Відкликання згоди припиняє доступ тренера миттєво.", "Accept coach invitations, manage data-access consents and complete assignments. Revoking consent stops coach access immediately.", "Принимайте приглашения тренера, управляйте согласиями на доступ к данным и выполняйте назначения. Отзыв согласия сразу прекращает доступ тренера.", "接受教練邀請、管理資料存取同意並完成指派。撤回同意後教練存取立即停止。"],
  grantConsent: ["Надати згоду тренеру (ID)", "Grant consent to coach (ID)", "Дать согласие тренеру (ID)", "同意教練存取（ID）"],
  revokeConsent: ["Відкликати згоду", "Revoke consent", "Отозвать согласие", "撤回同意"],
  myAssignments: ["Мої призначення", "My assignments", "Мои назначения", "我的指派"],
  receive: ["Отримано", "Received", "Получено", "已收到"],
  start: ["Розпочати", "Start", "Начать", "開始"],
  complete: ["Виконати", "Complete", "Выполнить", "完成"],
  actualMinutes: ["Фактичні хвилини", "Actual minutes", "Фактические минуты", "實際分鐘"],
  rpeWord: ["Складність (RPE 1–10)", "Difficulty (RPE 1–10)", "Сложность (RPE 1–10)", "難度（RPE 1–10）"],
  difficultyWord: ["Суб’єктивна складність 1–10", "Perceived difficulty 1–10", "Субъективная сложность 1–10", "主觀難度 1–10"],
  coachFeedback: ["Зворотний зв’язок тренера", "Coach feedback", "Обратная связь тренера", "教練回饋"],
  myReports: ["Звіти від тренера", "Reports from my coach", "Отчёты от тренера", "教練的報告"],
  chooseProgram: ["Програма", "Program", "Программа", "課程"],
  chooseAthlete: ["Спортсмен", "Athlete", "Спортсмен", "運動員"],
  noData: ["Поки немає даних.", "No data yet.", "Пока нет данных.", "尚無資料。"],
  clientProfileNote: ["Профіль спортсмена доступний лише за згодою.", "Athlete profile is available only with consent.", "Профиль спортсмена доступен только с согласия.", "運動員檔案僅在同意後可見。"],
  juniorNote: ["IRON JUNIOR: закриті дитячі профілі, запрошення тренером лише через кімнату, батьківська згода в чинному механізмі кімнати.", "IRON JUNIOR: closed child profiles, coach invitations only through a room, parental consent via the existing room mechanism.", "IRON JUNIOR: закрытые детские профили, приглашения тренером только через комнату, родительское согласие в существующем механизме комнаты.", "IRON JUNIOR：封閉的兒童檔案、教練只能透過房間邀請、家長同意依既有房間機制。"],
};

const insightLabels: Record<string, [string, string, string, string]> = {
  overdue_planned: ["Є прострочені призначення", "Has overdue assignments", "Есть просроченные назначения", "有逾期指派"],
  missed_recent: ["Пропущено кілька занять нещодавно", "Missed several recent sessions", "Пропущено несколько недавних занятий", "最近缺席多次"],
  no_sessions_scheduled_next7: ["Немає занять на найближчі 7 днів", "No sessions scheduled for the next 7 days", "Нет занятий на ближайшие 7 дней", "未來 7 天無排定課程"],
  load_spike: ["Різке зростання навантаження", "Sharp load increase", "Резкий рост нагрузки", "負荷大幅上升"],
  regularity_drop: ["Знизилася регулярність", "Regularity dropped", "Снизилась регулярность", "規律性下降"],
  completion_low: ["Низький відсоток виконання призначень", "Low assignment completion rate", "Низкий процент выполнения назначений", "指派完成率偏低"],
  recovery_low: ["Низькі показники відновлення", "Low recovery indicators", "Низкие показатели восстановления", "恢復指標偏低"],
};

const consentCategoryLabels: Record<string, string> = {
  profile: "catProfile", training: "catTraining", body: "catBody", recovery: "catRecovery", attendance: "catAttendance",
};

export function CoachCabinet({ react, t, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useState } = react;
  const li = Math.max(0, locales.indexOf(locale as Locale));
  const L = (key: string) => copy[key]?.[li] ?? copy[key]?.[0] ?? key;
  const insightLabel = (code: string) => insightLabels[code]?.[li] ?? code;

  const [role, setRole] = useState<string | null>(null);
  const [myName, setMyName] = useState("");
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");

  const [overview, setOverview] = useState<AnyMap | null>(null);
  const [clients, setClients] = useState<AnyMap[]>([]);
  const [clientState, setClientState] = useState("all");
  const [clientQuery, setClientQuery] = useState("");
  const [inviteUserId, setInviteUserId] = useState("");
  const [selectedClient, setSelectedClient] = useState<AnyMap | null>(null);
  const [clientNotesDraft, setClientNotesDraft] = useState("");

  const [groups, setGroups] = useState<AnyMap[]>([]);
  const [groupForm, setGroupForm] = useState<AnyMap>({ title: "", description: "", direction: "", level: "" });
  const [selectedGroup, setSelectedGroup] = useState<AnyMap | null>(null);

  const [programs, setPrograms] = useState<AnyMap[]>([]);
  const [programForm, setProgramForm] = useState<AnyMap>({ title: "", kind: "days30", durationDays: "30", goal: "" });
  const [programVersions, setProgramVersions] = useState<AnyMap[]>([]);
  const [assignForm, setAssignForm] = useState<AnyMap>({ programId: "", athleteId: "", roomId: "", scheduledOn: new Date().toISOString().slice(0, 10), instructions: "" });
  const [assignments, setAssignments] = useState<AnyMap[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<AnyMap | null>(null);
  const [feedbackBody, setFeedbackBody] = useState("");

  const emptyRow = () => ({ exercise: ZERO_EXERCISES[0]?.id ?? "squat", sets: "3", reps: "8", weightKg: "", restSec: "60" });
  const [builder, setBuilder] = useState<AnyMap>({ title: "", plannedMinutes: "60", notes: "" });
  const [builderRows, setBuilderRows] = useState<Record<string, AnyMap[]>>({ warmup: [emptyRow()], main: [emptyRow(), emptyRow()], cooldown: [emptyRow()] });
  const [builderAsTemplate, setBuilderAsTemplate] = useState(false);

  const [calendarItems, setCalendarItems] = useState<AnyMap[]>([]);
  const [calForm, setCalForm] = useState<AnyMap>({ title: "", kind: "session", startsAt: "", endsAt: "", athleteId: "", roomId: "", timezone: "Europe/Kyiv" });
  const [attendanceList, setAttendanceList] = useState<AnyMap[]>([]);
  const [attForm, setAttForm] = useState<AnyMap>({ calendarEventId: "", athleteId: "", status: "present", note: "" });
  const [attStats, setAttStats] = useState<AnyMap[]>([]);

  const [analyticsAthlete, setAnalyticsAthlete] = useState("");
  const [analyticsDays, setAnalyticsDays] = useState("30");
  const [analytics, setAnalytics] = useState<AnyMap | null>(null);

  const [reports, setReports] = useState<AnyMap[]>([]);
  const [reportForm, setReportForm] = useState<AnyMap>({
    kind: "weekly", athleteId: "", roomId: "", periodStart: new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10),
    periodEnd: new Date().toISOString().slice(0, 10), title: "",
  });
  const [selectedReport, setSelectedReport] = useState<AnyMap | null>(null);
  const [reportComment, setReportComment] = useState("");

  const [insights, setInsights] = useState<AnyMap[]>([]);
  const [drafts, setDrafts] = useState<AnyMap[]>([]);
  const [aiAthlete, setAiAthlete] = useState("");
  const [aiProgram, setAiProgram] = useState("");

  const [conversations, setConversations] = useState<AnyMap[]>([]);
  const [activeConv, setActiveConv] = useState<AnyMap | null>(null);
  const [convMessages, setConvMessages] = useState<AnyMap[]>([]);
  const [convDraft, setConvDraft] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState<AnyMap[]>([]);

  const [arenaMine, setArenaMine] = useState<AnyMap[]>([]);
  const [ecoMine, setEcoMine] = useState<AnyMap[]>([]);
  const [marathonForm, setMarathonForm] = useState<AnyMap>({ title: "", startsOn: "", endsOn: "", targetValue: "" });

  const [rooms, setRooms] = useState<AnyMap[]>([]);
  const [centerProfile, setCenterProfile] = useState<AnyMap | null>(null);
  const [profileForm, setProfileForm] = useState<AnyMap>({
    specialty: "", bio: "", experienceYears: "0", education: "", qualification: "", certificates: "",
    directions: "", formats: "", contactEmail: "", contactPhone: "", acceptingClients: true, notifyResults: true, photoData: null,
  });

  // Athlete panel state
  const [relations, setRelations] = useState<AnyMap[]>([]);
  const [myAssignments, setMyAssignments] = useState<AnyMap[]>([]);
  const [myReports, setMyReports] = useState<AnyMap[]>([]);
  const [consentCoachId, setConsentCoachId] = useState("");
  const [consentCats, setConsentCats] = useState<Record<string, boolean>>({ profile: true, training: true, body: false, recovery: false, attendance: false });
  const [completeForms, setCompleteForms] = useState<Record<string, AnyMap>>({});

  const mapError = (e: unknown) => {
    const msg = String((e as { message?: string })?.message ?? e ?? "");
    if (msg.includes("rate")) return L("errRate");
    if (msg.includes("conflict")) return L("errConflict");
    if (msg.includes("minor")) return L("errMinor");
    if (msg.includes("consent")) return L("errConsent");
    if (msg.includes("role")) return L("errRole");
    if (msg.includes("invalid")) return L("errInvalid");
    return L("errorGeneric");
  };
  const get = async (path: string) => api("coach/" + path) as Promise<any>;
  async function act(fn: () => Promise<void>, okKey = "saved") {
    setBusy(true); setError(""); setFlash("");
    try { await fn(); setFlash(L(okKey)); }
    catch (e) { setError(mapError(e)); }
    finally { setBusy(false); }
  }
  const textInput = (value: string, onChange: (v: string) => void, extra: AnyMap = {}) =>
    el("input", { ...extra, value: value ?? "", onChange: (e: { target: HTMLInputElement }) => onChange(e.target.value) });
  const select = (value: string, onChange: (v: string) => void, options: string[], labels?: (o: string) => string) =>
    el("select", { value: value ?? "", onChange: (e: { target: HTMLSelectElement }) => onChange(e.target.value) },
      options.map((o) => el("option", { key: o, value: o }, labels ? labels(o) : o)));
  const field = (label: string, node: any, key: string) => el("label", { key, className: "coach-field" }, el("span", null, label), node);
  const dateFmt = (ts: number) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(ts)); } catch { return new Date(ts).toISOString(); } };
  const exerciseName = (id: string) => {
    const ex = ZERO_EXERCISES.find((e) => e.id === id);
    return ex ? ex.name[li] : id;
  };

  async function loadMe() {
    try {
      const data = await api("me") as AnyMap;
      const account = data.account ?? data;
      setRole(account.role ?? null);
      setMyName(account.name ?? "");
    } catch { setRole(null); }
  }
  async function loadOverview() { setOverview(await get("overview")); }
  async function loadClients() {
    const q = clientQuery.trim() ? "&q=" + encodeURIComponent(clientQuery.trim()) : "";
    setClients((await get(`clients?state=${clientState}${q}`)).clients ?? []);
  }
  async function loadGroups() { setGroups((await get("groups")).groups ?? []); }
  async function loadPrograms() { setPrograms((await get("programs")).programs ?? []); }
  async function loadAssignments() {
    const data = await get("assignments?limit=50");
    setAssignments(data.assignments ?? []);
    const full: AnyMap[] = [];
    for (const a of (data.assignments ?? []).slice(0, 20)) {
      try { full.push((await get(`assignments/${a.id}`)).assignment); } catch { full.push(a); }
    }
    setAssignments(full);
  }
  async function loadCalendar() {
    const from = Date.now() - 7 * 864e5, to = Date.now() + 30 * 864e5;
    setCalendarItems((await get(`calendar?from=${from}&to=${to}`)).items ?? []);
  }
  async function loadAttendance() {
    setAttendanceList((await get("attendance")).attendance ?? []);
    setAttStats((await get("attendance/stats?days=30")).stats ?? []);
  }
  async function loadReports() { setReports((await get("reports")).reports ?? []); }
  async function loadAi() {
    setInsights((await get("ai/insights")).insights ?? []);
    setDrafts((await get("ai/drafts")).drafts ?? []);
  }
  async function loadRooms() { setRooms((await get("room")).rooms ?? []); }
  async function loadProfile() {
    const data = await get("center-profile");
    const p = data.profile ?? {};
    setCenterProfile(p);
    setProfileForm({
      specialty: p.specialty ?? "", bio: p.bio ?? "", experienceYears: String(p.experienceYears ?? 0),
      education: p.education ?? "", qualification: p.qualification ?? "", certificates: p.certificates ?? "",
      directions: (p.directions ?? []).join(", "), formats: (p.formats ?? []).join(", "),
      contactEmail: p.contactEmail ?? "", contactPhone: p.contactPhone ?? "",
      acceptingClients: p.acceptingClients !== false, notifyResults: p.notifyResults !== false, photoData: p.photoData ?? null,
    });
  }
  async function loadAthletePanel() {
    setRelations((await get("clients/invited-to-me")).relations ?? []);
    setMyAssignments((await get("assignments/mine?limit=50")).assignments ?? []);
    setMyReports((await get("reports/mine")).reports ?? []);
    try { setConsentsMine((await get("consents/mine")).consents ?? []); } catch { setConsentsMine([]); }
  }
  const [consentsMine, setConsentsMine] = useState<AnyMap[]>([]);

  useEffect(() => {
    if (!accountId) return;
    void loadMe();
  }, [accountId]);
  useEffect(() => {
    if (!accountId || !role) return;
    if (role === "athlete") { void loadAthletePanel(); return; }
    if (role !== "coach") return;
    void loadOverview(); void loadClients(); void loadGroups(); void loadPrograms(); void loadCalendar();
    void loadAttendance(); void loadReports(); void loadAi(); void loadRooms(); void loadProfile(); void loadAssignments();
  }, [accountId, role]);

  if (!accountId) {
    return el("section", { className: "coach-cabinet" },
      el("h2", null, L("title")),
      el("p", null, L("slogan")),
      el("p", null, L("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, L("login")),
    );
  }
  if (!role) return el("section", { className: "coach-cabinet" }, el("p", null, L("loading")));

  const activeClientsList = clients.filter((c) => ["active", "paused"].includes(c.status));
  const coachTabs: [string, string][] = [
    ["overview", L("tabOverview")], ["clients", L("tabClients")], ["groups", L("tabGroups")],
    ["programs", L("tabPrograms")], ["builder", L("tabBuilder")], ["calendar", L("tabCalendar")],
    ["attendance", L("tabAttendance")], ["analytics", L("tabAnalytics")], ["reports", L("tabReports")],
    ["ai", L("tabAi")], ["comms", L("tabComms")], ["competitions", L("tabCompetitions")],
    ["room", L("tabRoom")], ["profile", L("tabProfile")], ["settings", L("tabSettings")],
  ];

  function statCard(label: string, value: any) {
    return el("div", { key: label, className: "coach-stat" }, el("strong", null, String(value ?? 0)), el("span", null, label));
  }

  function overviewView() {
    const ov = overview;
    const counts = ov?.counts ?? {};
    return el("div", null,
      el("div", { className: "coach-grid" },
        statCard(L("activeClients"), counts.activeClients),
        statCard(L("groupsWord"), counts.groups),
        statCard(L("todaySessions"), counts.todaySessions),
        statCard(L("overdue"), counts.overdueAssignments),
        statCard(L("newReports"), counts.newReports),
        statCard(L("joinRequests"), counts.joinRequests),
        statCard(L("unread"), counts.unreadNotifications),
        statCard(L("activeMarathons"), counts.activeMarathons),
        statCard(L("activeCompetitions"), counts.activeCompetitions),
      ),
      el("h3", null, L("quickActions")),
      el("div", { className: "coach-actions" },
        el("button", { className: "button primary", onClick: () => setTab("clients") }, L("qaAddAthlete")),
        el("button", { className: "button secondary", onClick: () => setTab("builder") }, L("qaProgram")),
        el("button", { className: "button secondary", onClick: () => setTab("programs") }, L("qaAssign")),
        el("button", { className: "button secondary", onClick: () => setTab("calendar") }, L("qaSchedule")),
        el("button", { className: "button secondary", onClick: () => setTab("groups") }, L("qaGroup")),
        el("button", { className: "button secondary", onClick: () => setTab("competitions") }, L("qaMarathon")),
        el("button", { className: "button secondary", onClick: () => setTab("room") }, L("qaRoom")),
        el("button", { className: "button secondary", onClick: () => setTab("reports") }, L("qaReport")),
      ),
      el("h3", null, L("upcoming")),
      (ov?.upcomingSessions ?? []).length
        ? el("ul", { className: "coach-list" }, (ov?.upcomingSessions as AnyMap[]).map((s: AnyMap) =>
            el("li", { key: s.id }, `${s.title} · ${dateFmt(s.startsAt)}`)))
        : el("p", { className: "coach-empty" }, L("noData")),
      el("h3", null, L("workStats")),
      ov ? el("p", null, `${L("tabPrograms")}: ${ov.workStats?.assignmentsCreated7d ?? 0} · ${L("newReports")}: ${ov.workStats?.completions7d ?? 0} · ${L("tabAttendance")}: ${ov.workStats?.attendanceRate30d ?? "—"}%`)
        : el("p", { className: "coach-empty" }, L("loading")),
      el("h3", null, L("aiRecs")),
      (ov?.aiRecommendations ?? []).length
        ? el("ul", { className: "coach-list" }, (ov?.aiRecommendations as AnyMap[]).map((i: AnyMap, ix: number) =>
            el("li", { key: String(ix) }, insightLabel(i.code))))
        : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  async function openClientCard(athleteId: string) {
    const data = await get(`clients/${athleteId}`);
    setSelectedClient(data);
    setClientNotesDraft(data.notes ?? "");
  }

  function clientsView() {
    return el("div", null,
      el("div", { className: "coach-form" },
        field(L("inviteAthlete"), textInput(inviteUserId, setInviteUserId), "inv"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/clients/invite", "POST", { userId: inviteUserId.trim() });
          setInviteUserId(""); await loadClients(); await loadOverview();
        }) }, L("invite")),
        field(L("search"), textInput(clientQuery, setClientQuery), "cq"),
        field(L("stateWord"), select(clientState, setClientState, ["all", "active", "paused", "invited", "requested", "archived", "ended"]), "cs"),
        el("button", { className: "button secondary", onClick: () => void loadClients() }, L("search")),
      ),
      clients.length ? el("div", { className: "coach-grid" }, clients.map((c) => el("article", { key: c.athleteId, className: "coach-card" },
        el("h4", null, c.name),
        el("p", { className: "coach-meta" }, `${c.status} · ${L("newReports")}: ${c.doneCount ?? 0}${c.lastWorkoutDay ? " · " + c.lastWorkoutDay : ""}`),
        el("p", { className: "coach-meta" }, `${L("consentWord")}: ${(c.consent?.categories ?? []).map((cat: string) => L(consentCategoryLabels[cat] ?? cat)).join(", ") || "—"}`),
        el("div", { className: "coach-actions" },
          ["active", "paused", "archived"].includes(c.status) ? el("button", { className: "button secondary", onClick: () => void act(async () => { await openClientCard(c.athleteId); }) }, L("details")) : null,
          c.status === "requested" ? el("span", null,
            el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${c.athleteId}/decide`, "POST", { decision: "accept" }); await loadClients(); }) }, L("accept")),
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${c.athleteId}/decide`, "POST", { decision: "decline" }); await loadClients(); }) }, L("decline")),
          ) : null,
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      selectedClient ? el("section", { className: "coach-detail" },
        el("div", { className: "coach-detail-head" },
          el("h3", null, selectedClient.client?.name ?? ""),
          el("button", { className: "button secondary", onClick: () => setSelectedClient(null) }, L("remove"))),
        el("p", { className: "coach-meta" }, `${selectedClient.client?.status} · ${selectedClient.client?.ageGroup ?? ""}${selectedClient.client?.ageUnknown ? " (ageUnknown)" : ""}`),
        el("h4", null, L("catProfile")),
        selectedClient.profile ? el("pre", null, JSON.stringify(selectedClient.profile, null, 1)) : el("p", { className: "coach-empty" }, L("locked")),
        el("h4", null, L("catTraining")),
        selectedClient.training ? el("div", null,
          el("p", null, `${L("sessionsWord")}: ${selectedClient.training.totals?.sessions ?? 0} · ${L("minutesWord")}: ${selectedClient.training.totals?.minutes ?? 0}`),
          el("ul", { className: "coach-list" }, (selectedClient.training.recentWorkouts ?? []).map((w: AnyMap) =>
            el("li", { key: w.id }, `${w.title} · ${w.completedOn} · ${w.minutes} min${w.rpe ? " · RPE " + w.rpe : ""}`))),
          el("h5", null, L("recordsWord")),
          el("ul", { className: "coach-list" }, (selectedClient.training.personalRecords ?? []).map((r: AnyMap, ix: number) =>
            el("li", { key: String(ix) }, `${exerciseName(r.exerciseId)}: ${r.maxWeightGrams ? (r.maxWeightGrams / 1000) + " kg" : ""} ${r.maxReps ? "×" + r.maxReps : ""}`))),
        ) : el("p", { className: "coach-empty" }, L("locked")),
        el("h4", null, L("catBody")),
        selectedClient.body ? el("pre", null, JSON.stringify(selectedClient.body.latest ?? {}, null, 1)) : el("p", { className: "coach-empty" }, L("locked")),
        el("h4", null, L("catRecovery")),
        selectedClient.recovery ? el("p", null, `${L("sessionsWord")}: ${selectedClient.recovery.checkins ?? 0} · ${selectedClient.recovery.avgWellbeing ?? "—"}`) : el("p", { className: "coach-empty" }, L("locked")),
        el("h4", null, L("catAttendance")),
        selectedClient.attendance ? el("pre", null, JSON.stringify(selectedClient.attendance, null, 1)) : el("p", { className: "coach-empty" }, L("locked")),
        el("h4", null, L("notesWord")),
        field(L("notesWord"), textInput(clientNotesDraft, setClientNotesDraft), "notes"),
        el("div", { className: "coach-actions" },
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            await api(`coach/clients/${selectedClient.client.id}/notes`, "PUT", { notes: clientNotesDraft });
          }) }, L("save")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${selectedClient.client.id}/status`, "PUT", { status: "paused" }); await loadClients(); await openClientCard(selectedClient.client.id); }) }, L("pause")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${selectedClient.client.id}/status`, "PUT", { status: "archived" }); await loadClients(); await openClientCard(selectedClient.client.id); }) }, L("archive")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${selectedClient.client.id}/status`, "PUT", { status: "ended" }); setSelectedClient(null); await loadClients(); }) }, L("endCollab")),
        ),
      ) : null,
    );
  }

  function groupsView() {
    return el("div", null,
      el("h3", null, L("createGroup")),
      el("div", { className: "coach-form" },
        field(L("groupName"), textInput(groupForm.title, (v) => setGroupForm((p: AnyMap) => ({ ...p, title: v }))), "gt"),
        field(L("direction"), textInput(groupForm.direction, (v) => setGroupForm((p: AnyMap) => ({ ...p, direction: v }))), "gd"),
        field(L("levelWord"), textInput(groupForm.level, (v) => setGroupForm((p: AnyMap) => ({ ...p, level: v }))), "gl"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/groups", "POST", { title: groupForm.title, description: groupForm.description, direction: groupForm.direction, level: groupForm.level });
          setGroupForm({ title: "", description: "", direction: "", level: "" }); await loadGroups(); await loadRooms();
        }) }, L("createGroup")),
      ),
      groups.length ? el("div", { className: "coach-grid" }, groups.map((g) => el("article", { key: g.id, className: "coach-card" },
        el("h4", null, g.title),
        el("p", { className: "coach-meta" }, `${g.direction ?? ""} · ${g.level ?? ""} · ${L("members")}: ${g.memberCount ?? 0}${g.archived ? " · " + L("archive") : ""}`),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", onClick: () => act(async () => { setSelectedGroup((await get(`groups/${g.id}`))); }) }, L("details")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(`coach/groups/${g.id}`, "PUT", { archived: !g.archived }); await loadGroups();
          }) }, g.archived ? L("activate") : L("archive")),
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      selectedGroup ? el("section", { className: "coach-detail" },
        el("h3", null, selectedGroup.group?.title ?? ""),
        el("p", { className: "coach-meta" }, `${L("members")}: ${(selectedGroup.members ?? []).length}`),
        el("ul", { className: "coach-list" }, (selectedGroup.members ?? []).map((m: AnyMap) =>
          el("li", { key: m.id }, `${m.name} · ${m.clientStatus ?? ""} · ${(m.consentCategories ?? []).join(", ")}`))),
        el("h4", null, L("upcoming")),
        el("ul", { className: "coach-list" }, [...(selectedGroup.upcomingRoomSessions ?? []), ...(selectedGroup.upcomingEvents ?? [])].map((s: AnyMap, ix: number) =>
          el("li", { key: String(ix) }, `${s.title} · ${dateFmt(s.startsAt)}`))),
      ) : null,
    );
  }

  function builderRowsEditor(section: string) {
    const rows: AnyMap[] = builderRows[section] ?? [];
    const update = (ix: number, key: string, value: string) =>
      setBuilderRows((prev) => ({ ...prev, [section]: prev[section].map((r, i) => i === ix ? { ...r, [key]: value } : r) }));
    return el("div", null,
      rows.map((r, ix) => el("div", { key: String(ix), className: "coach-row" },
        select(r.exercise, (v) => update(ix, "exercise", v), ZERO_EXERCISES.map((e) => e.id), (id) => exerciseName(id)),
        field(L("sets"), textInput(r.sets, (v) => update(ix, "sets", v), { inputMode: "numeric" }), "s" + ix),
        field(L("reps"), textInput(r.reps, (v) => update(ix, "reps", v), { inputMode: "numeric" }), "r" + ix),
        field(L("weightKg"), textInput(r.weightKg, (v) => update(ix, "weightKg", v), { inputMode: "decimal" }), "w" + ix),
        field(L("restSec"), textInput(r.restSec, (v) => update(ix, "restSec", v), { inputMode: "numeric" }), "rest" + ix),
        el("button", { className: "button secondary", onClick: () => setBuilderRows((prev) => ({ ...prev, [section]: prev[section].filter((_, i) => i !== ix) })) }, L("remove")),
      )),
      el("button", { className: "button secondary", onClick: () => setBuilderRows((prev) => ({ ...prev, [section]: [...prev[section], emptyRow()] })) }, L("addExercise")),
    );
  }

  function builderView() {
    return el("div", null,
      el("div", { className: "coach-form" },
        field(L("builderTitle"), textInput(builder.title, (v) => setBuilder((p: AnyMap) => ({ ...p, title: v }))), "bt"),
        field(L("plannedMin"), textInput(builder.plannedMinutes, (v) => setBuilder((p: AnyMap) => ({ ...p, plannedMinutes: v }))), "bp"),
        el("h4", null, L("warmup")), builderRowsEditor("warmup"),
        el("h4", null, L("mainPart")), builderRowsEditor("main"),
        el("h4", null, L("cooldown")), builderRowsEditor("cooldown"),
        el("label", { className: "coach-check" },
          el("input", { type: "checkbox", checked: builderAsTemplate, onChange: (e: { target: HTMLInputElement }) => setBuilderAsTemplate(e.target.checked) }),
          el("span", null, L("saveAsTemplate"))),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          const toItems = (rows: AnyMap[]) => rows.map((r) => ({
            exercise: r.exercise, sets: Number(r.sets) || 1, reps: Number(r.reps) || 0,
            ...(r.weightKg !== "" ? { weightKg: Number(r.weightKg) } : {}), restSec: Number(r.restSec) || 60,
          }));
          await api("coach/programs", "POST", {
            title: builder.title, kind: "single", durationDays: 1, isTemplate: builderAsTemplate,
            items: [{ title: builder.title, plannedMinutes: Number(builder.plannedMinutes) || 30, warmup: toItems(builderRows.warmup), main: toItems(builderRows.main), cooldown: toItems(builderRows.cooldown), notes: builder.notes }],
          });
          await loadPrograms();
        }) }, L("saveWorkout")),
      ),
    );
  }

  function programsView() {
    return el("div", null,
      el("h3", null, L("createProgram")),
      el("div", { className: "coach-form" },
        field(L("programTitle"), textInput(programForm.title, (v) => setProgramForm((p: AnyMap) => ({ ...p, title: v }))), "pt"),
        field(L("kindWord"), select(programForm.kind, (v) => setProgramForm((p: AnyMap) => ({ ...p, kind: v })), ["single", "weekly", "days30", "days60", "days90", "custom", "recovery", "bodyweight", "zero_equipment"]), "pk"),
        field(L("durationDays"), textInput(programForm.durationDays, (v) => setProgramForm((p: AnyMap) => ({ ...p, durationDays: v }))), "pd"),
        field(L("goalWord"), textInput(programForm.goal, (v) => setProgramForm((p: AnyMap) => ({ ...p, goal: v }))), "pg"),
        el("button", { className: "button secondary", onClick: () => setTab("builder") }, L("tabBuilder")),
      ),
      el("h3", null, L("tabPrograms")),
      programs.length ? el("div", { className: "coach-grid" }, programs.map((p) => el("article", { key: p.id, className: "coach-card" },
        el("h4", null, p.title),
        el("p", { className: "coach-meta" }, `${p.kind} · ${p.durationDays}d · ${p.status} · v${p.version}${p.isTemplate ? " · " + L("template") : ""}`),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/programs/${p.id}/status`, "POST", { status: "active" }); await loadPrograms(); }) }, L("activate")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/programs/${p.id}/status`, "POST", { status: "paused" }); await loadPrograms(); }) }, L("pauseProgram")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/programs/${p.id}/status`, "POST", { status: "finished" }); await loadPrograms(); }) }, L("finishProgram")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/programs/${p.id}/duplicate`, "POST", {}); await loadPrograms(); }) }, L("duplicate")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/programs/${p.id}/template`, "POST", { isTemplate: !p.isTemplate }); await loadPrograms(); }) }, L("template")),
          el("button", { className: "button secondary", onClick: () => act(async () => { setProgramVersions((await get(`programs/${p.id}/versions`)).versions ?? []); }) }, L("versions")),
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      programVersions.length ? el("ul", { className: "coach-list" }, programVersions.map((v: AnyMap) =>
        el("li", { key: String(v.version) }, `v${v.version} · ${dateFmt(v.createdAt)} · ${v.snapshot?.title ?? ""}`))) : null,
      el("h3", null, L("assignWorkout")),
      el("div", { className: "coach-form" },
        field(L("chooseProgram"), select(assignForm.programId, (v) => setAssignForm((p: AnyMap) => ({ ...p, programId: v })), ["", ...programs.map((p) => p.id)], (id) => programs.find((p) => p.id === id)?.title ?? id), "ap"),
        field(L("assignTo"), select(assignForm.athleteId, (v) => setAssignForm((p: AnyMap) => ({ ...p, athleteId: v, roomId: "" })), ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "aa"),
        field(L("orRoom"), select(assignForm.roomId, (v) => setAssignForm((p: AnyMap) => ({ ...p, roomId: v, athleteId: "" })), ["", ...groups.map((g) => g.id)], (id) => groups.find((g) => g.id === id)?.title ?? id), "ar"),
        field(L("scheduledOn"), textInput(assignForm.scheduledOn, (v) => setAssignForm((p: AnyMap) => ({ ...p, scheduledOn: v })), { type: "date" }), "ad"),
        field(L("instructions"), textInput(assignForm.instructions, (v) => setAssignForm((p: AnyMap) => ({ ...p, instructions: v }))), "ai"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          const body: AnyMap = { programId: assignForm.programId, scheduledOn: assignForm.scheduledOn, instructions: assignForm.instructions };
          if (assignForm.roomId) body.roomId = assignForm.roomId; else body.athleteId = assignForm.athleteId;
          await api("coach/assignments", "POST", body);
          await loadAssignments(); await loadOverview();
        }) }, L("assignWorkout")),
      ),
      el("h3", null, L("myAssignments")),
      assignments.length ? el("div", { className: "coach-grid" }, assignments.map((a) => el("article", { key: a.id, className: "coach-card" },
        el("h4", null, a.title),
        el("p", { className: "coach-meta" }, `${a.scheduledOn} · ${a.status} · ${(a.results ?? []).map((r: AnyMap) => `${r.athleteName}: ${r.status}${r.actualMinutes ? " " + r.actualMinutes + "min" : ""}`).join("; ")}`),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", onClick: () => act(async () => { setSelectedAssignment((await get(`assignments/${a.id}`)).assignment); }) }, L("details")),
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      selectedAssignment ? el("section", { className: "coach-detail" },
        el("h4", null, selectedAssignment.title),
        el("pre", null, JSON.stringify(selectedAssignment.items ?? [], null, 1)),
        field(L("coachFeedback"), textInput(feedbackBody, setFeedbackBody), "fb"),
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
          await api(`coach/assignments/${selectedAssignment.id}/feedback`, "POST", { body: feedbackBody });
          setFeedbackBody("");
          setSelectedAssignment((await get(`assignments/${selectedAssignment.id}`)).assignment);
        }) }, L("save")),
      ) : null,
    );
  }

  function calendarView() {
    return el("div", null,
      el("h3", null, L("createSession")),
      el("div", { className: "coach-form" },
        field(L("sessionTitle"), textInput(calForm.title, (v) => setCalForm((p: AnyMap) => ({ ...p, title: v }))), "ct"),
        field(L("kindWord"), select(calForm.kind, (v) => setCalForm((p: AnyMap) => ({ ...p, kind: v })), ["session", "group", "online", "consultation", "client_training", "marathon", "sport_event", "eco_event", "personal"]), "ck"),
        field(L("startsAt"), textInput(calForm.startsAt, (v) => setCalForm((p: AnyMap) => ({ ...p, startsAt: v })), { type: "datetime-local" }), "cs"),
        field(L("endsAt"), textInput(calForm.endsAt, (v) => setCalForm((p: AnyMap) => ({ ...p, endsAt: v })), { type: "datetime-local" }), "ce"),
        field(L("chooseAthlete"), select(calForm.athleteId, (v) => setCalForm((p: AnyMap) => ({ ...p, athleteId: v })), ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "ca"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          const created = await api("coach/calendar", "POST", {
            title: calForm.title, kind: calForm.kind,
            startsAt: Date.parse(calForm.startsAt), endsAt: Date.parse(calForm.endsAt),
            timezone: calForm.timezone, athleteId: calForm.athleteId || null, roomId: calForm.roomId || null,
          }) as AnyMap;
          if (created.overlaps?.length) setFlash(`${L("overlaps")}: ${created.overlaps.length}`);
          await loadCalendar();
        }) }, L("createSession")),
      ),
      calendarItems.length ? el("ul", { className: "coach-list" }, calendarItems.map((i: AnyMap) =>
        el("li", { key: i.id + String(i.startsAt) },
          `${i.title} · ${dateFmt(i.startsAt)} · ${i.kind}${i.overlaps?.length ? " · " + L("overlaps") + ": " + i.overlaps.length : ""} `,
          i.source === "coach" ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/calendar/${i.id}`, "DELETE"); await loadCalendar(); }) }, L("cancelSession")) : null,
        ))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function attendanceView() {
    const coachEvents = calendarItems.filter((i) => i.source === "coach");
    return el("div", null,
      el("h3", null, L("markAttendance")),
      el("div", { className: "coach-form" },
        field(L("sessionTitle"), select(attForm.calendarEventId, (v) => setAttForm((p: AnyMap) => ({ ...p, calendarEventId: v })), ["", ...coachEvents.map((e) => e.id)], (id) => coachEvents.find((e) => e.id === id)?.title ?? id), "at-ev"),
        field(L("chooseAthlete"), select(attForm.athleteId, (v) => setAttForm((p: AnyMap) => ({ ...p, athleteId: v })), ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "at-ath"),
        field(L("stateWord"), select(attForm.status, (v) => setAttForm((p: AnyMap) => ({ ...p, status: v })), ["present", "absent", "late", "rescheduled", "cancelled", "self_done"], (s) => s === "present" ? L("present") : s === "absent" ? L("absent") : s === "late" ? L("late") : s === "self_done" ? L("selfDone") : s), "at-st"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/attendance", "PUT", { calendarEventId: attForm.calendarEventId, athleteId: attForm.athleteId, status: attForm.status, note: attForm.note });
          await loadAttendance();
        }) }, L("markAttendance")),
      ),
      el("h3", null, L("tabAttendance")),
      attendanceList.length ? el("ul", { className: "coach-list" }, attendanceList.map((a: AnyMap) =>
        el("li", { key: a.id }, `${a.athleteName} · ${a.status} · ${dateFmt(a.recordedAt)}${a.note ? " · " + a.note : ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h3", null, L("workStats")),
      attStats.length ? el("ul", { className: "coach-list" }, attStats.map((s: AnyMap) =>
        el("li", { key: s.athleteId }, `${s.name}: total ${s.total} · ${Object.entries(s.counts ?? {}).map(([k, v]) => `${k} ${v}`).join(", ")}`))) : null,
    );
  }

  function analyticsView() {
    return el("div", null,
      el("div", { className: "coach-form" },
        field(L("analyticsFor"), select(analyticsAthlete, setAnalyticsAthlete, ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "an-ath"),
        field(L("daysWord"), select(analyticsDays, setAnalyticsDays, ["7", "30", "90", "180"]), "an-days"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          setAnalytics(await get(`analytics/${analyticsAthlete}?days=${analyticsDays}`));
        }) }, L("tabAnalytics")),
      ),
      analytics ? (analytics.gated
        ? el("p", { className: "coach-empty" }, L("locked"))
        : el("div", null,
            el("div", { className: "coach-grid" },
              statCard(L("sessionsWord"), analytics.sessions),
              statCard(L("minutesWord"), analytics.minutes),
              statCard(L("completion"), analytics.assignments?.completionPct ?? "—"),
              statCard("RPE", analytics.avgRpe != null ? Number(analytics.avgRpe).toFixed(1) : "—"),
            ),
            el("h4", null, L("recordsWord")),
            el("ul", { className: "coach-list" }, (analytics.personalRecords ?? []).map((r: AnyMap, ix: number) =>
              el("li", { key: String(ix) }, `${exerciseName(r.exerciseId)}: ${r.maxWeightGrams ? (r.maxWeightGrams / 1000) + " kg" : ""} ${r.maxReps ? "×" + r.maxReps : ""}`))),
            el("h4", null, L("tabCalendar")),
            el("div", { className: "coach-bars" }, (analytics.byDay ?? []).map((d: AnyMap) =>
              el("span", { key: d.day, title: `${d.day}: ${d.sessions}`, style: { height: Math.max(4, Math.min(64, d.minutes)) + "px" } }, ""))),
          )) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function reportsView() {
    return el("div", null,
      el("h3", null, L("generateReport")),
      el("div", { className: "coach-form" },
        field(L("reportKind"), select(reportForm.kind, (v) => setReportForm((p: AnyMap) => ({ ...p, kind: v })), ["weekly", "monthly", "athlete", "program", "group", "workout", "attendance", "marathon"]), "rk"),
        field(L("chooseAthlete"), select(reportForm.athleteId, (v) => setReportForm((p: AnyMap) => ({ ...p, athleteId: v })), ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "ra"),
        field(L("periodStart"), textInput(reportForm.periodStart, (v) => setReportForm((p: AnyMap) => ({ ...p, periodStart: v })), { type: "date" }), "rp1"),
        field(L("periodEnd"), textInput(reportForm.periodEnd, (v) => setReportForm((p: AnyMap) => ({ ...p, periodEnd: v })), { type: "date" }), "rp2"),
        field(L("programTitle"), textInput(reportForm.title, (v) => setReportForm((p: AnyMap) => ({ ...p, title: v }))), "rt"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/reports", "POST", {
            kind: reportForm.kind, athleteId: reportForm.athleteId || null, roomId: reportForm.roomId || null,
            periodStart: reportForm.periodStart, periodEnd: reportForm.periodEnd, title: reportForm.title || undefined,
          });
          await loadReports();
        }) }, L("generateReport")),
      ),
      reports.length ? el("div", { className: "coach-grid" }, reports.map((r) => el("article", { key: r.id, className: "coach-card" },
        el("h4", null, r.title),
        el("p", { className: "coach-meta" }, `${r.kind} · ${r.periodStart} — ${r.periodEnd}${r.sentAt ? " · ✓" : ""}`),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", onClick: () => act(async () => {
            const data = await get(`reports/${r.id}`);
            setSelectedReport(data.report); setReportComment(data.report.coachComment ?? "");
          }) }, L("details")),
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      selectedReport ? el("section", { className: "coach-detail" },
        el("h4", null, selectedReport.title),
        el("pre", { className: "coach-report-body" }, JSON.stringify(selectedReport.content ?? {}, null, 1)),
        field(L("commentWord"), textInput(reportComment, setReportComment), "rc"),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(`coach/reports/${selectedReport.id}/comment`, "PUT", { coachComment: reportComment });
          }) }, L("save")),
          selectedReport.athleteId ? el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            await api(`coach/reports/${selectedReport.id}/send`, "POST", {}); await loadReports();
          }) }, L("sendReport")) : null,
          el("button", { className: "button secondary", onClick: () => window.print() }, L("printReport")),
        ),
      ) : null,
    );
  }

  function aiView() {
    return el("div", null,
      el("h3", null, L("aiInsights")),
      insights.length ? el("ul", { className: "coach-list" }, insights.map((i: AnyMap, ix: number) =>
        el("li", { key: String(ix) }, `${insightLabel(i.code)}${i.athleteId ? " · " + (clients.find((c) => c.athleteId === i.athleteId)?.name ?? "") : ""}`)))
        : el("p", { className: "coach-empty" }, L("noData")),
      el("h3", null, L("draftsWord")),
      el("div", { className: "coach-form" },
        field(L("chooseAthlete"), select(aiAthlete, setAiAthlete, ["", ...activeClientsList.map((c) => c.athleteId)], (id) => clients.find((c) => c.athleteId === id)?.name ?? id), "ai-ath"),
        field(L("chooseProgram"), select(aiProgram, setAiProgram, ["", ...programs.map((p) => p.id)], (id) => programs.find((p) => p.id === id)?.title ?? id), "ai-prog"),
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api("coach/ai/drafts", "POST", { kind: "summary", athleteId: aiAthlete }); await loadAi(); }) }, L("aiDraftSummary")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api("coach/ai/drafts", "POST", { kind: "program", programId: aiProgram }); await loadAi(); }) }, L("aiDraftProgram")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api("coach/ai/drafts", "POST", { kind: "plan", athleteId: aiAthlete || null }); await loadAi(); }) }, L("aiDraftPlan")),
        ),
      ),
      drafts.length ? el("div", { className: "coach-grid" }, drafts.map((d) => el("article", { key: d.id, className: "coach-card" },
        el("h4", null, d.kind),
        el("p", { className: "coach-meta" }, `${d.status} · ${dateFmt(d.createdAt)}`),
        d.kind === "summary" ? el("p", null, (d.payload?.lines ?? []).join(" · ")) : null,
        d.status === "draft" ? el("div", { className: "coach-actions" },
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`coach/ai/drafts/${d.id}/apply`, "POST", {}); await loadAi(); await loadPrograms(); await loadReports(); await loadCalendar(); }) }, L("applyDraft")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/ai/drafts/${d.id}/discard`, "POST", {}); await loadAi(); }) }, L("discardDraft")),
        ) : null,
      ))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function commsView() {
    return el("div", null,
      el("p", { className: "coach-meta" }, L("commNote")),
      el("div", { className: "coach-form" },
        field(L("writeMessage"), textInput(peopleQuery, setPeopleQuery), "pq"),
        el("button", { className: "button secondary", onClick: () => act(async () => {
          const data = await api("social/people?q=" + encodeURIComponent(peopleQuery)) as AnyMap;
          setPeople(data.people ?? []);
        }) }, L("search")),
      ),
      people.length ? el("ul", { className: "coach-list" }, people.map((p: AnyMap) =>
        el("li", { key: p.id }, `${p.name ?? p.displayName ?? ""} `,
          el("button", { className: "button secondary", onClick: () => act(async () => {
            const created = await api("social/conversations", "POST", { userId: p.id }) as AnyMap;
            const conv = { id: created.conversationId ?? created.conversation?.id ?? created.id, peerName: created.peer?.name ?? p.name ?? "" };
            setActiveConv(conv);
            setConvMessages(((await api(`social/conversations/${conv.id}/messages?limit=30`)) as AnyMap)?.messages ?? []);
          }) }, L("messageWord")),
        ))) : null,
      el("h3", null, L("tabComms")),
      conversations.length ? el("ul", { className: "coach-list" }, conversations.map((c: AnyMap) =>
        el("li", { key: c.id },
          el("button", { className: "button secondary", onClick: () => act(async () => {
            setActiveConv(c);
            const data = await api(`social/conversations/${c.id}/messages?limit=30`) as AnyMap;
            setConvMessages(data.messages ?? []);
            await api(`social/conversations/${c.id}/read`, "POST", {}).catch(() => null);
          }) }, c.peerName ?? c.title ?? c.otherName ?? c.id),
        ))) : el("button", { className: "button secondary", onClick: () => act(async () => {
          setConversations(((await api("social/conversations")) as AnyMap)?.conversations ?? []);
        }) }, L("tabComms")),
      activeConv ? el("section", { className: "coach-detail" },
        el("ul", { className: "coach-list" }, convMessages.map((m: AnyMap) =>
          el("li", { key: m.id }, `${m.senderName ? m.senderName + ": " : ""}${m.body ?? ""}`))),
        field(L("messageWord"), textInput(convDraft, setConvDraft), "msg"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api(`social/conversations/${activeConv.id}/messages`, "POST", { body: convDraft.trim() });
          setConvDraft("");
          const data = await api(`social/conversations/${activeConv.id}/messages?limit=30`) as AnyMap;
          setConvMessages(data.messages ?? []);
        }) }, L("sendWord")),
      ) : null,
    );
  }

  function competitionsView() {
    return el("div", null,
      el("p", { className: "coach-meta" }, L("competitionsNote")),
      el("h3", null, L("createMarathon")),
      el("div", { className: "coach-form" },
        field(L("programTitle"), textInput(marathonForm.title, (v) => setMarathonForm((p: AnyMap) => ({ ...p, title: v }))), "mt"),
        field(L("startsAt"), textInput(marathonForm.startsOn, (v) => setMarathonForm((p: AnyMap) => ({ ...p, startsOn: v })), { type: "date" }), "ms"),
        field(L("endsAt"), textInput(marathonForm.endsOn, (v) => setMarathonForm((p: AnyMap) => ({ ...p, endsOn: v })), { type: "date" }), "me"),
        field(L("targetValue") in copy ? L("targetValue") : L("goalWord"), textInput(marathonForm.targetValue, (v) => setMarathonForm((p: AnyMap) => ({ ...p, targetValue: v }))), "mv"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("arena/events", "POST", {
            title: marathonForm.title, description: "", rules: "", discipline: "strength", format: "marathon", difficulty: "all",
            unit: "minutes", winnerCriteria: "high", startsOn: marathonForm.startsOn, endsOn: marathonForm.endsOn,
            regOpensOn: null, regClosesOn: null, maxParticipants: null,
            targetValue: marathonForm.targetValue ? Number(marathonForm.targetValue) : null,
            teamMode: false, roomId: null, invitedUserId: null,
          });
          setArenaMine(((await api("arena/events?mine=1&limit=20")) as AnyMap)?.events ?? []);
        }) }, L("createMarathon")),
      ),
      el("h3", null, L("tabCompetitions")),
      arenaMine.length ? el("ul", { className: "coach-list" }, arenaMine.map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title} · ${e.format} · ${e.status}`))) : el("button", { className: "button secondary", onClick: () => act(async () => {
          setArenaMine(((await api("arena/events?mine=1&limit=20")) as AnyMap)?.events ?? []);
          setEcoMine(((await api("eco/events?mine=1&limit=20")) as AnyMap)?.events ?? []);
        }) }, L("tabCompetitions")),
      ecoMine.length ? el("div", null,
        el("h3", null, "IRON ECO"),
        el("ul", { className: "coach-list" }, ecoMine.map((e: AnyMap) =>
          el("li", { key: e.id }, `${e.title} · ${e.status} · ${e.eventDay}`))),
      ) : null,
    );
  }

  function roomView() {
    return el("div", null,
      el("p", { className: "coach-meta" }, L("roomNote")),
      rooms.length ? el("div", { className: "coach-grid" }, rooms.map((r) => el("article", { key: r.id, className: "coach-card" },
        el("h4", null, r.title),
        el("p", { className: "coach-meta" }, `${L("members")}: ${r.memberCount ?? 0}`),
        r.invite ? el("p", { className: "coach-meta" }, `${L("inviteCode")}: ${r.invite}`) : null,
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            const data = await api(`rooms/${r.id}/invite`, "PUT", {}) as AnyMap;
            if (data.invite) setFlash(data.invite);
            await loadRooms();
          }) }, L("rotateInvite")),
        ),
      ))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function profileView() {
    const splitList = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
    return el("div", null,
      el("div", { className: "coach-form" },
        field(L("specialty"), textInput(profileForm.specialty, (v) => setProfileForm((p: AnyMap) => ({ ...p, specialty: v }))), "ps"),
        field(L("bioWord"), textInput(profileForm.bio, (v) => setProfileForm((p: AnyMap) => ({ ...p, bio: v }))), "pb"),
        field(L("directions"), textInput(profileForm.directions, (v) => setProfileForm((p: AnyMap) => ({ ...p, directions: v }))), "pd2"),
        field(L("experience"), textInput(profileForm.experienceYears, (v) => setProfileForm((p: AnyMap) => ({ ...p, experienceYears: v })), { inputMode: "numeric" }), "pe"),
        field(L("education"), textInput(profileForm.education, (v) => setProfileForm((p: AnyMap) => ({ ...p, education: v }))), "ped"),
        field(L("qualification"), textInput(profileForm.qualification, (v) => setProfileForm((p: AnyMap) => ({ ...p, qualification: v }))), "pq"),
        field(L("certificates"), textInput(profileForm.certificates, (v) => setProfileForm((p: AnyMap) => ({ ...p, certificates: v }))), "pc"),
        field(L("formats"), textInput(profileForm.formats, (v) => setProfileForm((p: AnyMap) => ({ ...p, formats: v }))), "pf"),
        field(L("contactEmail"), textInput(profileForm.contactEmail, (v) => setProfileForm((p: AnyMap) => ({ ...p, contactEmail: v }))), "pce"),
        field(L("contactPhone"), textInput(profileForm.contactPhone, (v) => setProfileForm((p: AnyMap) => ({ ...p, contactPhone: v }))), "pcp"),
        el("label", { className: "coach-check" },
          el("input", { type: "checkbox", checked: profileForm.acceptingClients, onChange: (e: { target: HTMLInputElement }) => setProfileForm((p: AnyMap) => ({ ...p, acceptingClients: e.target.checked })) }),
          el("span", null, L("accepting"))),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/profile", "PUT", { specialty: profileForm.specialty, bio: profileForm.bio });
          await api("coach/center-profile", "PUT", {
            directions: splitList(profileForm.directions), formats: splitList(profileForm.formats),
            experienceYears: Number(profileForm.experienceYears) || 0,
            education: profileForm.education, qualification: profileForm.qualification, certificates: profileForm.certificates,
            acceptingClients: profileForm.acceptingClients, contactEmail: profileForm.contactEmail, contactPhone: profileForm.contactPhone,
            notifyResults: profileForm.notifyResults, photoData: profileForm.photoData,
          });
          await loadProfile(); await loadOverview();
        }) }, L("save")),
      ),
      el("h3", null, L("publicPreview")),
      centerProfile ? el("article", { className: "coach-card" },
        el("h4", null, myName),
        el("p", { className: "coach-meta" }, `${centerProfile.specialty ?? ""}`),
        el("p", null, centerProfile.bio ?? ""),
        el("p", { className: "coach-meta" }, `${L("experience")}: ${centerProfile.experienceYears ?? 0} · ${(centerProfile.directions ?? []).join(", ")}`),
        el("p", { className: "coach-meta" }, L("noVerifiedBadge")),
      ) : null,
    );
  }

  function settingsView() {
    return el("div", null,
      el("p", null, L("settingsNote")),
      el("p", { className: "coach-meta" }, L("juniorNote")),
      el("label", { className: "coach-check" },
        el("input", { type: "checkbox", checked: profileForm.notifyResults, onChange: (e: { target: HTMLInputElement }) => setProfileForm((p: AnyMap) => ({ ...p, notifyResults: e.target.checked })) }),
        el("span", null, L("notifyResults"))),
      el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
        await api("coach/center-profile", "PUT", { notifyResults: profileForm.notifyResults, acceptingClients: profileForm.acceptingClients });
        await loadProfile();
      }) }, L("save")),
      el("h3", null, L("consentWord")),
      consentsMine.length ? el("ul", { className: "coach-list" }, consentsMine.map((c: AnyMap) =>
        el("li", { key: c.coachId }, `${c.coachName}: ${(c.categories ?? []).map((cat: string) => L(consentCategoryLabels[cat] ?? cat)).join(", ")}`)))
        : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function athleteView() {
    const cf = (id: string) => completeForms[id] ?? { minutes: "", rpe: "", difficulty: "" };
    const setCf = (id: string, key: string, value: string) =>
      setCompleteForms((prev) => ({ ...prev, [id]: { ...cf(id), [key]: value } }));
    return el("div", null,
      el("h3", null, L("athletePanelTitle")),
      el("p", null, L("athletePanelNote")),
      relations.length ? el("ul", { className: "coach-list" }, relations.map((r: AnyMap) =>
        el("li", { key: r.coachId },
          `${r.coachName} · ${r.status} `,
          r.status === "invited" ? el("span", null,
            el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${r.coachId}/decide`, "POST", { decision: "accept" }); await loadAthletePanel(); }) }, L("accept")),
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/clients/${r.coachId}/decide`, "POST", { decision: "decline" }); await loadAthletePanel(); }) }, L("decline")),
          ) : null,
        ))) : null,
      el("h3", null, L("grantConsent")),
      el("div", { className: "coach-form" },
        field(L("grantConsent"), textInput(consentCoachId, setConsentCoachId), "cc-id"),
        Object.keys(consentCats).map((cat) => el("label", { key: cat, className: "coach-check" },
          el("input", { type: "checkbox", checked: consentCats[cat], onChange: (e: { target: HTMLInputElement }) => setConsentCats((prev) => ({ ...prev, [cat]: e.target.checked })) }),
          el("span", null, L(consentCategoryLabels[cat] ?? cat)))),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/consents", "POST", { coachId: consentCoachId.trim(), categories: Object.keys(consentCats).filter((c) => consentCats[c]) });
          await loadAthletePanel();
        }) }, L("grantConsent")),
      ),
      consentsMine.length ? el("ul", { className: "coach-list" }, consentsMine.filter((c: AnyMap) => !c.revokedAt).map((c: AnyMap) =>
        el("li", { key: c.coachId }, `${c.coachName}: ${(c.categories ?? []).join(", ")} `,
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/consents/${c.coachId}`, "DELETE"); await loadAthletePanel(); }) }, L("revokeConsent")),
        ))) : null,
      el("h3", null, L("myAssignments")),
      myAssignments.length ? el("div", { className: "coach-grid" }, myAssignments.map((a) => el("article", { key: a.id, className: "coach-card" },
        el("h4", null, a.title),
        el("p", { className: "coach-meta" }, `${a.coachName ?? ""} · ${a.scheduledOn} · ${a.status}`),
        !["done", "partial", "cancelled"].includes(a.status) ? el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/assignments/${a.id}/receive`, "POST", {}); await loadAthletePanel(); }) }, L("receive")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`coach/assignments/${a.id}/start`, "POST", {}); await loadAthletePanel(); }) }, L("start")),
        ) : null,
        !["done", "partial", "cancelled"].includes(a.status) ? el("div", { className: "coach-form" },
          field(L("actualMinutes"), textInput(cf(a.id).minutes, (v) => setCf(a.id, "minutes", v), { inputMode: "numeric" }), "m" + a.id),
          field(L("rpeWord"), textInput(cf(a.id).rpe, (v) => setCf(a.id, "rpe", v), { inputMode: "numeric" }), "r" + a.id),
          field(L("difficultyWord"), textInput(cf(a.id).difficulty, (v) => setCf(a.id, "difficulty", v), { inputMode: "numeric" }), "d" + a.id),
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            await api(`coach/assignments/${a.id}/complete`, "POST", {
              minutes: Number(cf(a.id).minutes), rpe: cf(a.id).rpe ? Number(cf(a.id).rpe) : null,
              difficulty: cf(a.id).difficulty ? Number(cf(a.id).difficulty) : null,
            });
            await loadAthletePanel();
          }) }, L("complete")),
        ) : null,
      ))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h3", null, L("myReports")),
      myReports.length ? el("ul", { className: "coach-list" }, myReports.map((r: AnyMap) =>
        el("li", { key: r.id }, `${r.title} · ${r.periodStart} — ${r.periodEnd}${r.coachComment ? " · " + r.coachComment : ""}`)))
        : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  const isCoach = role === "coach";
  const body = !isCoach
    ? athleteView()
    : tab === "overview" ? overviewView()
    : tab === "clients" ? clientsView()
    : tab === "groups" ? groupsView()
    : tab === "programs" ? programsView()
    : tab === "builder" ? builderView()
    : tab === "calendar" ? calendarView()
    : tab === "attendance" ? attendanceView()
    : tab === "analytics" ? analyticsView()
    : tab === "reports" ? reportsView()
    : tab === "ai" ? aiView()
    : tab === "comms" ? commsView()
    : tab === "competitions" ? competitionsView()
    : tab === "room" ? roomView()
    : tab === "profile" ? profileView()
    : settingsView();

  return el("section", { className: "coach-cabinet" },
    el("h2", null, `${L("title")}${myName ? " · " + myName : ""}`),
    el("p", null, L("slogan")),
    flash ? el("p", { className: "coach-flash", role: "status" }, flash) : null,
    error ? el("p", { className: "coach-error", role: "alert" }, error) : null,
    isCoach ? el("nav", { className: "coach-tabs", "aria-label": "COACH CENTER" },
      coachTabs.map(([key, label]) => el("button", {
        key, type: "button", role: "tab", "aria-selected": tab === key,
        className: tab === key ? "coach-tab active" : "coach-tab",
        onClick: () => setTab(key),
      }, label)),
    ) : null,
    body,
  );
}
