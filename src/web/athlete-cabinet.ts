import type { createElement, useEffect, useRef, useState } from "react";
import { ZERO_EXERCISES } from "./zero-catalog.js";
import type { GroupKey, Localized } from "./zero-catalog.js";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface AthleteReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}

type Api = (path: string, method?: string, body?: object) => Promise<unknown>;

interface Props {
  react: AthleteReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}

const copy = {
  title: ["IRON ATHLETE · персональний кабінет", "IRON ATHLETE · personal cabinet", "IRON ATHLETE · персональный кабинет", "IRON ATHLETE · 個人控制台"],
  loginNeeded: ["Увійдіть як спортсмен, щоб відкрити персональний кабінет.", "Sign in as an athlete to open your personal cabinet.", "Войдите как спортсмен, чтобы открыть персональный кабинет.", "請以運動員身分登入以開啟個人控制台。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  coachView: ["Цей кабінет доступний спортсменам. Для тренерів є окрема сторінка COACH CENTER.", "This cabinet is for athletes. Coaches have their own COACH CENTER page.", "Этот кабинет доступен спортсменам. Для тренеров есть отдельная страница COACH CENTER.", "此控制台供運動員使用。教練請使用 COACH CENTER。"],
  loading: ["Завантаження кабінету…", "Loading your cabinet…", "Загрузка кабинета…", "正在載入控制台…"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  ageRequired: ["Цільова вага доступна лише повнолітнім: спочатку вкажіть рік народження в профілі IRON AI.", "Target weight is available to adults only: set your birth year in the IRON AI profile first.", "Целевой вес доступен только совершеннолетним: сначала укажите год рождения в профиле IRON AI.", "目標體重僅供成人設定：請先在 IRON AI 個人資料中填寫出生年。"],
  hello: ["Вітаємо", "Welcome", "Здравствуйте", "歡迎"],
  tabOverview: ["Огляд", "Overview", "Обзор", "總覽"],
  tabProfile: ["Мій профіль", "My profile", "Мой профиль", "我的資料"],
  tabTraining: ["Тренування", "Training", "Тренировка", "訓練"],
  tabCatalog: ["Каталог вправ", "Exercise catalog", "Каталог упражнений", "動作目錄"],
  tabPrograms: ["Мої програми", "My programs", "Мои программы", "我的計畫"],
  tabJournal: ["Журнал", "Log", "Журнал", "日誌"],
  tabProgress: ["Прогрес", "Progress", "Прогресс", "進度"],
  tabNutrition: ["Харчування", "Nutrition", "Питание", "營養"],
  tabCoach: ["Мій тренер", "My coach", "Мой тренер", "我的教練"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  goal: ["Спортивна мета", "Sports goal", "Спортивная цель", "運動目標"],
  activeProgram: ["Активна програма", "Active program", "Активная программа", "進行中的計畫"],
  noProgram: ["Активної програми ще немає", "No active program yet", "Активной программы ещё нет", "尚無進行中的計畫"],
  nextWorkout: ["Наступне / сьогоднішнє тренування", "Next / today's workout", "Следующая / сегодняшняя тренировка", "下一次／今日訓練"],
  startWorkout: ["Почати тренування", "Start workout", "Начать тренировку", "開始訓練"],
  weekStats: ["Тиждень", "This week", "Неделя", "本週"],
  sessions: ["тренувань", "sessions", "тренировок", "次訓練"],
  minutesWord: ["хвилин", "min", "минут", "分鐘"],
  streak: ["Днів поспіль", "Day streak", "Дней подряд", "連續天數"],
  levelWord: ["Рівень", "Level", "Уровень", "等級"],
  xpWord: ["досвіду", "XP", "опыта", "經驗"],
  recentResults: ["Останні результати", "Recent results", "Последние результаты", "最近的成果"],
  records: ["Персональні рекорди", "Personal records", "Персональные рекорды", "個人紀錄"],
  noRecords: ["Рекордів ще немає", "No records yet", "Рекордов ещё нет", "尚無紀錄"],
  recovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
  recRest: ["Рекомендація: день відпочинку або легка мобільність.", "Recommendation: a rest day or light mobility.", "Рекомендация: день отдыха или лёгкая мобильность.", "建議：休息一天或輕鬆活動度練習。"],
  recLight: ["Рекомендація: легке тренування з меншим обсягом.", "Recommendation: a lighter, reduced-volume workout.", "Рекомендация: лёгкая тренировка с меньшим объёмом.", "建議：減少訓練量的輕鬆訓練。"],
  recFull: ["Рекомендація: тренуйтеся за планом у звичному обсязі.", "Recommendation: train as planned at your usual volume.", "Рекомендация: тренируйтесь по плану в обычном объёме.", "建議：依計畫以平常訓練量訓練。"],
  wellbeing: ["Самопочуття", "Wellbeing", "Самочувствие", "身心狀態"],
  soreness: ["Біль у м’язах", "Muscle soreness", "Боль в мышцах", "肌肉痠痛"],
  resumeSession: ["Незавершене тренування збережено", "Unfinished workout saved", "Незавершённая тренировка сохранена", "未完成的訓練已保存"],
  resume: ["Продовжити", "Resume", "Продолжить", "繼續"],
  discard: ["Скасувати тренування", "Discard workout", "Отменить тренировку", "捨棄訓練"],
  confirmDiscard: ["Скасувати незавершене тренування?", "Discard the unfinished workout?", "Отменить незавершённую тренировку?", "捨棄尚未完成的訓練嗎？"],
  quickLinks: ["Швидкий доступ", "Quick access", "Быстрый доступ", "快速捷徑"],
  editProfileFirst: ["Заповніть профіль, щоб тренування відповідали вашому рівню та обладнанню.", "Complete your profile so workouts match your level and equipment.", "Заполните профиль, чтобы тренировки соответствовали вашему уровню и оборудованию.", "請完成個人資料，讓訓練符合您的等級與器材。"],
  // profile
  accountName: ["Ім’я спортсмена", "Athlete name", "Имя спортсмена", "運動員姓名"],
  searchable: ["Показувати мій профіль у пошуку спільноти", "Show my profile in community search", "Показывать мой профиль в поиске сообщества", "在社群搜尋中顯示我的個人資料"],
  birthYear: ["Рік народження", "Birth year", "Год рождения", "出生年"],
  heightCm: ["Зріст, см", "Height, cm", "Рост, см", "身高（公分）"],
  weightNow: ["Поточна вага, кг", "Current weight, kg", "Текущий вес, кг", "目前體重（公斤）"],
  targetWeight: ["Цільова вага, кг (лише повнолітні)", "Target weight, kg (adults only)", "Целевой вес, кг (только взрослые)", "目標體重（公斤，僅成人）"],
  space: ["Доступний простір", "Available space", "Доступное пространство", "可用空間"],
  spaceSmall: ["Малий (біля стіни)", "Small (by a wall)", "Малое (у стены)", "小（靠牆）"],
  spaceMedium: ["Середній", "Medium", "Среднее", "中"],
  spaceLarge: ["Великий", "Large", "Большое", "大"],
  units: ["Одиниці вимірювання", "Units", "Единицы измерения", "測量單位"],
  unitMetric: ["Метричні (кг, см)", "Metric (kg, cm)", "Метрические (кг, см)", "公制（公斤、公分）"],
  unitImperial: ["Імперські (lb, дюйми)", "Imperial (lb, in)", "Имперские (фунты, дюймы)", "英制（磅、英寸）"],
  goalStrength: ["Сила", "Strength", "Сила", "力量"],
  goalMobility: ["Мобільність", "Mobility", "Мобильность", "活動度"],
  goalConditioning: ["Покращення форми", "Conditioning", "Улучшение формы", "體能改善"],
  goalAi: ["Мета IRON AI", "IRON AI goal", "Цель IRON AI", "IRON AI 目標"],
  levelBeginner: ["Початківець", "Beginner", "Начинающий", "初學者"],
  levelIntermediate: ["Середній", "Intermediate", "Средний", "中階"],
  levelAdvanced: ["Підготовлений", "Advanced", "Подготовленный", "進階"],
  equipment: ["Обладнання", "Equipment", "Оборудование", "器材"],
  equipBodyweight: ["Лише власна вага", "Bodyweight only", "Только собственный вес", "僅自體重量"],
  equipDumbbells: ["Гантелі / пляшки", "Dumbbells / bottles", "Гантели / бутылки", "啞鈴／水瓶"],
  inventory: ["Інвентар для IRON AI", "Inventory for IRON AI", "Инвентарь для IRON AI", "IRON AI 器材"],
  invNone: ["Лише власна вага", "Bodyweight only", "Только собственный вес", "僅自體重量"],
  invBottles: ["Пляшки води", "Water bottles", "Бутылки воды", "水瓶"],
  invBench: ["Лавка / стілець", "Bench / chair", "Скамья / стул", "長凳／椅子"],
  invWall: ["Стіна", "Wall", "Стена", "牆面"],
  limitations: ["Фізичні обмеження та особливості", "Limitations and notes", "Физические ограничения и особенности", "身體限制與備註"],
  daysPerWeek: ["Тренувань на тиждень", "Sessions per week", "Тренировок в неделю", "每週訓練次數"],
  minutesPerSession: ["Хвилин на тренування", "Minutes per session", "Минут на тренировку", "每堂訓練分鐘"],
  shareProgress: ["Дозволяю тренеру бачити мої результати та звіти", "Allow my coach to see my results and reports", "Разрешаю тренеру видеть мои результаты и отчёты", "允許教練查看我的成果與報告"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  // catalog
  searchPlaceholder: ["Пошук вправ…", "Search exercises…", "Поиск упражнений…", "搜尋動作…"],
  allGroups: ["Усі групи м’язів", "All muscle groups", "Все группы мышц", "所有肌群"],
  allCategories: ["Усі категорії", "All categories", "Все категории", "所有類別"],
  allDifficulties: ["Уся складність", "All difficulties", "Любая сложность", "所有難度"],
  difficulty: ["Складність", "Difficulty", "Сложность", "難度"],
  favoritesOnly: ["Лише обрані", "Favorites only", "Только избранное", "僅最愛"],
  favorite: ["Обране", "Favorite", "Избранное", "最愛"],
  technique: ["Техніка виконання", "Technique", "Техника выполнения", "執行技巧"],
  mistakes: ["Поширені помилки", "Common mistakes", "Частые ошибки", "常見錯誤"],
  precautions: ["Застереження", "Precautions", "Меры предосторожности", "注意事項"],
  alternative: ["Варіант / альтернатива", "Variation / alternative", "Вариант / альтернатива", "變化／替代"],
  addToWorkout: ["Додати до тренування", "Add to workout", "Добавить к тренировке", "加入訓練"],
  details: ["Деталі", "Details", "Детали", "詳情"],
  // training builder / execution
  builder: ["Конструктор тренування", "Workout builder", "Конструктор тренировки", "訓練建立器"],
  templateTitle: ["Назва тренування / шаблону", "Workout / template title", "Название тренировки / шаблона", "訓練／範本名稱"],
  addExercise: ["Додати вправу", "Add exercise", "Добавить упражнение", "新增動作"],
  sets: ["Підходи", "Sets", "Подходы", "組數"],
  reps: ["Повторення", "Reps", "Повторения", "重複次數"],
  seconds: ["Секунди", "Seconds", "Секунды", "秒數"],
  weightKg: ["Робоча вага, кг", "Working weight, kg", "Рабочий вес, кг", "工作重量（公斤）"],
  restSec: ["Відпочинок, с", "Rest, sec", "Отдых, с", "休息（秒）"],
  up: ["Вище", "Up", "Выше", "上移"],
  down: ["Нижче", "Down", "Ниже", "下移"],
  remove: ["Видалити", "Remove", "Удалить", "移除"],
  saveTemplate: ["Зберегти як шаблон", "Save as template", "Сохранить как шаблон", "存為範本"],
  myTemplates: ["Мої шаблони та програми", "My templates and programs", "Мои шаблоны и программы", "我的範本與計畫"],
  noTemplates: ["Шаблонів ще немає — створіть перше тренування.", "No templates yet — create your first workout.", "Шаблонов ещё нет — создайте первую тренировку.", "尚無範本——建立第一堂訓練。"],
  edit: ["Редагувати", "Edit", "Изменить", "編輯"],
  delete: ["Видалити", "Delete", "Удалить", "刪除"],
  confirmDelete: ["Видалити назавжди?", "Delete permanently?", "Удалить навсегда?", "確定永久刪除嗎？"],
  emptyWorkout: ["Додайте хоча б одну вправу.", "Add at least one exercise.", "Добавьте хотя бы одно упражнение.", "請至少新增一個動作。"],
  liveTitle: ["Виконання тренування", "Workout in progress", "Выполнение тренировки", "訓練進行中"],
  exerciseOf: ["Вправа", "Exercise", "Упражнение", "動作"],
  setOf: ["Підхід", "Set", "Подход", "第"],
  ofWord: ["з", "of", "из", "／"],
  targetReps: ["Ціль: повторень", "Target reps", "Цель: повторений", "目標重複"],
  targetSec: ["Ціль: секунд", "Target seconds", "Цель: секунд", "目標秒數"],
  repsDone: ["Виконано повторень", "Reps done", "Выполнено повторений", "已完成重複"],
  weightDone: ["Вага, кг", "Weight, kg", "Вес, кг", "重量（公斤）"],
  logSet: ["Записати підхід", "Log set", "Записать подход", "記錄本組"],
  pause: ["Пауза", "Pause", "Пауза", "暫停"],
  resumeWord: ["Продовжити", "Resume", "Продолжить", "繼續"],
  skipExercise: ["Пропустити вправу", "Skip exercise", "Пропустить упражнение", "跳過此動作"],
  restTimer: ["Відпочинок", "Rest", "Отдых", "休息"],
  finishWorkout: ["Завершити тренування", "Finish workout", "Завершить тренировку", "結束訓練"],
  elapsed: ["Тривалість", "Elapsed", "Длительность", "已進行時間"],
  finishSummary: ["Підсумок тренування", "Workout summary", "Итог тренировки", "訓練摘要"],
  loggedSets: ["Записано підходів", "Sets logged", "Записано подходов", "已記錄組數"],
  minutes: ["Тривалість, хв", "Duration, min", "Длительность, мин", "時長（分鐘）"],
  effort: ["Складність (1–10)", "Effort (1–10)", "Сложность (1–10)", "主觀強度（1–10）"],
  notes: ["Нотатки", "Notes", "Заметки", "備註"],
  backToWorkout: ["Повернутися до тренування", "Back to workout", "Вернуться к тренировке", "回到訓練"],
  saveResult: ["Зберегти результат", "Save result", "Сохранить результат", "儲存結果"],
  saving: ["Збереження…", "Saving…", "Сохранение…", "儲存中…"],
  savedWorkout: ["Тренування збережено в журналі.", "Workout saved to your log.", "Тренировка сохранена в журнале.", "訓練已存入日誌。"],
  // programs
  aiProgram: ["Програма IRON AI", "IRON AI program", "Программа IRON AI", "IRON AI 計畫"],
  coachProgram: ["Програма тренера", "Coach program", "Программа тренера", "教練計畫"],
  ownPrograms: ["Власні програми", "My own programs", "Мои собственные программы", "我自己的計畫"],
  protectedNote: ["Захищено: змінити цю програму може лише тренер.", "Protected: only your coach can change this program.", "Защищено: изменить эту программу может только тренер.", "已保護：僅教練可修改此計畫。"],
  programDays: ["Тривалість програми, днів", "Program length, days", "Длительность программы, дней", "計畫天數"],
  buildAiProgram: ["Відкрити IRON AI для програми", "Open IRON AI to build a program", "Открыть IRON AI для программы", "開啟 IRON AI 建立計畫"],
  // journal
  journalSearch: ["Пошук за назвою…", "Search by title…", "Поиск по названию…", "依名稱搜尋…"],
  calendar: ["Календар", "Calendar", "Календарь", "行事曆"],
  prevMonth: ["Попередній місяць", "Previous month", "Предыдущий месяц", "上個月"],
  nextMonth: ["Наступний місяць", "Next month", "Следующий месяц", "下個月"],
  noWorkouts: ["Тренувань ще немає.", "No workouts yet.", "Тренировок ещё нет.", "尚未有訓練。"],
  volume: ["Обсяг (кг)", "Volume (kg)", "Объём (кг)", "總量（公斤）"],
  setsWord: ["підходів", "sets", "подходов", "組"],
  date: ["Дата", "Date", "Дата", "日期"],
  titleField: ["Назва", "Title", "Название", "名稱"],
  // progress
  period: ["Період", "Period", "Период", "期間"],
  days7: ["7 днів", "7 days", "7 дней", "7 天"],
  days30: ["30 днів", "30 days", "30 дней", "30 天"],
  days90: ["90 днів", "90 days", "90 дней", "90 天"],
  minutesChart: ["Хвилини тренувань", "Training minutes", "Минуты тренировок", "訓練分鐘"],
  volumeChart: ["Тренувальний обсяг, кг", "Training volume, kg", "Тренировочный объём, кг", "訓練總量（公斤）"],
  muscleLoad: ["Навантаження за групами м’язів", "Load by muscle group", "Нагрузка по группам мышц", "各肌群負荷"],
  weightHistory: ["Динаміка ваги тіла", "Body weight trend", "Динамика веса тела", "體重變化"],
  noData: ["Недостатньо даних за цей період.", "Not enough data for this period.", "Недостаточно данных за этот период.", "此期間資料不足。"],
  measurements: ["Фізичні вимірювання", "Physical measurements", "Физические измерения", "身體測量"],
  measurementsPrivate: ["Фотографії та вимірювання приватні й видимі лише вам.", "Photos and measurements are private and visible only to you.", "Фото и измерения приватны и видны только вам.", "照片與測量為隱私，僅您可見。"],
  waist: ["Талія, см", "Waist, cm", "Талия, см", "腰圍（公分）"],
  chest: ["Груди, см", "Chest, cm", "Грудь, см", "胸圍（公分）"],
  hips: ["Стегна, см", "Hips, см", "Бёдра, см", "臀圍（公分）"],
  photo: ["Фото прогресу", "Progress photo", "Фото прогресса", "進度照片"],
  addMeasurement: ["Додати вимірювання", "Add measurement", "Добавить измерение", "新增測量"],
  viewPhoto: ["Переглянути фото", "View photo", "Просмотреть фото", "查看照片"],
  close: ["Закрити", "Close", "Закрыть", "關閉"],
  milestones: ["Досягнення", "Milestones", "Достижения", "里程碑"],
  // nutrition
  nutritionDay: ["День харчування", "Nutrition day", "День питания", "營養日期"],
  addFood: ["Додати прийом їжі", "Add meal entry", "Добавить приём пищи", "新增飲食紀錄"],
  foodTitle: ["Назва продукту / страви", "Product / dish name", "Название продукта / блюда", "食物名稱"],
  amountG: ["Кількість, г (необов’язково)", "Amount, g (optional)", "Количество, г (необязательно)", "份量（公克，選填）"],
  kcal: ["Калорії, ккал", "Calories, kcal", "Калории, ккал", "熱量（大卡）"],
  protein: ["Білки, г", "Protein, g", "Белки, г", "蛋白質（公克）"],
  carbs: ["Вуглеводи, г", "Carbs, g", "Углеводы, г", "碳水化合物（公克）"],
  fat: ["Жири, г", "Fat, g", "Жиры, г", "脂肪（公克）"],
  waterMode: ["Це вода", "This is water", "Это вода", "這是飲水"],
  waterMl: ["Вода, мл", "Water, ml", "Вода, мл", "飲水（毫升）"],
  addWater: ["Додати воду", "Add water", "Добавить воду", "新增飲水"],
  totals: ["Добові підсумки", "Daily totals", "Дневные итоги", "每日總計"],
  waterTotal: ["Води за день", "Water today", "Воды за день", "今日飲水"],
  noEntries: ["Записів за день немає.", "No entries for this day.", "Записей за день нет.", "今天尚無紀錄。"],
  // coach + settings
  myCoach: ["Мій персональний тренер", "My personal coach", "Мой персональный тренер", "我的個人教練"],
  noCoach: ["Тренера ще не підключено. Призначені програми з’являться тут автоматично.", "No coach connected yet. Assigned programs will appear here automatically.", "Тренер ещё не подключён. Назначенные программы появятся здесь автоматически.", "尚未連結教練。指派的計畫將自動顯示於此。"],
  roomLink: ["Перейти до IRON ROOM", "Go to IRON ROOM", "Перейти в IRON ROOM", "前往 IRON ROOM"],
  coachReport: ["Звіт тренеру", "Report to coach", "Отчёт тренеру", "教練報告"],
  reportSessions: ["Сесій за програмою", "Sessions in program", "Сессий по программе", "計畫訓練次數"],
  reportMinutes: ["Хвилин за програмою", "Minutes in program", "Минут по программе", "計畫分鐘數"],
  reportRecent: ["За останні 14 днів", "Last 14 days", "За последние 14 дней", "最近 14 天"],
  reportPrevious: ["За попередні 14 днів", "Previous 14 days", "За предыдущие 14 дней", "前 14 天"],
  consentNote: ["Тренер бачить ваші результати лише з вашої згоди в IRON ROOM.", "Your coach sees your results only with your consent in IRON ROOM.", "Тренер видит ваши результаты только с вашего согласия в IRON ROOM.", "教練僅在您於 IRON ROOM 同意後查看您的成果。"],
  settingsPrivacy: ["Приватність", "Privacy", "Приватность", "隱私"],
  exportData: ["Експортувати мої дані", "Export my data", "Экспорт моих данных", "匯出我的資料"],
  deleteAiData: ["Видалити дані IRON AI", "Delete IRON AI data", "Удалить данные IRON AI", "刪除 IRON AI 資料"],
  deleteAiConfirm: ["Видалити всі дані IRON AI? Дію не можна скасувати.", "Delete all IRON AI data? This cannot be undone.", "Удалить все данные IRON AI? Действие нельзя отменить.", "確定刪除所有 IRON AI 資料嗎？此操作無法復原。"],
  accountNote: ["Керування акаунтом, пристроями та видаленням акаунта — на сторінці кабінету.", "Account, devices and account deletion are managed on the cabinet page.", "Управление аккаунтом, устройствами и удалением аккаунта — на странице кабинета.", "帳號、裝置與帳號刪除請至控制台頁面管理。"],
  openDashboard: ["Відкрити кабінет", "Open cabinet", "Открыть кабинет", "開啟控制台"],
  groupNames: {
    chest: ["Груди", "Chest", "Грудь", "胸部"],
    back: ["Спина", "Back", "Спина", "背部"],
    shoulders: ["Плечі", "Shoulders", "Плечи", "肩膀"],
    arms: ["Руки", "Arms", "Руки", "手臂"],
    core: ["Корпус", "Core", "Корпус", "核心"],
    glutes: ["Сідниці", "Glutes", "Ягодицы", "臀部"],
    quads: ["Квадрицепс", "Quads", "Квадрицепс", "股四頭肌"],
    hamstrings: ["Задня поверхня стегна", "Hamstrings", "Задняя поверхность бедра", "膕繩肌"],
    calves: ["Литки", "Calves", "Икры", "小腿"],
    cardio: ["Кардіо / все тіло", "Cardio / full body", "Кардио / всё тело", "有氧／全身"],
  } as Record<GroupKey, Localized>,
  categoryNames: {
    bodyweight: ["Власна вага", "Bodyweight", "Собственный вес", "自體重量"],
    bottles: ["Пляшки", "Bottles", "Бутылки", "水瓶"],
    bench: ["Лавка", "Bench", "Скамья", "長凳"],
    wall: ["Стіна", "Wall", "Стена", "牆面"],
    limited: ["Обмежений простір", "Limited space", "Ограниченное пространство", "有限空間"],
    warmup: ["Розминка", "Warm-up", "Разминка", "熱身"],
    mobility: ["Мобільність", "Mobility", "Мобильность", "活動度"],
    cardio: ["Кардіо", "Cardio", "Кардио", "有氧"],
    strength: ["Сила", "Strength", "Сила", "力量"],
    recovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
  } as Record<string, Localized>,
} as const;

type CopyKey = keyof typeof copy;

function loc(values: Localized, locale: string): string {
  const index = Math.max(0, locales.indexOf((locales.includes(locale as Locale) ? locale : "uk") as Locale));
  return values[index] ?? values[0];
}

type PlanItem = { exercise: string; sets: number; reps: number; seconds?: number; rest: number; weightGrams?: number };
type SessionLog = { exerciseId: string; reps: number; weightGrams: number; durationSec?: number };
type ActiveSession = {
  id: string; title: string; sourceId: string | null;
  items: PlanItem[]; logs: SessionLog[]; sentLogs: number; workoutCreated: boolean;
  exIndex: number; setIndex: number; startedAt: number; accumulatedMs: number;
  paused: boolean; pausedAt: number | null; restEndsAt: number | null;
  phase: "training" | "finish" | "saving";
};

const SESSION_KEY = "iron-athlete-session-v1";
const TAB_KEY = "iron-athlete-tab-v1";
const FAV_KEY = "iron-athlete-favorites-v1";

function todayDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeItems(raw: unknown): PlanItem[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set(ZERO_EXERCISES.map((item) => item.id));
  const out: PlanItem[] = [];
  for (const row of raw) {
    const r = row as any;
    const id = String(r?.exercise ?? r?.id ?? "");
    if (!valid.has(id)) continue;
    const ex = ZERO_EXERCISES.find((item) => item.id === id);
    const seconds = typeof r?.seconds === "number" && r.seconds > 0 ? Math.round(r.seconds) : undefined;
    out.push({
      exercise: id,
      sets: Math.min(10, Math.max(1, Math.round(Number(r?.sets) || 1))),
      reps: Math.max(0, Math.round(Number(r?.reps) || (seconds ? 0 : ex?.dose.kind === "reps" ? ex.dose.min : 10))),
      seconds,
      rest: Math.min(600, Math.max(0, Math.round(Number(r?.rest) || 60))),
      weightGrams: typeof r?.weightGrams === "number" && r.weightGrams > 0 ? Math.round(r.weightGrams) : undefined,
    });
  }
  return out.slice(0, 20);
}

function loadSession(): ActiveSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSession;
    if (!parsed?.id || !Array.isArray(parsed.items) || !parsed.items.length) return null;
    if (!parsed.paused) { parsed.paused = true; parsed.pausedAt = Date.now(); }
    return parsed;
  } catch { return null; }
}

function elapsedMs(session: ActiveSession, now: number): number {
  const running = session.paused ? (session.pausedAt ?? now) : now;
  return Math.max(0, session.accumulatedMs + (running - session.startedAt));
}

export function AthleteCabinet({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useRef, useState } = react;
  const text = (key: CopyKey) => loc(copy[key] as unknown as Localized, locale);
  const exName = (id: string) => {
    const ex = ZERO_EXERCISES.find((item) => item.id === id);
    return ex ? loc(ex.name, locale) : id;
  };

  const [tab, setTabState] = useState<string>(() => {
    try { return window.localStorage.getItem(TAB_KEY) || "overview"; } catch { return "overview"; }
  });
  const setTab = (next: string) => {
    setTabState(next);
    try { window.localStorage.setItem(TAB_KEY, next); } catch { /* private mode */ }
  };
  const [loading, setLoading] = useState<boolean>(Boolean(accountId));
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [me, setMe] = useState<any>(null);
  const [accountProfile, setAccountProfile] = useState<any>(null);
  const [aiOverview, setAiOverview] = useState<any>(null);
  const [trainingProfile, setTrainingProfile] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [levelData, setLevelData] = useState<any>(null);
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [measurements, setMeasurements] = useState<any[]>([]);
  const [session, setSession] = useState<ActiveSession | null>(() => loadSession());
  const [nowTick, setNowTick] = useState<number>(Date.now());
  const [confirmDiscard, setConfirmDiscard] = useState<boolean>(false);
  const [finMinutes, setFinMinutes] = useState<string>("");
  const [finRpe, setFinRpe] = useState<string>("5");
  const [finNotes, setFinNotes] = useState<string>("");
  const [setRepsInput, setSetRepsInput] = useState<string>("");
  const [setWeightInput, setSetWeightInput] = useState<string>("");

  // builder
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState<string>("");
  const [draftItems, setDraftItems] = useState<PlanItem[]>([]);
  const [builderPick, setBuilderPick] = useState<string>(ZERO_EXERCISES[0]?.id ?? "");
  // catalog
  const [catQuery, setCatQuery] = useState<string>("");
  const [catGroup, setCatGroup] = useState<string>("");
  const [catCategory, setCatCategory] = useState<string>("");
  const [catDifficulty, setCatDifficulty] = useState<string>("");
  const [favOnly, setFavOnly] = useState<boolean>(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(window.localStorage.getItem(FAV_KEY) || "[]"); } catch { return []; }
  });
  // journal
  const [journalQuery, setJournalQuery] = useState<string>("");
  const [monthCursor, setMonthCursor] = useState<string>(todayDay().slice(0, 7));
  const [openWorkout, setOpenWorkout] = useState<string | null>(null);
  const [workoutSets, setWorkoutSets] = useState<any[]>([]);
  const [editWorkoutId, setEditWorkoutId] = useState<string | null>(null);
  const [deleteWorkoutId, setDeleteWorkoutId] = useState<string | null>(null);
  // progress
  const [periodDays, setPeriodDays] = useState<number>(30);
  const [photoData, setPhotoData] = useState<string>("");
  const [viewPhotoId, setViewPhotoId] = useState<string | null>(null);
  const [viewPhotoSrc, setViewPhotoSrc] = useState<string>("");
  const [deleteMeasurementId, setDeleteMeasurementId] = useState<string | null>(null);
  // nutrition
  const [nutritionDay, setNutritionDay] = useState<string>(todayDay());
  const [nutritionEntries, setNutritionEntries] = useState<any[]>([]);
  const [nutritionTotals, setNutritionTotals] = useState<any>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  // profile forms
  const [profileName, setProfileName] = useState<string>("");
  const [profileSearchable, setProfileSearchable] = useState<boolean>(false);
  const [tpGoal, setTpGoal] = useState<string>("strength");
  const [tpLevel, setTpLevel] = useState<string>("beginner");
  const [tpEquipment, setTpEquipment] = useState<string>("bodyweight");
  const [tpHeight, setTpHeight] = useState<string>("");
  const [tpTarget, setTpTarget] = useState<string>("");
  const [tpSpace, setTpSpace] = useState<string>("");
  const [tpUnits, setTpUnits] = useState<string>("metric");
  const [tpWeightNow, setTpWeightNow] = useState<string>("");
  const [aiGoal, setAiGoal] = useState<string>("strength");
  const [aiLevel, setAiLevel] = useState<string>("beginner");
  const [aiInventory, setAiInventory] = useState<string[]>(["none"]);
  const [aiLimitations, setAiLimitations] = useState<string>("");
  const [aiDays, setAiDays] = useState<string>("3");
  const [aiMinutes, setAiMinutes] = useState<string>("30");
  const [aiBirthYear, setAiBirthYear] = useState<string>("");
  const [aiShare, setAiShare] = useState<boolean>(false);
  // coach
  const [coachReport, setCoachReport] = useState<any>(null);

  const busyRef = useRef<boolean>(false);

  async function run(task: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try { await task(); }
    catch (caught: any) {
      const message = String(caught?.message ?? caught ?? "");
      setError(message.includes("age_required") ? text("ageRequired") : text("errorGeneric"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function flashSaved() {
    setNotice(text("saved"));
    window.setTimeout(() => setNotice(""), 2600);
  }

  async function loadNutrition(day: string) {
    const data: any = await api("nutrition?day=" + day);
    setNutritionEntries(data.entries ?? []);
    setNutritionTotals(data.totals ?? null);
  }

  async function loadData() {
    const [meData, accountData, aiData, tpData, plansData, assignmentsData, analyticsData, levelApiData, workoutsData, measurementsData] = await Promise.all([
      api("me"),
      api("account/profile").catch(() => null),
      api("ai/overview").catch(() => null),
      api("training/profile").catch(() => null),
      api("training/plans").catch(() => ({ plans: [] })),
      api("training/assignments").catch(() => ({ assignments: [] })),
      api("training/analytics").catch(() => null),
      api("level").catch(() => null),
      api("workouts").catch(() => ({ workouts: [] })),
      api("athlete/measurements").catch(() => ({ measurements: [] })),
    ]);
    setMe((meData as any)?.account ?? null);
    setAccountProfile(accountData);
    setAiOverview(aiData);
    const tp = (tpData as any)?.profile ?? null;
    setTrainingProfile(tp);
    setPlans((plansData as any)?.plans ?? []);
    setAssignments((assignmentsData as any)?.assignments ?? []);
    setAnalytics(analyticsData);
    setLevelData(levelApiData);
    setWorkouts((workoutsData as any)?.workouts ?? []);
    setMeasurements((measurementsData as any)?.measurements ?? []);
    if (accountData && typeof accountData === "object") {
      setProfileName((accountData as any).account?.name ?? "");
      setProfileSearchable(Boolean((accountData as any).searchable));
    }
    if (tp) {
      setTpGoal(tp.goal ?? "strength");
      setTpLevel(tp.level ?? "beginner");
      setTpEquipment(tp.equipment ?? "bodyweight");
      setTpHeight(tp.height_cm ? String(tp.height_cm) : "");
      setTpTarget(tp.target_weight_g ? String(Math.round(tp.target_weight_g / 100) / 10) : "");
      setTpSpace(tp.space ?? "");
      setTpUnits(tp.units ?? "metric");
    }
    const settings = (aiData as any)?.settings;
    if (settings) {
      setAiGoal(settings.goal ?? "strength");
      setAiLevel(settings.level ?? "beginner");
      setAiInventory(Array.isArray(settings.inventory) ? settings.inventory : ["none"]);
      setAiLimitations(settings.limitations ?? "");
      setAiDays(String(settings.daysPerWeek ?? 3));
      setAiMinutes(String(settings.minutes ?? 30));
      setAiBirthYear(settings.birthYear ? String(settings.birthYear) : "");
      setAiShare(Boolean(settings.shareProgress));
    }
    await loadNutrition(todayDay()).catch(() => undefined);
  }

  useEffect(() => {
    if (!accountId) return;
    let alive = true;
    (async () => {
      try { await loadData(); } catch { if (alive) setError(text("errorGeneric")); }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  useEffect(() => {
    if (!session || session.phase !== "training") return;
    const timer = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [session?.phase, session?.id]);

  useEffect(() => {
    try {
      if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(SESSION_KEY);
    } catch { /* storage unavailable */ }
  }, [session]);

  useEffect(() => {
    try { window.localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch { /* ignore */ }
  }, [favorites]);

  const persistSession = (next: ActiveSession | null) => setSession(next);

  function startSession(title: string, rawItems: unknown, sourceId: string | null) {
    const items = normalizeItems(rawItems);
    if (!items.length) { setError(text("emptyWorkout")); return; }
    const first = items[0];
    persistSession({
      id: crypto.randomUUID(), title: title || text("nextWorkout"), sourceId,
      items, logs: [], sentLogs: 0, workoutCreated: false,
      exIndex: 0, setIndex: 0, startedAt: Date.now(), accumulatedMs: 0,
      paused: false, pausedAt: null, restEndsAt: null, phase: "training",
    });
    setSetRepsInput(first.seconds ? String(first.seconds) : String(first.reps));
    setSetWeightInput(first.weightGrams ? String(first.weightGrams / 1000) : "0");
    setFinNotes("");
    setConfirmDiscard(false);
    setTab("training");
  }

  function startFromToday() {
    const today = aiOverview?.today;
    if (!today) return;
    if (today.source === "coach" && aiOverview?.coachProgram) {
      startSession(aiOverview.coachProgram.title, aiOverview.coachProgram.items, aiOverview.coachProgram.id ?? null);
    } else if (today.source === "program") {
      startSession(today.title ?? text("aiProgram"), today.items, today.programId ?? aiOverview?.program?.id ?? null);
    } else {
      startSession(today.title ?? text("nextWorkout"), today.items, null);
    }
  }

  async function finishSessionSave() {
    if (!session) return;
    await run(async () => {
      let current = { ...session, phase: "saving" as const };
      persistSession(current);
      if (!current.workoutCreated) {
        const minutes = Math.min(600, Math.max(1, Math.round(elapsedMs(current, Date.now()) / 60000) || Number(finMinutes) || 1));
        const payload: Record<string, unknown> = {
          id: current.id, title: current.title, date: todayDay(), minutes,
          rpe: Number(finRpe) || null, notes: finNotes.trim() || null,
        };
        if (current.sourceId) payload.sourceId = current.sourceId;
        await api("workouts", "POST", payload);
        current = { ...current, workoutCreated: true };
        persistSession(current);
      }
      while (current.sentLogs < current.logs.length) {
        const log = current.logs[current.sentLogs];
        await api("workouts/" + current.id + "/sets", "POST", log.durationSec ? { exerciseId: log.exerciseId, durationSec: log.durationSec, weightGrams: log.weightGrams } : { exerciseId: log.exerciseId, reps: log.reps, weightGrams: log.weightGrams });
        current = { ...current, sentLogs: current.sentLogs + 1 };
        persistSession(current);
      }
      persistSession(null);
      setNotice(text("savedWorkout"));
      window.setTimeout(() => setNotice(""), 3000);
      await loadData();
      setTab("journal");
    });
  }

  if (!accountId) {
    return el("div", { className: "athlete-cabinet" },
      el("p", null, text("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, text("login")),
    );
  }
  if (me?.role === "coach") {
    return el("div", { className: "athlete-cabinet" }, el("p", null, text("coachView")), el("a", { className: "button primary", href: "/coach" }, "COACH CENTER"));
  }
  if (loading) {
    return el("div", { className: "athlete-cabinet" }, el("p", { role: "status" }, text("loading")));
  }

  const tabs: Array<[string, CopyKey]> = [
    ["overview", "tabOverview"], ["profile", "tabProfile"], ["training", "tabTraining"],
    ["catalog", "tabCatalog"], ["programs", "tabPrograms"], ["journal", "tabJournal"],
    ["progress", "tabProgress"], ["nutrition", "tabNutrition"], ["coach", "tabCoach"], ["settings", "tabSettings"],
  ];

  const settings = aiOverview?.settings;
  const goalLabels: Record<string, CopyKey> = {
    strength: "goalStrength", mobility: "goalMobility", conditioning: "goalConditioning",
  };
  const goalKey = goalLabels[String(settings?.goal ?? trainingProfile?.goal ?? "strength")];
  const goalLabel = goalKey ? text(goalKey) : text("goalStrength");
  const progress = aiOverview?.progress;
  const recovery = aiOverview?.recovery;
  const activeProgramTitle = aiOverview?.coachProgram?.title ?? aiOverview?.program?.title ?? null;
  const initials = (me?.name ?? "?").trim().split(/\s+/).slice(0, 2).map((w: string) => w.charAt(0).toUpperCase()).join("") || "?";
  const recordsTop = (analytics?.records ?? []).slice(0, 5);

  let body: any = null;

  const statCard = (label: string, value: string) => el("div", { className: "athlete-stat" }, el("strong", null, value), el("small", null, label));

  if (tab === "overview") {
    const recent = workouts.slice(0, 5);
    const recKey = recovery?.recommendation === "rest" ? "recRest" : recovery?.recommendation === "light" ? "recLight" : "recFull";
    body = el("div", { className: "athlete-stack" },
      session ? el("div", { className: "athlete-notice", role: "status" },
        el("span", null, `${text("resumeSession")}: ${session.title}`),
        el("button", { className: "button primary", onClick: () => setTab("training") }, text("resume")),
      ) : null,
      el("div", { className: "athlete-hello" },
        el("div", { className: "athlete-avatar", "aria-hidden": true }, initials),
        el("div", null,
          el("h3", null, `${text("hello")}, ${me?.name ?? ""}`),
          el("p", null, `${text("goal")}: ${goalLabel}`),
          el("p", null, activeProgramTitle ? `${text("activeProgram")}: ${activeProgramTitle}` : text("noProgram")),
        ),
      ),
      el("div", { className: "athlete-grid" },
        statCard(text("weekStats") + " · " + text("sessions"), String(progress?.sessions7 ?? 0)),
        statCard(text("weekStats") + " · " + text("minutesWord"), String(progress?.minutes30 ? `${progress.minutes30} / 30d` : (progress?.sessions30 ?? 0))),
        statCard(text("streak"), String(levelData?.streak ?? progress?.streak ?? 0)),
        statCard(text("levelWord"), levelData ? `${levelData.level}` : "—"),
        statCard(text("sessions") + " · 30d", String(progress?.sessions30 ?? 0)),
        statCard(text("minutesWord") + " · 30d", String(progress?.minutes30 ?? 0)),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("nextWorkout")),
        el("p", null, aiOverview?.today?.title ?? aiOverview?.coachProgram?.title ?? aiOverview?.program?.title ?? text("noProgram")),
        el("button", { className: "button primary", disabled: busy || !aiOverview?.today, onClick: startFromToday }, text("startWorkout")),
        !trainingProfile ? el("p", { className: "athlete-hint" }, text("editProfileFirst")) : null,
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("recovery")),
        el("p", null, text(recKey as CopyKey)),
        recovery ? el("p", { className: "athlete-hint" }, `${text("wellbeing")}: ${recovery.wellbeing ?? "—"} · ${text("soreness")}: ${recovery.soreness ?? 0}`) : null,
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("recentResults")),
        recent.length ? el("ul", { className: "athlete-list" }, ...recent.map((w: any) => el("li", { key: w.id }, `${w.completed_on} · ${w.title} · ${w.minutes} ${text("minutesWord")}`))) : el("p", null, text("noWorkouts")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("records")),
        recordsTop.length ? el("ul", { className: "athlete-list" }, ...recordsTop.map((r: any) => el("li", { key: r.exercise_id }, `${exName(r.exercise_id)} · ${(r.max_weight_grams / 1000).toFixed(1)} ${locale.startsWith("zh") ? "公斤" : "kg"} · ${r.max_reps} ${text("reps")}`))) : el("p", null, text("noRecords")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("quickLinks")),
        el("div", { className: "athlete-quick-row" },
          el("a", { className: "button secondary", href: "/zero" }, "ZERO EQUIPMENT"),
          el("a", { className: "button secondary", href: "/ai" }, "IRON AI"),
          el("button", { className: "button secondary", onClick: () => setTab("journal") }, text("tabJournal")),
          el("button", { className: "button secondary", onClick: () => setTab("nutrition") }, text("tabNutrition")),
          el("button", { className: "button secondary", onClick: () => setTab("coach") }, text("tabCoach")),
        ),
      ),
    );
  } else if (tab === "profile") {
    const latestWeight = measurements.find((m: any) => m.weight_g != null);
    body = el("div", { className: "athlete-stack" },
      el("form", { className: "athlete-panel athlete-form", onSubmit: (event: any) => { event.preventDefault(); void run(async () => { await api("account/profile", "PUT", { name: profileName.trim(), searchable: profileSearchable }); await loadData(); flashSaved(); }); } },
        el("h4", null, text("accountName")),
        el("label", null, text("accountName"), el("input", { value: profileName, onChange: (e: any) => setProfileName(e.target.value), maxLength: 80, required: true })),
        el("label", { className: "athlete-check" }, el("input", { type: "checkbox", checked: profileSearchable, onChange: (e: any) => setProfileSearchable(e.target.checked) }), text("searchable")),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
      ),
      el("form", { className: "athlete-panel athlete-form", onSubmit: (event: any) => { event.preventDefault(); void run(async () => { await api("training/profile", "PUT", { goal: tpGoal, level: tpLevel, equipment: tpEquipment, heightCm: tpHeight ? Number(tpHeight) : null, targetWeightGrams: tpTarget ? Math.round(Number(tpTarget) * 1000) : null, space: tpSpace || null, units: tpUnits }); if (tpWeightNow) await api("athlete/measurements", "POST", { date: todayDay(), weightGrams: Math.round(Number(tpWeightNow) * 1000) }); await loadData(); flashSaved(); }); } },
        el("h4", null, text("tabProfile")),
        el("label", null, text("goal"),
          el("select", { value: tpGoal, onChange: (e: any) => setTpGoal(e.target.value) },
            el("option", { value: "strength" }, text("goalStrength")),
            el("option", { value: "mobility" }, text("goalMobility")),
            el("option", { value: "conditioning" }, text("goalConditioning")))),
        el("label", null, text("levelWord"),
          el("select", { value: tpLevel, onChange: (e: any) => setTpLevel(e.target.value) },
            el("option", { value: "beginner" }, text("levelBeginner")),
            el("option", { value: "intermediate" }, text("levelIntermediate")))),
        el("label", null, text("equipment"),
          el("select", { value: tpEquipment, onChange: (e: any) => setTpEquipment(e.target.value) },
            el("option", { value: "bodyweight" }, text("equipBodyweight")),
            el("option", { value: "dumbbells" }, text("equipDumbbells")))),
        el("label", null, text("heightCm"), el("input", { type: "number", min: 50, max: 250, value: tpHeight, onChange: (e: any) => setTpHeight(e.target.value) })),
        el("label", null, `${text("weightNow")}${latestWeight ? ` (${(latestWeight.weight_g / 1000).toFixed(1)} kg)` : ""}`, el("input", { type: "number", step: "0.1", min: 20, max: 500, value: tpWeightNow, onChange: (e: any) => setTpWeightNow(e.target.value) })),
        el("label", null, text("targetWeight"), el("input", { type: "number", step: "0.1", min: 20, max: 500, value: tpTarget, onChange: (e: any) => setTpTarget(e.target.value) })),
        el("label", null, text("space"),
          el("select", { value: tpSpace, onChange: (e: any) => setTpSpace(e.target.value) },
            el("option", { value: "" }, "—"),
            el("option", { value: "small" }, text("spaceSmall")),
            el("option", { value: "medium" }, text("spaceMedium")),
            el("option", { value: "large" }, text("spaceLarge")))),
        el("label", null, text("units"),
          el("select", { value: tpUnits, onChange: (e: any) => setTpUnits(e.target.value) },
            el("option", { value: "metric" }, text("unitMetric")),
            el("option", { value: "imperial" }, text("unitImperial")))),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
      ),
      el("form", { className: "athlete-panel athlete-form", onSubmit: (event: any) => { event.preventDefault(); void run(async () => { await api("ai/settings", "PUT", { goal: aiGoal, level: aiLevel, inventory: aiInventory, limitations: aiLimitations, daysPerWeek: Number(aiDays), minutes: Number(aiMinutes), birthYear: aiBirthYear ? Number(aiBirthYear) : null, shareProgress: aiShare }); await loadData(); flashSaved(); }); } },
        el("h4", null, text("goalAi")),
        el("label", null, text("birthYear"), el("input", { type: "number", min: 1920, max: 2026, value: aiBirthYear, onChange: (e: any) => setAiBirthYear(e.target.value) })),
        el("label", null, text("goalAi"),
          el("select", { value: aiGoal, onChange: (e: any) => setAiGoal(e.target.value) },
            el("option", { value: "strength" }, text("goalStrength")),
            el("option", { value: "mobility" }, text("goalMobility")),
            el("option", { value: "conditioning" }, text("goalConditioning")),
            el("option", { value: "endurance" }, "Endurance"),
            el("option", { value: "fitness" }, "Fitness"),
            el("option", { value: "fatloss" }, "Fatloss (18+)"),
            el("option", { value: "return" }, "Return"))),
        el("label", null, text("levelWord"),
          el("select", { value: aiLevel, onChange: (e: any) => setAiLevel(e.target.value) },
            el("option", { value: "beginner" }, text("levelBeginner")),
            el("option", { value: "intermediate" }, text("levelIntermediate")),
            el("option", { value: "advanced" }, text("levelAdvanced")))),
        el("fieldset", { className: "athlete-fieldset" },
          el("legend", null, text("inventory")),
          ...(["none", "bottles", "bench", "wall"] as const).map((invKey) => el("label", { key: invKey, className: "athlete-check" },
            el("input", { type: "checkbox", checked: aiInventory.includes(invKey), onChange: (e: any) => setAiInventory((prev: string[]) => e.target.checked ? [...prev, invKey] : prev.filter((v) => v !== invKey)) }),
            text((`inv${invKey.charAt(0).toUpperCase()}${invKey.slice(1)}`) as CopyKey)))),
        el("label", null, text("limitations"), el("input", { value: aiLimitations, maxLength: 500, onChange: (e: any) => setAiLimitations(e.target.value) })),
        el("label", null, text("daysPerWeek"), el("input", { type: "number", min: 1, max: 7, value: aiDays, onChange: (e: any) => setAiDays(e.target.value) })),
        el("label", null, text("minutesPerSession"), el("input", { type: "number", min: 10, max: 180, step: 5, value: aiMinutes, onChange: (e: any) => setAiMinutes(e.target.value) })),
        el("label", { className: "athlete-check" }, el("input", { type: "checkbox", checked: aiShare, onChange: (e: any) => setAiShare(e.target.checked) }), text("shareProgress")),
        el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
      ),
    );
  } else if (tab === "training") {
    if (session) {
      const now = nowTick;
      const elapsed = elapsedMs(session, now);
      const mm = String(Math.floor(elapsed / 60000)).padStart(2, "0");
      const ss = String(Math.floor((elapsed % 60000) / 1000)).padStart(2, "0");
      const item = session.items[Math.min(session.exIndex, session.items.length - 1)];
      const ex = ZERO_EXERCISES.find((candidate) => item && candidate.id === item.exercise);
      const restLeft = session.restEndsAt ? Math.max(0, Math.ceil((session.restEndsAt - now) / 1000)) : 0;
      const timed = Boolean(item?.seconds);
      const logSet = () => {
        if (!item || session.phase !== "training") return;
        const durationSec = timed ? Math.min(3600, Math.max(1, Math.round(Number(setRepsInput) || item.seconds || 30))) : 0;
        const reps = timed ? 0 : Math.max(1, Math.round(Number(setRepsInput) || item.reps));
        const weightGrams = Math.max(0, Math.round((Number(setWeightInput) || 0) * 1000));
        const logs = [...session.logs, { exerciseId: item.exercise, reps, weightGrams, ...(durationSec ? { durationSec } : {}) }];
        const lastSet = session.setIndex + 1 >= item.sets;
        const lastExercise = lastSet && session.exIndex + 1 >= session.items.length;
        const next: ActiveSession = {
          ...session, logs,
          exIndex: lastSet ? session.exIndex + 1 : session.exIndex,
          setIndex: lastSet ? 0 : session.setIndex + 1,
          restEndsAt: lastExercise ? null : Date.now() + (item.rest || 0) * 1000,
          phase: lastExercise ? "finish" : "training",
        };
        persistSession(next);
        if (!lastExercise) {
          const nextItem = next.items[Math.min(next.exIndex, next.items.length - 1)];
          if (nextItem) {
            setSetRepsInput(nextItem.seconds ? String(nextItem.seconds) : String(nextItem.reps));
            setSetWeightInput(nextItem.weightGrams ? String(nextItem.weightGrams / 1000) : setWeightInput);
          }
        } else {
          setFinMinutes(String(Math.max(1, Math.round(elapsedMs(next, Date.now()) / 60000))));
        }
      };
      const togglePause = () => {
        if (session.paused) {
          const resumed: ActiveSession = { ...session, paused: false, pausedAt: null, startedAt: Date.now(), accumulatedMs: elapsedMs(session, Date.now()) };
          persistSession(resumed);
        } else {
          persistSession({ ...session, paused: true, pausedAt: Date.now() });
        }
      };
      const skip = () => {
        const lastExercise = session.exIndex + 1 >= session.items.length;
        const next: ActiveSession = { ...session, exIndex: session.exIndex + 1, setIndex: 0, restEndsAt: null, phase: lastExercise ? "finish" : "training" };
        persistSession(next);
        const nextItem = next.items[Math.min(next.exIndex, next.items.length - 1)];
        if (nextItem && !lastExercise) {
          setSetRepsInput(nextItem.seconds ? String(nextItem.seconds) : String(nextItem.reps));
          setSetWeightInput(nextItem.weightGrams ? String(nextItem.weightGrams / 1000) : "0");
        } else if (lastExercise) {
          setFinMinutes(String(Math.max(1, Math.round(elapsedMs(next, Date.now()) / 60000))));
        }
      };
      body = el("div", { className: "athlete-stack" },
        el("section", { className: "athlete-panel athlete-live" },
          el("h4", null, session.title),
          el("p", { className: "athlete-timer", "aria-label": text("elapsed") }, `${mm}:${ss}`),
          session.phase === "finish" || session.phase === "saving" ? el("div", { className: "athlete-form" },
            el("h5", null, text("finishSummary")),
            el("p", null, `${text("loggedSets")}: ${session.logs.length}`),
            el("label", null, text("minutes"), el("input", { type: "number", min: 1, max: 600, value: finMinutes, onChange: (e: any) => setFinMinutes(e.target.value) })),
            el("label", null, text("effort"), el("input", { type: "number", min: 1, max: 10, value: finRpe, onChange: (e: any) => setFinRpe(e.target.value) })),
            el("label", null, text("notes"), el("input", { value: finNotes, maxLength: 500, onChange: (e: any) => setFinNotes(e.target.value) })),
            el("div", { className: "athlete-actions" },
              el("button", { className: "button primary", disabled: busy, onClick: () => { void finishSessionSave(); } }, text(session.phase === "saving" ? "saving" : "saveResult")),
              session.phase !== "saving" ? el("button", { className: "button secondary", onClick: () => persistSession({ ...session, phase: "training", exIndex: Math.max(0, session.items.length - 1), setIndex: 0 }) }, text("backToWorkout")) : null,
            ),
          ) : el("div", null,
            item ? el("div", null,
              el("p", { className: "athlete-current" }, `${text("exerciseOf")} ${session.exIndex + 1} ${text("ofWord")} ${session.items.length}: ${exName(item.exercise)}`),
              el("p", null, `${text("setOf")} ${session.setIndex + 1} ${text("ofWord")} ${item.sets} · ${timed ? `${text("targetSec")}: ${item.seconds}` : `${text("targetReps")}: ${item.reps}`}`),
              restLeft > 0 ? el("p", { className: "athlete-rest", role: "status" }, `${text("restTimer")}: ${restLeft} ${text("seconds")}`) : null,
              el("div", { className: "athlete-inline" },
                el("label", null, timed ? text("seconds") : text("repsDone"), el("input", { type: "number", min: 1, max: timed ? 3600 : 200, value: setRepsInput, onChange: (e: any) => setSetRepsInput(e.target.value) })),
                el("label", null, text("weightDone"), el("input", { type: "number", step: "0.5", min: 0, max: 1000, value: setWeightInput, onChange: (e: any) => setSetWeightInput(e.target.value) })),
              ),
              ex ? el("p", { className: "athlete-hint" }, loc(ex.technique, locale)) : null,
            ) : null,
            el("div", { className: "athlete-actions" },
              el("button", { className: "button primary", disabled: busy || session.paused, onClick: logSet }, text("logSet")),
              el("button", { className: "button secondary", onClick: togglePause }, session.paused ? text("resumeWord") : text("pause")),
              el("button", { className: "button secondary", disabled: busy, onClick: skip }, text("skipExercise")),
              el("button", { className: "button secondary", disabled: busy, onClick: () => { setFinMinutes(String(Math.max(1, Math.round(elapsed / 60000)))); persistSession({ ...session, phase: "finish" }); } }, text("finishWorkout")),
            ),
          ),
          el("div", { className: "athlete-danger-row" },
            confirmDiscard
              ? el("span", null, text("confirmDiscard"), el("button", { className: "button danger", onClick: () => { persistSession(null); setConfirmDiscard(false); } }, text("discard")))
              : el("button", { className: "button secondary", onClick: () => setConfirmDiscard(true) }, text("discard")),
          ),
        ),
      );
    } else {
      const updateItem = (index: number, patch: Partial<PlanItem>) => setDraftItems((prev) => prev.map((row, i) => i === index ? { ...row, ...patch } : row));
      body = el("div", { className: "athlete-stack" },
        el("section", { className: "athlete-panel" },
          el("h4", null, text("builder")),
          el("div", { className: "athlete-form" },
            el("label", null, text("templateTitle"), el("input", { value: draftTitle, maxLength: 120, onChange: (e: any) => setDraftTitle(e.target.value) })),
            el("div", { className: "athlete-inline" },
              el("select", { value: builderPick, onChange: (e: any) => setBuilderPick(e.target.value), "aria-label": text("addExercise") },
                ...ZERO_EXERCISES.map((item) => el("option", { key: item.id, value: item.id }, loc(item.name, locale)))),
              el("button", { className: "button secondary", disabled: busy, onClick: () => {
                const ex = ZERO_EXERCISES.find((item) => item.id === builderPick);
                if (!ex) return;
                setDraftItems((prev) => [...prev, { exercise: ex.id, sets: 3, reps: ex.dose.kind === "reps" ? ex.dose.min : 10, seconds: ex.dose.kind === "time" ? ex.dose.min : undefined, rest: 60 }]);
              } }, text("addExercise")),
            ),
            draftItems.length ? el("ol", { className: "athlete-builder-list" }, ...draftItems.map((row, index) => {
              const ex = ZERO_EXERCISES.find((item) => item.id === row.exercise);
              const timed = ex?.dose.kind === "time";
              return el("li", { key: index, className: "athlete-builder-row" },
                el("strong", null, `${index + 1}. ${exName(row.exercise)}`),
                el("label", null, text("sets"), el("input", { type: "number", min: 1, max: 10, value: row.sets, onChange: (e: any) => updateItem(index, { sets: Math.max(1, Number(e.target.value) || 1) }) })),
                timed
                  ? el("label", null, text("seconds"), el("input", { type: "number", min: 1, max: 3600, value: row.seconds ?? 30, onChange: (e: any) => updateItem(index, { seconds: Math.max(1, Number(e.target.value) || 1), reps: 0 }) }))
                  : el("label", null, text("reps"), el("input", { type: "number", min: 1, max: 100, value: row.reps, onChange: (e: any) => updateItem(index, { reps: Math.max(0, Number(e.target.value) || 0), seconds: undefined }) })),
                el("label", null, text("weightKg"), el("input", { type: "number", step: "0.5", min: 0, max: 1000, value: row.weightGrams ? row.weightGrams / 1000 : "", placeholder: "0", onChange: (e: any) => { const v = Number(e.target.value); updateItem(index, { weightGrams: v > 0 ? Math.round(v * 1000) : undefined }); } })),
                el("label", null, text("restSec"), el("input", { type: "number", min: 0, max: 600, value: row.rest, onChange: (e: any) => updateItem(index, { rest: Math.max(0, Number(e.target.value) || 0) }) })),
                el("span", { className: "athlete-actions" },
                  el("button", { className: "button secondary", type: "button", disabled: index === 0, onClick: () => setDraftItems((prev) => { const next = [...prev]; const tmp = next[index - 1]; next[index - 1] = next[index]; next[index] = tmp; return next; }) }, text("up")),
                  el("button", { className: "button secondary", type: "button", disabled: index === draftItems.length - 1, onClick: () => setDraftItems((prev) => { const next = [...prev]; const tmp = next[index + 1]; next[index + 1] = next[index]; next[index] = tmp; return next; }) }, text("down")),
                  el("button", { className: "button secondary", type: "button", onClick: () => setDraftItems((prev) => prev.filter((_, i) => i !== index)) }, text("remove"))),
              );
            })) : el("p", { className: "athlete-hint" }, text("emptyWorkout")),
            el("div", { className: "athlete-actions" },
              el("button", { className: "button primary", disabled: busy || !draftItems.length || !draftTitle.trim(), onClick: () => void run(async () => {
                const payload = { title: draftTitle.trim(), items: draftItems };
                if (draftId) await api("training/plans/" + draftId, "PUT", payload);
                else await api("training/plans", "POST", payload);
                await loadData(); flashSaved();
              }) }, text("saveTemplate")),
              el("button", { className: "button secondary", disabled: busy || !draftItems.length, onClick: () => startSession(draftTitle.trim() || text("nextWorkout"), draftItems, draftId) }, text("startWorkout")),
              draftId || draftItems.length ? el("button", { className: "button secondary", onClick: () => { setDraftId(null); setDraftTitle(""); setDraftItems([]); } }, text("discard")) : null,
            ),
          ),
        ),
        el("section", { className: "athlete-panel" },
          el("h4", null, text("myTemplates")),
          plans.length ? el("ul", { className: "athlete-list" }, ...plans.map((plan: any) => el("li", { key: plan.id, className: "athlete-row" },
            el("span", null, `${plan.title} · ${(plan.items ?? []).length} ${text("setsWord")}`),
            el("span", { className: "athlete-actions" },
              el("button", { className: "button primary", disabled: busy, onClick: () => startSession(plan.title, plan.items, plan.id) }, text("startWorkout")),
              el("button", { className: "button secondary", disabled: busy, onClick: () => { setDraftId(plan.id); setDraftTitle(plan.title); setDraftItems(normalizeItems(plan.items)); } }, text("edit")),
              el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { await api("training/plans/" + plan.id, "DELETE"); await loadData(); }) }, text("delete"))),
          ))) : el("p", null, text("noTemplates")),
        ),
      );
    }
  } else if (tab === "catalog") {
    const query = catQuery.trim().toLowerCase();
    const filtered = ZERO_EXERCISES.filter((item) => {
      if (catGroup && item.group !== catGroup) return false;
      if (catCategory && item.category !== catCategory) return false;
      if (catDifficulty && item.difficulty !== Number(catDifficulty)) return false;
      if (favOnly && !favorites.includes(item.id)) return false;
      if (query && !(item.name.join(" ").toLowerCase().includes(query) || item.id.includes(query))) return false;
      return true;
    });
    const groups = [...new Set(ZERO_EXERCISES.map((i) => i.group))];
    const categories = [...new Set(ZERO_EXERCISES.map((i) => i.category))];
    body = el("div", { className: "athlete-stack" },
      el("div", { className: "athlete-filters" },
        el("input", { value: catQuery, onChange: (e: any) => setCatQuery(e.target.value), placeholder: text("searchPlaceholder"), "aria-label": text("searchPlaceholder") }),
        el("select", { value: catGroup, onChange: (e: any) => setCatGroup(e.target.value), "aria-label": text("allGroups") },
          el("option", { value: "" }, text("allGroups")),
          ...groups.map((g) => el("option", { key: g, value: g }, loc(copy.groupNames[g as GroupKey], locale)))),
        el("select", { value: catCategory, onChange: (e: any) => setCatCategory(e.target.value), "aria-label": text("allCategories") },
          el("option", { value: "" }, text("allCategories")),
          ...categories.map((c) => el("option", { key: c, value: c }, loc(copy.categoryNames[c] ?? copy.categoryNames.bodyweight, locale)))),
        el("select", { value: catDifficulty, onChange: (e: any) => setCatDifficulty(e.target.value), "aria-label": text("allDifficulties") },
          el("option", { value: "" }, text("allDifficulties")),
          el("option", { value: "1" }, `${text("difficulty")} 1`),
          el("option", { value: "2" }, `${text("difficulty")} 2`),
          el("option", { value: "3" }, `${text("difficulty")} 3`)),
        el("label", { className: "athlete-check" }, el("input", { type: "checkbox", checked: favOnly, onChange: (e: any) => setFavOnly(e.target.checked) }), text("favoritesOnly")),
      ),
      el("p", { className: "athlete-hint" }, `${filtered.length} / ${ZERO_EXERCISES.length}`),
      el("div", { className: "athlete-catalog" },
        ...filtered.map((item) => {
          const isFav = favorites.includes(item.id);
          const open = expandedId === item.id;
          return el("article", { key: item.id, className: "athlete-exercise" },
            el("h4", null, loc(item.name, locale)),
            el("p", { className: "athlete-hint" }, `${loc(copy.groupNames[item.group], locale)} · ${loc(copy.categoryNames[item.category] ?? copy.categoryNames.bodyweight, locale)} · ${text("difficulty")} ${item.difficulty}`),
            el("div", { className: "athlete-actions" },
              el("button", { className: "button secondary", onClick: () => setExpandedId(open ? null : item.id) }, text("details")),
              el("button", { className: "button secondary", onClick: () => setFavorites((prev: string[]) => isFav ? prev.filter((id) => id !== item.id) : [...prev, item.id]) }, isFav ? "★ " + text("favorite") : "☆ " + text("favorite")),
              el("button", { className: "button primary", disabled: busy, onClick: () => {
                setDraftItems((prev: PlanItem[]) => [...prev, { exercise: item.id, sets: 3, reps: item.dose.kind === "reps" ? item.dose.min : 10, seconds: item.dose.kind === "time" ? item.dose.min : undefined, rest: 60 }]);
                setTab("training");
              } }, text("addToWorkout")),
            ),
            open ? el("div", { className: "athlete-exercise-detail" },
              el("h5", null, text("technique")), el("p", null, loc(item.technique, locale)),
              el("h5", null, text("mistakes")), el("p", null, loc(item.mistakes, locale)),
              el("h5", null, text("precautions")), el("p", null, loc(item.precautions, locale)),
              el("h5", null, text("alternative")), el("p", null, loc(item.variant, locale)),
            ) : null,
          );
        })),
      );
  } else if (tab === "programs") {
    const aiProgram = aiOverview?.program;
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("h4", null, text("aiProgram")),
        aiProgram ? el("div", null,
          el("p", null, `${aiProgram.title} · ${aiProgram.totalDays} ${text("days30")}`),
          el("button", { className: "button primary", disabled: busy, onClick: startFromToday }, text("startWorkout")),
        ) : el("div", null, el("p", null, text("noProgram")), el("a", { className: "button secondary", href: "/ai" }, text("buildAiProgram"))),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("coachProgram")),
        assignments.length ? el("ul", { className: "athlete-list" }, ...assignments.map((a: any) => el("li", { key: a.id },
          el("strong", null, a.title),
          el("p", { className: "athlete-hint" }, `${a.partner ?? ""} · ${a.room ?? ""} · ${(a.items ?? []).length} ${text("setsWord")}`),
          el("p", { className: "athlete-hint" }, text("protectedNote")),
          el("button", { className: "button primary", disabled: busy, onClick: () => startSession(a.title, a.items, a.id) }, text("startWorkout")),
        ))) : el("p", null, text("noProgram")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("ownPrograms")),
        plans.length ? el("ul", { className: "athlete-list" }, ...plans.map((plan: any) => el("li", { key: plan.id, className: "athlete-row" },
          el("span", null, `${plan.title} · ${(plan.items ?? []).length} ${text("setsWord")}`),
          el("span", { className: "athlete-actions" },
            el("button", { className: "button primary", disabled: busy, onClick: () => startSession(plan.title, plan.items, plan.id) }, text("startWorkout")),
            el("button", { className: "button secondary", disabled: busy, onClick: () => { setDraftId(plan.id); setDraftTitle(plan.title); setDraftItems(normalizeItems(plan.items)); setTab("training"); } }, text("edit"))),
        ))) : el("p", null, text("noTemplates")),
      ),
    );
  } else if (tab === "journal") {
    const [cy, cm] = monthCursor.split("-").map(Number);
    const firstDay = new Date(Date.UTC(cy, cm - 1, 1));
    const daysInMonth = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
    const leading = (firstDay.getUTCDay() + 6) % 7;
    const byDay = new Map<string, any[]>();
    for (const w of workouts) {
      const list = byDay.get(w.completed_on) ?? [];
      list.push(w);
      byDay.set(w.completed_on, list);
    }
    const filtered = workouts.filter((w: any) => {
      if (journalQuery && !String(w.title).toLowerCase().includes(journalQuery.trim().toLowerCase())) return false;
      return true;
    });
    const shiftMonth = (delta: number) => {
      const next = new Date(Date.UTC(cy, cm - 1 + delta, 1));
      setMonthCursor(next.toISOString().slice(0, 7));
    };
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("h4", null, text("calendar")),
        el("div", { className: "athlete-actions" },
          el("button", { className: "button secondary", onClick: () => shiftMonth(-1), "aria-label": text("prevMonth") }, "‹"),
          el("strong", null, monthCursor),
          el("button", { className: "button secondary", onClick: () => shiftMonth(1), "aria-label": text("nextMonth") }, "›"),
        ),
        el("div", { className: "athlete-calendar" },
          ...Array.from({ length: leading }, (_, i) => el("span", { key: "e" + i, className: "athlete-day empty" }, "")),
          ...Array.from({ length: daysInMonth }, (_, i) => {
            const day = `${monthCursor}-${String(i + 1).padStart(2, "0")}`;
            const has = byDay.has(day);
            return el("button", { key: day, className: "athlete-day" + (has ? " has" : ""), disabled: !has, onClick: () => { setOpenWorkout(byDay.get(day)?.[0]?.id ?? null); window.setTimeout(() => document.getElementById("athlete-journal-list")?.scrollIntoView({ behavior: "smooth" }), 50); } }, String(i + 1));
          }),
        ),
      ),
      el("input", { value: journalQuery, onChange: (e: any) => setJournalQuery(e.target.value), placeholder: text("journalSearch"), "aria-label": text("journalSearch") }),
      el("div", { id: "athlete-journal-list", className: "athlete-stack" },
        filtered.length ? filtered.map((w: any) => {
          const open = openWorkout === w.id;
          const editing = editWorkoutId === w.id;
          return el("article", { key: w.id, className: "athlete-panel" },
            el("div", { className: "athlete-row" },
              el("strong", null, `${w.completed_on} · ${w.title} · ${w.minutes} ${text("minutesWord")}${w.rpe ? ` · ${text("effort")}: ${w.rpe}` : ""}`),
              el("span", { className: "athlete-actions" },
                el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { setOpenWorkout(w.id); const data: any = await api("workouts/" + w.id + "/sets"); setWorkoutSets(data.sets ?? []); }) }, text("details")),
                el("button", { className: "button secondary", disabled: busy, onClick: () => setEditWorkoutId(editing ? null : w.id) }, text("edit")),
                deleteWorkoutId === w.id
                  ? el("span", null, text("confirmDelete"), el("button", { className: "button danger", disabled: busy, onClick: () => void run(async () => { await api("workouts/" + w.id, "DELETE"); setDeleteWorkoutId(null); setOpenWorkout(null); await loadData(); }) }, text("delete")))
                  : el("button", { className: "button secondary", disabled: busy, onClick: () => setDeleteWorkoutId(w.id) }, text("delete")),
              ),
            ),
            w.notes ? el("p", { className: "athlete-hint" }, w.notes) : null,
            open ? el("div", null,
              workoutSets.length ? el("ul", { className: "athlete-list" }, ...workoutSets.map((s: any) => el("li", { key: s.id }, `${exName(s.exercise_id)} · ${s.duration_sec ? `${s.duration_sec} ${text("seconds")}` : `${s.reps}`} × ${(s.weight_grams / 1000).toFixed(1)} kg`))) : el("p", { className: "athlete-hint" }, text("noRecords")),
              el("p", { className: "athlete-hint" }, `${text("volume")}: ${(workoutSets.reduce((a: number, s: any) => a + s.reps * s.weight_grams, 0) / 1000).toFixed(1)} kg · ${workoutSets.length} ${text("setsWord")}`),
            ) : null,
            editing ? el("form", { className: "athlete-form", onSubmit: (event: any) => { event.preventDefault(); const form = new FormData(event.currentTarget); void run(async () => { await api("workouts/" + w.id, "PUT", { title: String(form.get("title") ?? ""), date: String(form.get("date") ?? ""), minutes: Number(form.get("minutes")), rpe: form.get("rpe") ? Number(form.get("rpe")) : null, notes: String(form.get("notes") ?? "") }); setEditWorkoutId(null); await loadData(); flashSaved(); }); } },
              el("label", null, text("titleField"), el("input", { name: "title", defaultValue: w.title, required: true, maxLength: 120 })),
              el("label", null, text("date"), el("input", { name: "date", type: "date", defaultValue: w.completed_on, required: true })),
              el("label", null, text("minutes"), el("input", { name: "minutes", type: "number", min: 1, max: 600, defaultValue: w.minutes, required: true })),
              el("label", null, text("effort"), el("input", { name: "rpe", type: "number", min: 1, max: 10, defaultValue: w.rpe ?? "" })),
              el("label", null, text("notes"), el("input", { name: "notes", defaultValue: w.notes ?? "", maxLength: 500 })),
              el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
            ) : null,
          );
        }) : el("p", null, text("noWorkouts")),
      ),
    );
  } else if (tab === "progress") {
    const daysSeries: Array<{ day: string; minutes: number; sessions: number }> = [];
    const dayMap = new Map<string, any>((analytics?.days ?? []).map((d: any) => [d.day, d]));
    const volumeMap = new Map<string, any>((analytics?.volume ?? []).map((d: any) => [d.day, d]));
    for (let i = periodDays - 1; i >= 0; i--) {
      const day = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      const row = dayMap.get(day);
      daysSeries.push({ day, minutes: row?.minutes ?? 0, sessions: row?.sessions ?? 0 });
    }
    const maxMinutes = Math.max(1, ...daysSeries.map((d) => d.minutes));
    const volumeSeries = daysSeries.map((d) => ({ day: d.day, volume: volumeMap.get(d.day)?.volume_kg ?? 0 }));
    const maxVolume = Math.max(1, ...volumeSeries.map((d) => d.volume));
    const weightSeries = (analytics?.weightHistory ?? []).filter((w: any) => {
      const cutoff = new Date(Date.now() - (periodDays - 1) * 864e5).toISOString().slice(0, 10);
      return w.day >= cutoff;
    });
    const maxMuscle = Math.max(1, ...(analytics?.muscleLoad ?? []).map((m: any) => m.sets));
    const barChart = (values: number[], max: number, label: string) => el("div", { className: "athlete-chart", role: "img", "aria-label": label },
      ...values.map((v, i) => el("span", { key: i, className: "athlete-bar", style: { height: `${Math.max(2, Math.round((v / max) * 100))}%` }, title: String(Math.round(v * 10) / 10) })));
    const onPhoto = (event: any) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, 640 / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          setPhotoData(dataUrl.length <= 220000 ? dataUrl : "");
          if (dataUrl.length > 220000) setError(text("errorGeneric"));
        };
        img.src = String(reader.result ?? "");
      };
      reader.readAsDataURL(file);
    };
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("h4", null, text("levelWord")),
        levelData ? el("div", null,
          el("p", null, `${text("levelWord")} ${levelData.level} · ${levelData.xp} ${text("xpWord")} · ${text("streak")}: ${levelData.streak}`),
          el("p", { className: "athlete-hint" }, `${text("milestones")}: ${(levelData.milestones ?? []).map((m: any) => `${m.achieved ? "✓" : "○"} ${m.id}`).join(" · ")}`),
        ) : el("p", { className: "athlete-hint" }, text("noData")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("tabProgress")),
        el("div", { className: "athlete-actions" },
          el("label", null, text("period"),
            el("select", { value: periodDays, onChange: (e: any) => setPeriodDays(Number(e.target.value)) },
              el("option", { value: 7 }, text("days7")),
              el("option", { value: 30 }, text("days30")),
              el("option", { value: 90 }, text("days90")))),
        ),
        el("p", { className: "athlete-hint" }, `${text("sessions")}: ${daysSeries.reduce((a, d) => a + d.sessions, 0)} · ${text("minutesWord")}: ${daysSeries.reduce((a, d) => a + d.minutes, 0)}`),
        el("h5", null, text("minutesChart")),
        barChart(daysSeries.map((d) => d.minutes), maxMinutes, text("minutesChart")),
        el("h5", null, text("volumeChart")),
        barChart(volumeSeries.map((d) => d.volume), maxVolume, text("volumeChart")),
        el("h5", null, text("weightHistory")),
        weightSeries.length ? el("ul", { className: "athlete-list" }, ...weightSeries.map((w: any, i: number) => el("li", { key: i }, `${w.day} · ${(w.weight_g / 1000).toFixed(1)} kg`))) : el("p", { className: "athlete-hint" }, text("noData")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("muscleLoad")),
        (analytics?.muscleLoad ?? []).length ? el("div", { className: "athlete-muscles" },
          ...(analytics.muscleLoad as any[]).map((m: any) => el("div", { key: m.group, className: "athlete-muscle-row" },
            el("span", null, loc(copy.groupNames[m.group as GroupKey] ?? copy.groupNames.cardio, locale)),
            el("span", { className: "athlete-muscle-bar" }, el("span", { className: "athlete-muscle-fill", style: { width: `${Math.round((m.sets / maxMuscle) * 100)}%` } })),
            el("small", null, `${m.sets} · ${Math.round(m.volume_kg)} kg`),
          )),
        ) : el("p", { className: "athlete-hint" }, text("noData")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("records")),
        (analytics?.records ?? []).length ? el("ul", { className: "athlete-list" },
          ...(analytics.records as any[]).map((r: any) => el("li", { key: r.exercise_id }, `${exName(r.exercise_id)} · ${(r.max_weight_grams / 1000).toFixed(1)} kg · ${r.max_duration_sec ? `${r.max_duration_sec} ${text("seconds")}` : `${r.max_reps} ${text("reps")}`} · ${r.recorded_sets} ${text("setsWord")}`)),
        ) : el("p", { className: "athlete-hint" }, text("noData")),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("measurements")),
        el("p", { className: "athlete-hint" }, text("measurementsPrivate")),
        el("form", { className: "athlete-form", onSubmit: (event: any) => { event.preventDefault(); const form = new FormData(event.currentTarget); const num = (key: string) => { const v = String(form.get(key) ?? "").trim(); return v ? Math.round(Number(v) * (key === "weight" ? 1000 : 10)) : null; }; void run(async () => { await api("athlete/measurements", "POST", { date: String(form.get("day") ?? todayDay()), weightGrams: num("weight"), waistMm: num("waist"), chestMm: num("chest"), hipsMm: num("hips"), note: String(form.get("note") ?? ""), photoData: photoData || null }); setPhotoData(""); (event.currentTarget as HTMLFormElement).reset(); await loadData(); flashSaved(); }); } },
          el("label", null, text("date"), el("input", { name: "day", type: "date", defaultValue: todayDay(), required: true })),
          el("label", null, text("weightNow"), el("input", { name: "weight", type: "number", step: "0.1", min: 20, max: 500 })),
          el("label", null, text("waist"), el("input", { name: "waist", type: "number", step: "0.1", min: 30, max: 300 })),
          el("label", null, text("chest"), el("input", { name: "chest", type: "number", step: "0.1", min: 30, max: 300 })),
          el("label", null, text("hips"), el("input", { name: "hips", type: "number", step: "0.1", min: 30, max: 300 })),
          el("label", null, text("notes"), el("input", { name: "note", maxLength: 300 })),
          el("label", null, text("photo"), el("input", { type: "file", accept: "image/*", onChange: onPhoto })),
          photoData ? el("img", { className: "athlete-photo-thumb", src: photoData, alt: text("photo") }) : null,
          el("button", { className: "button primary", type: "submit", disabled: busy }, text("addMeasurement")),
        ),
        measurements.length ? el("ul", { className: "athlete-list" }, ...measurements.map((m: any) => el("li", { key: m.id, className: "athlete-row" },
          el("span", null, [
            m.day,
            m.weight_g ? ` · ${(m.weight_g / 1000).toFixed(1)} kg` : "",
            m.waist_mm ? ` · ${text("waist")}: ${(m.waist_mm / 10).toFixed(1)}` : "",
            m.chest_mm ? ` · ${text("chest")}: ${(m.chest_mm / 10).toFixed(1)}` : "",
            m.hips_mm ? ` · ${text("hips")}: ${(m.hips_mm / 10).toFixed(1)}` : "",
            m.note ? ` · ${m.note}` : "",
          ].join("")),
          el("span", { className: "athlete-actions" },
            m.has_photo ? el("button", { className: "button secondary", disabled: busy, onClick: () => void run(async () => { const data: any = await api("athlete/measurements/" + m.id); setViewPhotoId(m.id); setViewPhotoSrc(data.measurement?.photo_data ?? ""); }) }, text("viewPhoto")) : null,
            deleteMeasurementId === m.id
              ? el("button", { className: "button danger", disabled: busy, onClick: () => void run(async () => { await api("athlete/measurements/" + m.id, "DELETE"); setDeleteMeasurementId(null); await loadData(); }) }, text("delete"))
              : el("button", { className: "button secondary", disabled: busy, onClick: () => setDeleteMeasurementId(m.id) }, text("delete")),
          ),
        ))) : el("p", { className: "athlete-hint" }, text("noData")),
        viewPhotoId ? el("div", { className: "athlete-photo-modal" },
          viewPhotoSrc ? el("img", { src: viewPhotoSrc, alt: text("photo") }) : null,
          el("button", { className: "button secondary", onClick: () => { setViewPhotoId(null); setViewPhotoSrc(""); } }, text("close")),
        ) : null,
      ),
    );
  } else if (tab === "nutrition") {
    const waterMl = nutritionEntries.filter((e: any) => e.is_water).reduce((a: number, e: any) => a + (e.amount_g ?? 0), 0);
    const entryForm = (entry: any | null) => el("form", { className: "athlete-form", onSubmit: (event: any) => { event.preventDefault(); const form = new FormData(event.currentTarget); const isWater = form.get("water") === "on"; const payload = { title: String(form.get("title") ?? "").trim() || (isWater ? text("waterTotal") : ""), date: nutritionDay, kcal: isWater ? 0 : Number(form.get("kcal") || 0), proteinGrams: isWater ? 0 : Number(form.get("protein") || 0), carbGrams: isWater ? 0 : Number(form.get("carbs") || 0), fatGrams: isWater ? 0 : Number(form.get("fat") || 0), amountGrams: form.get("amount") ? Number(form.get("amount")) : null, water: isWater }; void run(async () => { if (entry) await api("nutrition/" + entry.id, "PUT", payload); else await api("nutrition", "POST", payload); setEditingEntryId(null); await loadNutrition(nutritionDay); flashSaved(); }); } },
      el("label", null, text("foodTitle"), el("input", { name: "title", defaultValue: entry?.title ?? "", maxLength: 120, required: true })),
      el("label", null, text("amountG"), el("input", { name: "amount", type: "number", min: 0, max: 100000, defaultValue: entry?.amount_g ?? "" })),
      el("label", null, text("kcal"), el("input", { name: "kcal", type: "number", min: 0, max: 20000, defaultValue: entry?.kcal ?? 0 })),
      el("label", null, text("protein"), el("input", { name: "protein", type: "number", min: 0, max: 2000, defaultValue: entry?.protein_g ?? 0 })),
      el("label", null, text("carbs"), el("input", { name: "carbs", type: "number", min: 0, max: 2000, defaultValue: entry?.carbs_g ?? 0 })),
      el("label", null, text("fat"), el("input", { name: "fat", type: "number", min: 0, max: 2000, defaultValue: entry?.fat_g ?? 0 })),
      el("label", { className: "athlete-check" }, el("input", { type: "checkbox", name: "water", defaultChecked: Boolean(entry?.is_water) }), `${text("waterMode")} (${text("waterMl")})`),
      el("button", { className: "button primary", type: "submit", disabled: busy }, text("save")),
    );
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("label", null, text("nutritionDay"), el("input", { type: "date", value: nutritionDay, onChange: (e: any) => { setNutritionDay(e.target.value); void run(async () => { await loadNutrition(e.target.value); }); } })),
        nutritionTotals ? el("div", { className: "athlete-grid" },
          statCard(text("kcal"), `${nutritionTotals.kcal ?? 0}`),
          statCard(text("protein"), `${nutritionTotals.protein_g ?? 0} g`),
          statCard(text("carbs"), `${nutritionTotals.carb_g ?? nutritionTotals.carbs_g ?? 0} g`),
          statCard(text("fat"), `${nutritionTotals.fat_g ?? 0} g`),
          statCard(text("waterTotal"), `${waterMl} ml`),
        ) : null,
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("addFood")),
        entryForm(null),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("totals")),
        nutritionEntries.length ? el("ul", { className: "athlete-list" }, ...nutritionEntries.map((entry: any) => {
          const editing = editingEntryId === entry.id;
          return el("li", { key: entry.id },
            el("div", { className: "athlete-row" },
              el("span", null, entry.is_water
                ? `${text("waterTotal")}: ${entry.amount_g ?? 0} ml`
                : `${entry.title}${entry.amount_g != null ? ` · ${entry.amount_g} g` : ""} · ${entry.kcal} ${text("kcal")} · ${entry.protein_g}/${entry.carbs_g}/${entry.fat_g} g`),
              el("span", { className: "athlete-actions" },
                el("button", { className: "button secondary", disabled: busy, onClick: () => setEditingEntryId(editing ? null : entry.id) }, text("edit")),
                deleteEntryId === entry.id
                  ? el("button", { className: "button danger", disabled: busy, onClick: () => void run(async () => { await api("nutrition/" + entry.id, "DELETE"); setDeleteEntryId(null); await loadNutrition(nutritionDay); }) }, text("delete"))
                  : el("button", { className: "button secondary", disabled: busy, onClick: () => setDeleteEntryId(entry.id) }, text("delete")),
              ),
            ),
            editing ? entryForm(entry) : null,
          );
        })) : el("p", null, text("noEntries")),
      ),
    );
  } else if (tab === "coach") {
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("h4", null, text("myCoach")),
        el("p", { className: "athlete-hint" }, text("consentNote")),
        assignments.length ? el("ul", { className: "athlete-list" }, ...assignments.map((a: any) => el("li", { key: a.id },
          el("strong", null, a.partner ?? text("myCoach")),
          el("p", { className: "athlete-hint" }, `${a.room ?? ""} · ${a.title}`),
          el("button", { className: "button primary", disabled: busy, onClick: () => startSession(a.title, a.items, a.id) }, text("startWorkout")),
        ))) : el("p", null, text("noCoach")),
        el("div", { className: "athlete-actions" },
          el("a", { className: "button secondary", href: "/room" }, text("roomLink")),
          el("button", { className: "button secondary", disabled: busy || !assignments.length, onClick: () => void run(async () => { const data: any = await api("training/guidance", "POST", { locale }); setCoachReport(data); }) }, text("coachReport")),
        ),
        coachReport?.report ? el("div", null,
          el("p", null, `${text("reportSessions")}: ${coachReport.report.sessions} · ${text("reportMinutes")}: ${coachReport.report.minutes}`),
          el("p", { className: "athlete-hint" }, `${text("reportRecent")}: ${coachReport.report.recentSessions} · ${text("reportPrevious")}: ${coachReport.report.previousSessions}`),
        ) : null,
      ),
    );
  } else if (tab === "settings") {
    body = el("div", { className: "athlete-stack" },
      el("section", { className: "athlete-panel" },
        el("h4", null, text("settingsPrivacy")),
        el("label", { className: "athlete-check" },
          el("input", { type: "checkbox", checked: profileSearchable, disabled: busy, onChange: (e: any) => { const next = e.target.checked; setProfileSearchable(next); void run(async () => { await api("account/profile", "PUT", { name: profileName.trim() || me?.name || "Athlete", searchable: next }); await loadData(); flashSaved(); }); } }),
          text("searchable")),
        el("label", { className: "athlete-check" },
          el("input", { type: "checkbox", checked: aiShare, disabled: busy, onChange: (e: any) => { const next = e.target.checked; setAiShare(next); void run(async () => { await api("ai/settings", "PUT", { goal: aiGoal, level: aiLevel, inventory: aiInventory, limitations: aiLimitations, daysPerWeek: Number(aiDays), minutes: Number(aiMinutes), birthYear: aiBirthYear ? Number(aiBirthYear) : null, shareProgress: next }); await loadData(); flashSaved(); }); } }),
          text("shareProgress")),
        el("label", null, text("units"),
          el("select", { value: tpUnits, disabled: busy, onChange: (e: any) => { const next = e.target.value; setTpUnits(next); void run(async () => { await api("training/profile", "PUT", { goal: tpGoal, level: tpLevel, equipment: tpEquipment, units: next }); await loadData(); flashSaved(); }); } },
            el("option", { value: "metric" }, text("unitMetric")),
            el("option", { value: "imperial" }, text("unitImperial")))),
      ),
      el("section", { className: "athlete-panel" },
        el("h4", null, text("tabSettings")),
        el("p", { className: "athlete-hint" }, text("accountNote")),
        el("div", { className: "athlete-actions" },
          el("a", { className: "button secondary", href: "/api/v1/account/export" }, text("exportData")),
          el("a", { className: "button secondary", href: "/dashboard" }, text("openDashboard")),
        ),
        el("div", { className: "athlete-danger-row" },
          el("button", { className: "button danger", disabled: busy, onClick: () => { if (window.confirm(text("deleteAiConfirm"))) void run(async () => { await api("ai/data", "DELETE"); await loadData(); flashSaved(); }); } }, text("deleteAiData")),
        ),
      ),
    );
  }

  return el("div", { className: "athlete-cabinet" },
    el("h2", null, text("title")),
    el("nav", { className: "athlete-tabs", "aria-label": text("title") },
      ...tabs.map(([key, labelKey]) => el("button", {
        key, className: "athlete-tab" + (tab === key ? " active" : ""), "aria-current": tab === key ? "page" : undefined,
        onClick: () => setTab(key),
      }, text(labelKey))),
    ),
    error ? el("p", { className: "error", role: "alert" }, error) : null,
    notice ? el("p", { className: "athlete-notice", role: "status" }, notice) : null,
    body,
  );
}
