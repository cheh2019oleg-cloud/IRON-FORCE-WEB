import type { createElement, useEffect, useRef, useState } from "react";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface EcoReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: EcoReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}
type AnyMap = Record<string, any>;

const copy: Record<string, [string, string, string, string]> = {
  title: ["IRON ECO · Сильне тіло. Чиста планета. Спільне майбутнє", "IRON ECO · Strong body. Clean planet. Shared future", "IRON ECO · Сильное тело. Чистая планета. Общее будущее", "IRON ECO · 強健身體。乾淨地球。共同未來"],
  slogan: ["Спорт, відповідальність за природу, волонтерство та персональний внесок у майбутнє планети.", "Sport, care for nature, volunteering and a personal contribution to the planet's future.", "Спорт, ответственное отношение к природе, волонтёрство и личный вклад в будущее планеты.", "運動、對自然負責、志願服務與個人對地球未來的貢獻。"],
  loginNeeded: ["Увійдіть, щоб відкрити IRON ECO: завдання, активності, виклики, події та ваш внесок.", "Sign in to open IRON ECO: tasks, activities, challenges, events and your contribution.", "Войдите, чтобы открыть IRON ECO: задания, активности, вызовы, события и ваш вклад.", "請登入以開啟 IRON ECO：任務、活動、挑戰、活動與您的貢獻。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "載入中…"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  errRate: ["Забагато дій за хвилину. Зачекайте трохи.", "Too many actions per minute. Wait a moment.", "Слишком много действий в минуту. Подождите немного.", "操作過於頻繁，請稍候。"],
  errConflict: ["Дія недоступна в поточному стані або вже виконана.", "This action is not available in the current state or already done.", "Действие недоступно в текущем состоянии или уже выполнено.", "目前狀態無法執行或已完成。"],
  errInvalid: ["Перевірте введені дані (дата не раніше сьогодні й не в майбутньому, хвилини 1–600, фото до 256 КБ).", "Please check the entered data (date not in the future, minutes 1–600, photo up to 256 KB).", "Проверьте введённые данные (дата не в будущем, минуты 1–600, фото до 256 КБ).", "請檢查輸入資料（日期不可為未來、分鐘 1–600、照片至多 256 KB）。"],
  errMinor: ["Неповнолітні не допускаються до відкритих подій без кімнати IRON ROOM.", "Minors are not admitted to open events without an IRON ROOM.", "Несовершеннолетние не допускаются к открытым событиям без комнаты IRON ROOM.", "未成年者不得參加無 ROOM 的公開活動。"],
  errFull: ["Кількість учасників вичерпана.", "This event is full.", "Количество участников исчерпано.", "活動名額已滿。"],
  errRole: ["Недостатньо прав для цієї дії.", "You do not have permission for this action.", "Недостаточно прав для этого действия.", "權限不足。"],
  tabOverview: ["Огляд", "Overview", "Обзор", "總覽"],
  tabTasks: ["Екологічні завдання", "Eco tasks", "Экологические задания", "環保任務"],
  tabActivities: ["Екоактивності", "Eco activities", "Экоактивности", "環保活動"],
  tabChallenges: ["Екологічні виклики", "Eco challenges", "Экологические вызовы", "環保挑戰"],
  tabEvents: ["Екоподії", "Eco events", "Экособытия", "環保活動"],
  tabContribution: ["Мій внесок", "My contribution", "Мой вклад", "我的貢獻"],
  tabTeams: ["Командні ініціативи", "Team initiatives", "Командные инициативы", "團隊倡議"],
  tabAchievements: ["Досягнення", "Achievements", "Достижения", "成就"],
  tabStats: ["Статистика", "Statistics", "Статистика", "統計"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  safetyTitle: ["Безпека насамперед", "Safety first", "Безопасность прежде всего", "安全第一"],
  safetyText: ["Не торкайтеся підозрілих предметів і боєприпасів: у разі виявлення не наближайтеся, відійдіть безпечним шляхом і повідомте ДСНС (101) або поліцію (102). Не збирайте небезпечні відходи, не працюйте біля проїжджої частини та не заходьте на закриті території. Дотримуйтесь законодавства про охорону природи.", "Never touch suspicious items or ordnance: if you find one, do not approach it, leave by a safe route and notify emergency services (101/102 in Ukraine). Do not collect hazardous waste, work near roads or enter closed areas. Follow nature-protection law.", "Не трогайте подозрительные предметы и боеприпасы: при обнаружении не приближайтесь, отойдите безопасным путём и сообщите в экстренные службы (101/102 в Украине). Не собирайте опасные отходы, не работайте у проезжей части и не заходите на закрытые территории. Соблюдайте природоохранное законодательство.", "切勿觸碰可疑物品或未爆彈：發現時請勿靠近，沿安全路線離開並通報緊急服務（烏克蘭 101/102）。請勿收集有害廢棄物、在路邊工作或進入封閉區域，並遵守自然保護法規。"],
  contribution: ["Персональний внесок", "Personal contribution", "Личный вклад", "個人貢獻"],
  activeTasks: ["Активні завдання", "Active tasks", "Активные задания", "進行中任務"],
  availableChallenges: ["Доступні виклики", "Available challenges", "Доступные вызовы", "可參加挑戰"],
  upcomingEvents: ["Найближчі події", "Upcoming events", "Ближайшие события", "即將舉行"],
  recentAch: ["Останні досягнення", "Recent achievements", "Последние достижения", "最新成就"],
  quickAdd: ["Швидке додавання активності", "Quick add activity", "Быстрое добавление активности", "快速新增活動"],
  noData: ["Поки немає даних.", "No data yet.", "Пока нет данных.", "尚無資料。"],
  details: ["Деталі", "Details", "Подробнее", "詳情"],
  close: ["Закрити", "Close", "Закрыть", "關閉"],
  join: ["Взяти участь", "Join", "Участвовать", "參加"],
  leave: ["Покинути", "Leave", "Покинуть", "離開"],
  participants: ["Учасники", "Participants", "Участники", "參賽者"],
  category: ["Категорія", "Category", "Категория", "類別"],
  titleWord: ["Назва", "Title", "Название", "標題"],
  descriptionWord: ["Опис", "Description", "Описание", "描述"],
  dateWord: ["Дата", "Date", "Дата", "日期"],
  minutesWord: ["Тривалість (хв)", "Duration (min)", "Длительность (мин)", "時長（分）"],
  quantityWord: ["Кількісний результат", "Quantity result", "Количественный результат", "量化結果"],
  unitWord: ["Одиниця", "Unit", "Единица", "單位"],
  photoWord: ["Фотографія (необов’язково, до 256 КБ)", "Photo (optional, up to 256 KB)", "Фото (необязательно, до 256 КБ)", "照片（選填，至多 256 KB）"],
  removePhoto: ["Прибрати фото", "Remove photo", "Убрать фото", "移除照片"],
  saveActivity: ["Зберегти активність", "Save activity", "Сохранить активность", "儲存活動"],
  editActivity: ["Редагувати", "Edit", "Изменить", "編輯"],
  deleteActivity: ["Видалити", "Delete", "Удалить", "刪除"],
  cancelEdit: ["Скасувати редагування", "Cancel editing", "Отменить редактирование", "取消編輯"],
  stateDeclared: ["Самостійно задекларовано", "Self-declared", "Самостоятельно задекларировано", "自主申報"],
  stateDocumented: ["З підтвердним фото", "With supporting photo", "С подтверждающим фото", "附證明照片"],
  stateVerified: ["Підтверджено організатором", "Verified by organizer", "Подтверждено организатором", "已由主辦方驗證"],
  stateRejected: ["Відхилено", "Rejected", "Отклонено", "已拒絕"],
  history: ["Історія", "History", "История", "歷史"],
  publish: ["Опублікувати в IRON SOCIAL", "Publish to IRON SOCIAL", "Опубликовать в IRON SOCIAL", "發布到 IRON SOCIAL"],
  published: ["Опубліковано", "Published", "Опубликовано", "已發布"],
  fromWorkout: ["Зарахувати з тренування", "Attach a workout", "Зачесть из тренировки", "使用訓練紀錄"],
  linkEvent: ["Пов’язати з подією", "Link to an event", "Связать с событием", "連結活動"],
  linkChallenge: ["Пов’язати з викликом", "Link to a challenge", "Связать с вызовом", "連結挑戰"],
  noneWord: ["Не пов’язувати", "Do not link", "Не связывать", "不連結"],
  startTask: ["Почати виконання", "Start task", "Начать выполнение", "開始任務"],
  started: ["Виконується", "In progress", "Выполняется", "進行中"],
  done: ["Виконано", "Done", "Выполнено", "已完成"],
  completeWith: ["Завершити з активністю", "Complete with an activity", "Завершить с активностью", "以活動完成"],
  createFromTask: ["Створити активність за завданням", "Create activity for this task", "Создать активность по заданию", "為此任務建立活動"],
  pickRecord: ["Оберіть свою активність", "Choose your activity", "Выберите свою активность", "選擇您的活動"],
  goalWord: ["Мета", "Goal", "Цель", "目標"],
  instructionsWord: ["Інструкція", "Instructions", "Инструкция", "說明"],
  resourcesWord: ["Необхідні ресурси", "Resources needed", "Необходимые ресурсы", "所需資源"],
  difficultyWord: ["Складність", "Difficulty", "Сложность", "難度"],
  criteriaWord: ["Критерії виконання", "Completion criteria", "Критерии выполнения", "完成標準"],
  safetyWord: ["Правила безпеки", "Safety rules", "Правила безопасности", "安全規則"],
  expectedWord: ["Очікуваний результат", "Expected result", "Ожидаемый результат", "預期成果"],
  durationWord: ["Орієнтовна тривалість", "Approx. duration", "Примерная длительность", "預估時長"],
  createChallenge: ["Створити виклик", "Create challenge", "Создать вызов", "建立挑戰"],
  createEvent: ["Створити подію", "Create event", "Создать событие", "建立活動"],
  saveChallenge: ["Зберегти виклик", "Save challenge", "Сохранить вызов", "儲存挑戰"],
  saveEvent: ["Зберегти подію", "Save event", "Сохранить событие", "儲存活動"],
  rulesWord: ["Правила", "Rules", "Правила", "規則"],
  startsOn: ["Початок", "Starts", "Начало", "開始"],
  endsOn: ["Завершення", "Ends", "Завершение", "結束"],
  targetWord: ["Ціль", "Target", "Цель", "目標"],
  placeWord: ["Місце або дистанційний формат", "Place or remote format", "Место или дистанционный формат", "地點或遠端形式"],
  remoteWord: ["Дистанційний формат", "Remote format", "Дистанционный формат", "遠端形式"],
  eventDayWord: ["Дата події", "Event date", "Дата события", "活動日期"],
  eventKindWord: ["Тип події", "Event type", "Тип события", "活動類型"],
  maxParticipants: ["Макс. учасників", "Max participants", "Макс. участников", "最多參與者"],
  teamWord: ["Команда IRON ARENA (необов’язково)", "IRON ARENA team (optional)", "Команда IRON ARENA (необязательно)", "IRON ARENA 團隊（選填）"],
  roomWord: ["ID кімнати IRON ROOM (необов’язково)", "IRON ROOM id (optional)", "ID комнаты IRON ROOM (необязательно)", "IRON ROOM ID（選填）"],
  myResult: ["Мій результат", "My result", "Мой результат", "我的成績"],
  submitValue: ["Подати результат", "Submit result", "Подать результат", "提交成績"],
  ranking: ["Рейтинг учасників", "Participant ranking", "Рейтинг участников", "參與者排名"],
  reviewQueue: ["Черга перевірки", "Review queue", "Очередь проверки", "審核佇列"],
  verify: ["Підтвердити", "Verify", "Подтвердить", "驗證"],
  reject: ["Відхилити", "Reject", "Отклонить", "拒絕"],
  rejectReason: ["Причина відхилення", "Reject reason", "Причина отклонения", "拒絕原因"],
  transitions: ["Змінити статус", "Change status", "Изменить статус", "變更狀態"],
  reportWord: ["Підсумковий звіт", "Summary report", "Итоговый отчёт", "總結報告"],
  pending: ["На перевірці", "Pending review", "На проверке", "審核中"],
  tasksDone: ["Виконано завдань", "Tasks completed", "Выполнено заданий", "已完成任務"],
  activitiesCount: ["Екоактивностей", "Eco activities", "Экоактивностей", "環保活動"],
  volunteerMinutes: ["Волонтерські хвилини", "Volunteer minutes", "Волонтёрские минуты", "志願服務分鐘"],
  wasteKg: ["Зібрано відходів, кг", "Waste collected, kg", "Собрано отходов, кг", "收集廢棄物（公斤）"],
  recycledKg: ["Передано на переробку, кг", "Recycled, kg", "Передано на переработку, кг", "送往回收（公斤）"],
  treesCount: ["Висаджено дерев", "Trees planted", "Высажено деревьев", "種植樹木"],
  walkKm: ["Піші маршрути, км", "Walking routes, km", "Пешие маршруты, км", "步行路線（公里）"],
  cycleKm: ["Велосипедні поїздки, км", "Cycling trips, km", "Велосипедные поездки, км", "自行車行程（公里）"],
  teamEventsFinished: ["Завершених командних подій", "Finished team events", "Завершённых командных событий", "已完成的團隊活動"],
  challengeGoalsMet: ["Цілей викликів досягнуто", "Challenge goals met", "Целей вызовов достигнуто", "已達成的挑戰目標"],
  distinctDays: ["Активних днів", "Active days", "Активных дней", "活躍天數"],
  rangeWord: ["Період", "Period", "Период", "期間"],
  byCategory: ["За категоріями", "By category", "По категориям", "依類別"],
  calendarWord: ["Календар активностей", "Activity calendar", "Календарь активностей", "活動行事曆"],
  noEvents: ["Поки немає.", "Nothing yet.", "Пока нет.", "尚無。"],
  showInStats: ["Показувати мою статистику іншим", "Show my statistics to others", "Показывать мою статистику другим", "向他人顯示我的統計"],
  notifyResults: ["Сповіщати про підтвердження результатів", "Notify me about result reviews", "Уведомлять о проверке результатов", "通知結果審核"],
  achRules: ["Правила досягнень", "Achievement rules", "Правила достижений", "成就規則"],
  achRulesText: ["Перший крок — перше завдання або активність. Захисник природи — 10 активностей. Екологічний спортсмен — 5 піших/велосипедних/плогінг-активностей. Зелений тиждень — активності у 5 різних днів за 7 днів. Зелений місяць — активності у 4 різних тижнях. Чиста територія — 3 прибирання. Друге життя речей — 3 повторні використання. Ековолонтер — 300 волонтерських хвилин. Командна екосила — підтверджена участь у командному виклику чи події. Амбасадор — 5 інших досягнень і публікація в IRON SOCIAL.", "First step — first task or activity. Defender of nature — 10 activities. Eco athlete — 5 walking/cycling/plogging activities. Green week — activities on 5 distinct days within 7 days. Green month — activities in 4 distinct weeks. Clean area — 3 cleanups. Second life — 3 reuse activities. Eco volunteer — 300 volunteer minutes. Team eco-power — verified team challenge/event participation. Ambassador — 5 other achievements plus a SOCIAL publication.", "Первый шаг — первое задание или активность. Защитник природы — 10 активностей. Экологический спортсмен — 5 пеших/велосипедных/плоггинг-активностей. Зелёная неделя — активности в 5 разных днях за 7 дней. Зелёный месяц — активности в 4 разных неделях. Чистая территория — 3 уборки. Вторая жизнь вещей — 3 повторных использования. Эковолонтёр — 300 волонтёрских минут. Командная экосила — подтверждённое участие в командном вызове или событии. Амбассадор — 5 других достижений и публикация в IRON SOCIAL.", "第一步——首個任務或活動。自然守護者——10 次活動。環保運動員——5 次步行/自行車/慢跑撿拾。綠色週——7 天內 5 個不同日子有活動。綠色月——4 個不同週有活動。清潔區域——3 次清理。物品重生——3 次重複使用。環保志工——300 分鐘志願服務。團隊環保力——經驗證的團隊挑戰/活動參與。大使——5 項其他成就加一次 SOCIAL 發布。"],
};

const categoryLabels: Record<string, [string, string, string, string]> = {
  cleanup_area: ["Прибирання територій", "Territory cleanup", "Уборка территорий", "環境清理"],
  litter: ["Збір сміття", "Litter picking", "Сбор мусора", "撿垃圾"],
  sorting: ["Сортування відходів", "Waste sorting", "Сортировка отходов", "垃圾分類"],
  recycling: ["Переробка вторсировини", "Recycling drop-off", "Переработка вторсырья", "回收"],
  trees: ["Висадження дерев", "Tree planting", "Посадка деревьев", "植樹"],
  care: ["Догляд за насадженнями", "Plant care", "Уход за насаждениями", "植栽養護"],
  eco_walk: ["Екологічна прогулянка", "Eco walk", "Экологическая прогулка", "環保散步"],
  plogging: ["Плогінг", "Plogging", "Плоггинг", "慢跑撿拾"],
  cycling: ["Велосипед", "Cycling", "Велосипед", "自行車"],
  walking_routes: ["Піші маршрути", "Walking routes", "Пешие маршруты", "步行路線"],
  reuse: ["Повторне використання", "Reuse", "Повторное использование", "重複使用"],
  plastic_less: ["Менше одноразового пластику", "Less single-use plastic", "Меньше одноразового пластика", "減少一次性塑膠"],
  resources: ["Економія ресурсів", "Resource saving", "Экономия ресурсов", "節約資源"],
  public_initiative: ["Громадські ініціативи", "Community initiatives", "Общественные инициативы", "社區倡議"],
  custom: ["Власна активність", "Custom activity", "Собственная активность", "自訂活動"],
};
const unitLabels: Record<string, string> = { minutes: "min", kg: "kg", items: "шт.", trees: "шт.", meters: "m", sessions: "раз" };
const eventKindLabels: Record<string, [string, string, string, string]> = {
  cleanup: ["Прибирання", "Cleanup", "Уборка", "清理"],
  planting: ["Висадження дерев", "Tree planting", "Посадка деревьев", "植樹"],
  eco_sport: ["Еко-спортивний захід", "Eco-sports event", "Эко-спортивное мероприятие", "環保運動活動"],
  team_action: ["Командна акція", "Team action", "Командная акция", "團隊行動"],
  marathon: ["Екомарафон", "Eco marathon", "Экомарафон", "環保馬拉松"],
  volunteer: ["Волонтерство", "Volunteering", "Волонтёрство", "志願服務"],
};
const achievementLabels: Record<string, [string, string, string, string]> = {
  first_step: ["Перший зелений крок", "First green step", "Первый зелёный шаг", "第一個綠色步驟"],
  defender: ["Захисник природи", "Defender of nature", "Защитник природы", "自然守護者"],
  eco_athlete: ["Екологічний спортсмен", "Eco athlete", "Экологический спортсмен", "環保運動員"],
  green_week: ["Зелений тиждень", "Green week", "Зелёная неделя", "綠色週"],
  green_month: ["Зелений місяць", "Green month", "Зелёный месяц", "綠色月"],
  clean_area: ["Чиста територія", "Clean area", "Чистая территория", "清潔區域"],
  second_life: ["Друге життя речей", "Second life of things", "Вторая жизнь вещей", "物品重生"],
  team_power: ["Командна екосила", "Team eco-power", "Командная экосила", "團隊環保力"],
  volunteer: ["Ековолонтер", "Eco volunteer", "Эковолонтёр", "環保志工"],
  ambassador: ["Амбасадор IRON ECO", "IRON ECO ambassador", "Амбассадор IRON ECO", "IRON ECO 大使"],
};

// id, category, difficulty, durationMin, unit, targetQty(display), titles[4], descriptions[4]
const taskCatalog: [string, string, number, number, string, number, string[], string[]][] = [
  ["eco-task-01", "sorting", 1, 15, "items", 5, ["Розсортувати домашні відходи", "Sort household waste", "Рассортировать домашние отходы", "分類居家垃圾"], ["Відділити папір, пластик і скло у окремі контейнери вдома.", "Separate paper, plastic and glass into containers at home.", "Отделить бумагу, пластик и стекло в отдельные контейнеры дома.", "將紙類、塑膠與玻璃在家分開裝箱。"]],
  ["eco-task-02", "plastic_less", 1, 5, "sessions", 7, ["Тиждень без одноразових пакетів", "A week without single-use bags", "Неделя без одноразовых пакетов", "一週不使用一次性塑膠袋"], ["Користуйтеся багаторазовою сумкою щодня протягом тижня.", "Use a reusable bag every day for a week.", "Пользуйтесь многоразовой сумкой каждый день в течение недели.", "一週內每天使用可重複使用的購物袋。"]],
  ["eco-task-03", "reuse", 1, 10, "items", 1, ["Віддати річ на повторне використання", "Give an item a second use", "Отдать вещь на повторное использование", "讓物品獲得第二次生命"], ["Відремонтувати або передати іншим річ, яку можна використовувати далі.", "Repair or pass on an item that can still be used.", "Отремонтируйте или передайте другим вещь, которую ещё можно использовать.", "修理或轉贈仍可使用的物品。"]],
  ["eco-task-04", "resources", 1, 10, "sessions", 1, ["Вимкнути зайве світло вдома", "Switch off unused lights at home", "Выключить лишний свет дома", "關掉家中不必要的燈光"], ["Пройдіться кімнатами та вимкніть світло там, де воно не потрібне.", "Walk through the rooms and switch off lights where they are not needed.", "Пройдитесь по комнатам и выключите свет там, где он не нужен.", "巡視房間，關掉不需要的燈光。"]],
  ["eco-task-05", "resources", 2, 20, "sessions", 7, ["Менше води на тиждень", "Save water for a week", "Экономия воды на неделю", "一週節約用水"], ["Щодня закривайте кран під час чищення зубів і приймайте коротший душ.", "Close the tap while brushing your teeth and take shorter showers daily.", "Ежедневно закрывайте кран при чистке зубов и принимайте более короткий душ.", "每天刷牙時關閉水龍頭，並縮短淋浴時間。"]],
  ["eco-task-06", "eco_walk", 1, 30, "minutes", 30, ["Екологічна прогулянка кварталом", "Eco walk around your block", "Экологическая прогулка по кварталу", "社區環保散步"], ["Прогуляйтеся районом, милуючись зеленими зонами та чистими вулицями.", "Walk around your neighbourhood enjoying green areas and clean streets.", "Прогуляйтесь районом, любуясь зелёными зонами и чистыми улицами.", "在社區散步，欣賞綠地與乾淨的街道。"]],
  ["eco-task-07", "litter", 1, 20, "kg", 2, ["Зібрати сміття біля дому", "Pick litter near your home", "Собрать мусор у дома", "撿拾家附近的垃圾"], ["Лише на безпечній ділянці: рукавички, пакет, без скла та небезпечних предметів.", "Only on a safe spot: gloves and a bag, no glass or hazardous items.", "Только на безопасном участке: перчатки и пакет, без стекла и опасных предметов.", "僅在安全區域：戴手套、使用袋子，避免玻璃與危險物品。"]],
  ["eco-task-08", "plogging", 2, 30, "minutes", 30, ["Плогінг у парку", "Plogging in the park", "Плоггинг в парке", "在公園慢跑撿拾"], ["Повільний біг або ходьба з підбиранням сміття у парку.", "Slow run or walk while picking up litter in the park.", "Медленный бег или ходьба со сбором мусора в парке.", "在公園慢跑或健走並撿拾垃圾。"]],
  ["eco-task-09", "trees", 2, 60, "trees", 1, ["Висадити дерево з громадою", "Plant a tree with the community", "Посадить дерево с сообществом", "與社區一起植樹"], ["Лише під час організованої акції та в дозволеному місці.", "Only during an organized event and in a permitted place.", "Только во время организованной акции и в разрешённом месте.", "僅在主辦活動中且於許可地點種植。"]],
  ["eco-task-10", "care", 1, 20, "sessions", 1, ["Догляд за рослиною вдома", "Care for a plant at home", "Уход за растением дома", "在家照顧植物"], ["Полийте та огляньте кімнатну рослину, приберіть сухе листя.", "Water and inspect a houseplant, remove dry leaves.", "Полейте и осмотрите комнатное растение, уберите сухие листья.", "澆水並檢查室內植物，清除枯葉。"]],
  ["eco-task-11", "care", 2, 45, "sessions", 1, ["Догляд за зеленими насадженнями", "Care for local greenery", "Уход за зелёными насаждениями", "照顧綠化植栽"], ["Допоможіть громаді доглядати клумби чи молоді дерева у дозволеній зоні.", "Help the community tend flowerbeds or young trees in an allowed area.", "Помогите сообществу ухаживать за клумбами или молодыми деревьями в разрешённой зоне.", "協助社區照顧花壇或在許可區域的幼樹。"]],
  ["eco-task-12", "cycling", 1, 30, "meters", 3000, ["Велосипедом замість транспорту", "Cycle instead of transport", "Велосипедом вместо транспорта", "以自行車代步"], ["Поїдьте велосипедом короткою звичною відстанню замість автомобіля.", "Cycle a short usual distance instead of driving.", "Проедьте на велосипеде короткое привычное расстояние вместо автомобиля.", "以自行車完成一趟平常的短距離而非開車。"]],
  ["eco-task-13", "walking_routes", 1, 20, "meters", 1500, ["Піша прогулянка замість авто", "Walk instead of driving", "Пешая прогулка вместо авто", "以步行代替開車"], ["Пройдіть пішки коротку відстань, яку зазвичай долаєте автомобілем.", "Walk a short distance you would usually drive.", "Пройдите пешком короткое расстояние, которое обычно проезжаете на авто.", "步行一段平常開車的短距離。"]],
  ["eco-task-14", "recycling", 1, 15, "kg", 2, ["Здати вторинну сировину", "Drop off recyclables", "Сдать вторсырьё", "送交回收物"], ["Здайте відсортовану сировину в пункт прийому вашого міста.", "Take sorted recyclables to a collection point in your city.", "Сдайте сортированное вторсырьё в пункт приёма вашего города.", "將分類好的回收物送到城市回收點。"]],
  ["eco-task-15", "sorting", 2, 20, "items", 10, ["Сортування паперу та пластику", "Sorting paper and plastic", "Сортировка бумаги и пластика", "分類紙類與塑膠"], ["Розділіть домашні відходи на папір, пластик, скло та інші.", "Separate household waste into paper, plastic, glass and other.", "Разделите домашние отходы на бумагу, пластик, стекло и прочие.", "將居家垃圾分為紙類、塑膠、玻璃與其他類別。"]],
  ["eco-task-16", "cleanup_area", 2, 60, "kg", 5, ["Прибрати прибудинкову територію", "Clean the area around your building", "Убрать территорию у дома", "清理住家周邊環境"], ["Організуйте прибирання двору або скверу з сусідами на безпечній ділянці.", "Organize yard or square cleanup with neighbours on a safe plot.", "Организуйте уборку двора или сквера с соседями на безопасном участке.", "與鄰居一起在安全地點清理院子或廣場。"]],
  ["eco-task-17", "cleanup_area", 3, 90, "kg", 10, ["Громадське прибирання з командою", "Community cleanup with a team", "Общественная уборка с командой", "與團隊進行社區清理"], ["Візьміть участь у командному прибиранні території із застосуванням рукавичок і пакетів.", "Join a team territory cleanup with gloves and bags.", "Примите участие в командной уборке территории с перчатками и пакетами.", "參加團隊環境清理，自備手套與袋子。"]],
  ["eco-task-18", "public_initiative", 2, 60, "minutes", 60, ["Волонтерство в екоакції", "Volunteer at an eco event", "Волонтёрство в экоакции", "在環保活動擔任志工"], ["Допоможіть організаторам екологічної акції у вашій громаді.", "Help the organizers of an eco event in your community.", "Помогите организаторам экологической акции в вашем сообществе.", "協助社區環保活動的主辦單位。"]],
  ["eco-task-19", "plastic_less", 1, 10, "items", 3, ["Багаторазовий посуд і пляшка", "Reusable dishware and bottle", "Многоразовая посуда и бутылка", "使用可重複餐具與水壺"], ["Візьміть багаторазову пляшку та контейнер замість одноразових.", "Carry a reusable bottle and container instead of disposable ones.", "Возьмите многоразовую бутылку и контейнер вместо одноразовых.", "使用可重複水壺與容器，代替一次性用品。"]],
  ["eco-task-20", "reuse", 1, 15, "items", 2, ["Віддати вживані речі", "Donate used items", "Отдать бывшие в употреблении вещи", "捐贈二手物品"], ["Передайте чисті вживані речі тим, хто їх потребує.", "Pass clean used items to those who need them.", "Передайте чистые бывшие в употреблении вещи тем, кто в них нуждается.", "將乾淨的二手物品轉贈給有需要的人。"]],
  ["eco-task-21", "resources", 1, 15, "sessions", 1, ["Перевірити прилади вдома", "Check appliances at home", "Проверить приборы дома", "檢查家中電器"], ["Вимкніть прилади з розетки, якими не користуєтеся щодня.", "Unplug appliances you do not use every day.", "Отключите от сети приборы, которыми не пользуетесь ежедневно.", "拔掉每天不用的電器插頭。"]],
  ["eco-task-22", "litter", 2, 30, "items", 20, ["Збір дрібного сміття на прогулянці", "Pick small litter while walking", "Сбор мелкого мусора на прогулке", "散步時撿拾小型垃圾"], ["Під час прогулянки зберіть дрібне сміття у пакет на безпечній ділянці.", "Collect small litter into a bag during a walk on a safe plot.", "Во время прогулки соберите мелкий мусор в пакет на безопасном участке.", "散步時在安全區域將小型垃圾裝袋。"]],
  ["eco-task-23", "plogging", 3, 45, "minutes", 45, ["Спортивний плогінг-маршрут", "Sporty plogging route", "Спортивный плоггинг-маршрут", "運動型慢跑撿拾路線"], ["Складіть маршрут бігу з прибиранням і виконайте його у власному темпі.", "Plan a running route with cleanup and complete it at your own pace.", "Составьте беговой маршрут с уборкой и выполните его в собственном темпе.", "規劃一條邊跑邊清理的路線，以自己的步調完成。"]],
  ["eco-task-24", "trees", 1, 20, "trees", 1, ["Рослина у горщику", "A plant in a pot", "Растение в горшке", "盆栽植物"], ["Посадіть рослину в горщик удома та доглядайте її.", "Plant a pot plant at home and take care of it.", "Посадите растение в горшок дома и ухаживайте за ним.", "在家盆栽一株植物並照顧它。"]],
  ["eco-task-25", "care", 1, 15, "sessions", 1, ["Полив молодих насаджень", "Water young plantings", "Полив молодых насаждений", "為新栽植澆水"], ["Полийте молоді рослини у дворі або на клумбі громади.", "Water young plants in the yard or a community flowerbed.", "Полейте молодые растения во дворе или на клумбе сообщества.", "為院子或社區花壇的幼苗澆水。"]],
  ["eco-task-26", "eco_walk", 2, 45, "minutes", 45, ["Екопрогулянка з фотофіксацією", "Eco walk with photo documentation", "Экопрогулка с фотофиксацией", "附照片紀錄的環保散步"], ["Прогуляйтеся, фотографуючи місця скупчення сміття (без осіб і адрес), і повідомте громаді.", "Walk and photograph litter spots (no people or addresses), then notify the community.", "Прогуляйтесь, фотографируя места скопления мусора (без людей и адресов), и сообщите сообществу.", "散步並拍下垃圾堆積處（不拍人臉或地址），再通報社區。"]],
  ["eco-task-27", "cycling", 2, 60, "meters", 8000, ["Веломаршрут вихідного дня", "Weekend cycling route", "Веломаршрут выходного дня", "週末自行車路線"], ["Сплануйте безпечний веломаршрут на вихідні та проїдьте його.", "Plan a safe weekend cycling route and ride it.", "Спланируйте безопасный веломаршрут на выходные и проедьте его.", "規劃一條安全的週末自行車路線並完成它。"]],
  ["eco-task-28", "recycling", 2, 20, "kg", 3, ["Підготувати вторсировину до здачі", "Prepare recyclables for drop-off", "Подготовить вторсырьё к сдаче", "整理回收物待送交"], ["Помийте, висушіть і складіть вторсировину до здачі в пункт прийому.", "Wash, dry and pack recyclables for a collection point.", "Вымойте, высушите и упакуйте вторсырьё для пункта приёма.", "清洗、晾乾並打包回收物，準備送交回收點。"]],
  ["eco-task-29", "custom", 1, 20, "sessions", 1, ["Власне завдання вдома", "Your own task at home", "Собственное задание дома", "在家自訂任務"], ["Оберіть вдома корисну екоакцію без витрат і виконайте її.", "Choose a useful no-cost eco action at home and do it.", "Выберите дома полезное бесплатное эко-действие и выполните его.", "在家選擇一項無需花費的環保行動並完成它。"]],
  ["eco-task-30", "public_initiative", 3, 120, "minutes", 120, ["Командна волонтерська ініціатива", "Team volunteering initiative", "Командная волонтёрская инициатива", "團隊志工倡議"], ["Сплануйте з командою екологічну акцію та проведіть її спільно.", "Plan an eco event with your team and run it together.", "Спланируйте с командой экологическую акцию и проведите её вместе.", "與團隊規劃一場環保活動並共同執行。"]],
];
const outdoorCats = new Set(["cleanup_area", "litter", "plogging", "trees", "care", "eco_walk", "walking_routes", "cycling"]);
const taskCategoryRecord: Record<string, string> = {
  sorting: "sorting", plastic_less: "plastic_less", reuse: "reuse", resources: "resources", eco_walk: "eco_walk",
  litter: "litter", plogging: "plogging", trees: "trees", care: "care", cycling: "cycling", walking_routes: "walking_routes",
  recycling: "recycling", cleanup_area: "cleanup_area", public_initiative: "public_initiative", custom: "custom",
};

export function EcoCabinet({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useRef, useState } = react;
  const li = Math.max(0, locales.indexOf(locale as Locale));
  const L = (key: string) => copy[key]?.[li] ?? copy[key]?.[0] ?? key;
  const catLabel = (cat: string) => categoryLabels[cat]?.[li] ?? cat;
  const kindLabel = (kind: string) => eventKindLabels[kind]?.[li] ?? kind;
  const achLabel = (kind: string) => achievementLabels[kind]?.[li] ?? kind;
  const dateFmt = (ts: number) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(ts)); } catch { return new Date(ts).toISOString(); } };
  const qtyText = (unit: string, stored: number) => unit === "kg" ? `${(stored / 1000).toLocaleString(locale)} kg` : `${stored.toLocaleString(locale)} ${unitLabels[unit] ?? unit}`;
  const metersKm = (m: number) => `${(m / 1000).toLocaleString(locale, { maximumFractionDigits: 2 })} km`;
  const textInput = (value: string, onChange: (v: string) => void, extra: AnyMap = {}) =>
    el("input", { ...extra, value, onChange: (e: { target: HTMLInputElement }) => onChange(e.target.value) });
  const select = (value: string, onChange: (v: string) => void, options: string[], labels?: (o: string) => string) =>
    el("select", { value, onChange: (e: { target: HTMLSelectElement }) => onChange(e.target.value) },
      options.map((o) => el("option", { key: o, value: o }, labels ? labels(o) : o)));
  const field = (label: string, node: any, key: string) => el("label", { key, className: "eco-field" }, el("span", null, label), node);

  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [overview, setOverview] = useState<AnyMap | null>(null);
  const [progress, setProgress] = useState<AnyMap[]>([]);
  const [completeRecord, setCompleteRecord] = useState<Record<string, string>>({});
  const [records, setRecords] = useState<AnyMap[]>([]);
  const [recordCursor, setRecordCursor] = useState<string | null>(null);
  const [historyById, setHistoryById] = useState<Record<string, AnyMap[]>>({});
  const [workouts, setWorkouts] = useState<AnyMap[]>([]);
  const [myChallenges, setMyChallenges] = useState<AnyMap[]>([]);
  const [challenges, setChallenges] = useState<AnyMap[]>([]);
  const [selectedChallenge, setSelectedChallenge] = useState<AnyMap | null>(null);
  const [challengeDetail, setChallengeDetail] = useState<AnyMap | null>(null);
  const [challengeRanking, setChallengeRanking] = useState<AnyMap[]>([]);
  const [challengeReviews, setChallengeReviews] = useState<AnyMap[]>([]);
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({});
  const [challengeValue, setChallengeValue] = useState("");
  const [events, setEvents] = useState<AnyMap[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<AnyMap | null>(null);
  const [eventDetail, setEventDetail] = useState<AnyMap | null>(null);
  const [eventEntries, setEventEntries] = useState<AnyMap[]>([]);
  const [eventQueue, setEventQueue] = useState<AnyMap[]>([]);
  const [eventQueueState, setEventQueueState] = useState("declared");
  const [eventReport, setEventReport] = useState("");
  const [stats, setStats] = useState<AnyMap | null>(null);
  const [statsRange, setStatsRange] = useState("all");
  const [contribution, setContribution] = useState<AnyMap | null>(null);
  const [teams, setTeams] = useState<AnyMap[]>([]);
  const [achievements, setAchievements] = useState<AnyMap[]>([]);
  const [prefs, setPrefs] = useState<AnyMap>({ showInStats: 1, notifyResults: 1 });
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [photoInput, setPhotoInput] = useState<HTMLInputElement | null>(null);
  const [form, setForm] = useState<AnyMap>({
    category: "eco_walk", title: "", description: "", date: new Date().toISOString().slice(0, 10),
    minutes: "30", quantity: "", unit: "minutes", photoData: null, eventId: "", challengeId: "", workoutId: "", clientId: crypto.randomUUID(),
  });
  const [chForm, setChForm] = useState<AnyMap>({
    title: "", description: "", rules: "", category: "cleanup_area", unit: "kg", targetValue: "",
    startsOn: "", endsOn: "", teamId: "", roomId: "",
  });
  const [evForm, setEvForm] = useState<AnyMap>({
    title: "", description: "", rules: "", kind: "cleanup", placeText: "", remoteFormat: false,
    eventDay: "", maxParticipants: "", teamId: "", roomId: "",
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
  const get = async (path: string) => api("eco/" + path) as Promise<any>;
  async function act(fn: () => Promise<void>, okKey = "saved") {
    setBusy(true); setError(""); setFlash("");
    try { await fn(); setFlash(L(okKey)); }
    catch (e) { setError(mapError(e)); }
    finally { setBusy(false); }
  }
  const setF = (key: string, value: string | boolean | null) => setForm((prev: AnyMap) => ({ ...prev, [key]: value }));
  const setCh = (key: string, value: string) => setChForm((prev: AnyMap) => ({ ...prev, [key]: value }));
  const setEv = (key: string, value: string | boolean) => setEvForm((prev: AnyMap) => ({ ...prev, [key]: value }));

  async function loadOverview() { setOverview(await get("overview")); }
  async function loadProgress() { setProgress((await get("tasks/progress")).progress ?? []); }
  async function loadRecords(cursor?: string | null, append = false) {
    const data = await get("records?limit=30" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
    setRecords((prev) => append ? [...prev, ...(data.records ?? [])] : (data.records ?? []));
    setRecordCursor(data.nextCursor ?? null);
  }
  async function loadWorkouts() { setWorkouts((await get("workouts/mine")).workouts ?? []); }
  async function loadChallenges() {
    setChallenges((await get("challenges?limit=50")).challenges ?? []);
    setMyChallenges((await get("challenges?entered=1&limit=50")).challenges ?? []);
  }
  async function loadChallengeDetail(id: string) {
    const data = await get(`challenges/${id}`);
    setSelectedChallenge(data.challenge); setChallengeDetail(data);
    setChallengeRanking((await get(`challenges/${id}/ranking`)).rankings ?? []);
    if (data.challenge.ownerId === accountId) loadChallengeReviews(id);
  }
  async function loadChallengeReviews(id: string, state = "pending") {
    setChallengeReviews((await get(`challenges/${id}/results?state=${state}`)).results ?? []);
  }
  async function loadEvents() { setEvents((await get("events?limit=50")).events ?? []); }
  async function loadEventDetail(id: string) {
    const data = await get(`events/${id}`);
    setSelectedEvent(data.event); setEventDetail(data);
    setEventEntries((await get(`events/${id}/entries`)).entries ?? []);
    if (data.event.ownerId === accountId) loadEventQueue(id, eventQueueState);
  }
  async function loadEventQueue(id: string, state: string) {
    setEventQueue((await get(`events/${id}/records?state=${state}`)).records ?? []);
  }
  async function loadStats(range: string) { setStats(await get(`stats?range=${range}`)); }
  async function loadContribution() { setContribution(await get("stats?range=all")); }
  async function loadTeams() { setTeams((await get("teams")).teams ?? []); }
  async function loadAchievements() { setAchievements((await get("achievements/mine")).achievements ?? []); }
  async function loadPrefs() { setPrefs((await get("prefs")).prefs ?? { showInStats: 1, notifyResults: 1 }); }

  useEffect(() => {
    if (!accountId) return;
    const run = async () => {
      if (tab === "overview") { await loadOverview(); await loadProgress(); }
      else if (tab === "tasks") await loadProgress();
      else if (tab === "activities") { await loadRecords(); await loadWorkouts(); await loadEvents(); await loadChallenges(); }
      else if (tab === "challenges") await loadChallenges();
      else if (tab === "events") await loadEvents();
      else if (tab === "contribution") await loadContribution();
      else if (tab === "teams") { await loadTeams(); await loadChallenges(); }
      else if (tab === "achievements") await loadAchievements();
      else if (tab === "stats") await loadStats(statsRange);
      else if (tab === "settings") await loadPrefs();
    };
    run().catch((e) => setError(mapError(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, tab, statsRange]);

  if (!accountId) {
    return el("section", { className: "eco-cabinet" },
      el("div", { className: "eco-cabinet-head" }, el("h2", null, L("title")), el("p", null, L("slogan"))),
      el("p", null, L("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, L("login")),
    );
  }

  function safetyBlock(key: string) {
    return el("aside", { key, className: "eco-safety", role: "note" },
      el("h4", null, L("safetyTitle")), el("p", null, L("safetyText")));
  }
  function stateLabel(state: string) {
    return state === "verified" ? L("stateVerified") : state === "documented" ? L("stateDocumented") : state === "rejected" ? L("stateRejected") : L("stateDeclared");
  }
  function contributionGrid(c: AnyMap | null | undefined) {
    if (!c) return el("p", { className: "eco-empty" }, L("noData"));
    const items: [string, string][] = [
      [L("tasksDone"), String(c.tasksDone ?? 0)],
      [L("activitiesCount"), String(c.activities ?? 0)],
      [L("volunteerMinutes"), String(c.volunteerMinutes ?? 0)],
      [L("wasteKg"), ((c.wasteGrams ?? 0) / 1000).toLocaleString(locale)],
      [L("recycledKg"), ((c.recycledGrams ?? 0) / 1000).toLocaleString(locale)],
      [L("treesCount"), String(c.trees ?? 0)],
      [L("walkKm"), metersKm(c.walkMeters ?? 0)],
      [L("cycleKm"), metersKm(c.cycleMeters ?? 0)],
      [L("teamEventsFinished"), String(c.teamEventsFinished ?? 0)],
      [L("challengeGoalsMet"), String(c.challengeGoalsMet ?? 0)],
      [L("distinctDays"), String(c.distinctDays ?? 0)],
    ];
    return el("div", { className: "eco-stats" }, items.map(([label, value]) =>
      el("div", { key: label, className: "eco-stat" }, el("strong", null, value), el("span", null, label))));
  }

  function overviewView() {
    const ov = overview;
    const c = ov?.contribution;
    return el("div", null,
      safetyBlock("safety"),
      el("h3", null, L("contribution")),
      contributionGrid(c),
      el("h3", null, L("quickAdd")),
      el("button", { className: "button primary", onClick: () => setTab("activities") }, L("quickAdd")),
      el("h3", null, L("activeTasks")),
      (ov?.startedTasks ?? []).length ? el("ul", { className: "eco-list" }, (ov?.startedTasks ?? []).map((t: AnyMap) =>
        el("li", { key: t.taskId }, `${t.taskId}`))) : el("p", { className: "eco-empty" }, L("noData")),
      el("h3", null, L("availableChallenges")),
      (ov?.availableChallenges ?? []).length ? el("ul", { className: "eco-list" }, (ov?.availableChallenges ?? []).map((ch: AnyMap) =>
        el("li", { key: ch.id }, `${ch.title} · ${qtyText(ch.unit, ch.targetValue)} · ${ch.endsOn}`))) : el("p", { className: "eco-empty" }, L("noData")),
      el("h3", null, L("upcomingEvents")),
      (ov?.upcomingEvents ?? []).length ? el("ul", { className: "eco-list" }, (ov?.upcomingEvents ?? []).map((ev: AnyMap) =>
        el("li", { key: ev.id }, `${ev.title} · ${ev.eventDay} · ${ev.placeText || (ev.remoteFormat ? L("remoteWord") : "")}`))) : el("p", { className: "eco-empty" }, L("noData")),
      el("h3", null, L("recentAch")),
      (ov?.recentAchievements ?? []).length ? el("ul", { className: "eco-list" }, (ov?.recentAchievements ?? []).map((a: AnyMap) =>
        el("li", { key: a.id }, `${achLabel(a.kind)} · ${dateFmt(a.createdAt)}`))) : el("p", { className: "eco-empty" }, L("noData")),
    );
  }

  function tasksView() {
    const prog = Object.fromEntries(progress.map((p) => [p.taskId, p]));
    const resources = [L("resourcesWord")];
    void resources;
    return el("div", null,
      safetyBlock("safety-tasks"),
      el("div", { className: "eco-grid" }, taskCatalog.map(([id, cat, diff, dur, unit, qty, titles, descs]) => {
        const p = prog[id];
        return el("article", { key: id, className: "eco-card" },
          el("h4", null, titles[li]),
          el("p", null, descs[li]),
          el("p", { className: "eco-meta" }, `${catLabel(cat)} · ${L("difficultyWord")}: ${diff} · ${L("durationWord")}: ${dur} min · ${L("goalWord")}: ${qtyText(unit, qty * (unit === "kg" ? 1000 : 1))}`),
          el("p", { className: "eco-meta" }, `${L("criteriaWord")}: ${L("submitValue")} ✓`),
          outdoorCats.has(cat) ? el("p", { className: "eco-meta" }, L("safetyTitle") + ": " + L("safetyText").slice(0, 90) + "…") : null,
          el("div", { className: "eco-actions" },
            !p ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/tasks/${id}/start`, "POST", {}); await loadProgress(); }) }, L("startTask")) : null,
            p?.state === "started" ? el("span", null,
              el("span", { className: "eco-badge" }, L("started")),
              el("select", { value: completeRecord[id] ?? "", onChange: (e: { target: HTMLSelectElement }) => setCompleteRecord((prev) => ({ ...prev, [id]: e.target.value })) },
                [el("option", { key: "empty", value: "" }, L("pickRecord")), ...records.map((r) => el("option", { key: r.id, value: r.id }, `${r.title} · ${r.activityDay}`))]),
              el("button", { className: "button primary", disabled: busy || !completeRecord[id], onClick: () => act(async () => { await api(`eco/tasks/${id}/complete`, "POST", { recordId: completeRecord[id] }); await loadProgress(); }) }, L("done")),
            ) : null,
            p?.state === "done" ? el("span", { className: "eco-badge" }, "✓ " + L("done")) : null,
            el("button", { className: "button secondary", onClick: () => {
              setForm((prev: AnyMap) => ({ ...prev, category: taskCategoryRecord[cat] ?? "custom", title: titles[li], taskId: id, unit, quantity: String(qty), editing: null }));
              setTab("activities");
            } }, L("createFromTask")),
          ),
        );
      })),
    );
  }

  function activitiesView() {
    const onPhoto = (e: { target: HTMLInputElement }) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => setF("photoData", String(reader.result));
      reader.readAsDataURL(file);
    };
    return el("div", null,
      el("h3", null, editingRecordId ? L("editActivity") : L("quickAdd")),
      el("div", { className: "eco-form" },
        field(L("category"), select(form.category, (v) => setF("category", v), Object.keys(categoryLabels), catLabel), "cat"),
        field(L("titleWord"), textInput(form.title, (v) => setF("title", v)), "title"),
        field(L("descriptionWord"), textInput(form.description, (v) => setF("description", v)), "desc"),
        field(L("dateWord"), textInput(form.date, (v) => setF("date", v), { type: "date" }), "date"),
        field(L("minutesWord"), textInput(form.minutes, (v) => setF("minutes", v), { inputMode: "numeric" }), "min"),
        field(L("unitWord"), select(form.unit, (v) => setF("unit", v), Object.keys(unitLabels), (o) => o), "unit"),
        field(L("quantityWord"), textInput(form.quantity, (v) => setF("quantity", v), { inputMode: "decimal" }), "qty"),
        workouts.length ? field(L("fromWorkout"),
          el("select", { value: form.workoutId, onChange: (e: { target: HTMLSelectElement }) => {
            const w = workouts.find((x) => x.id === e.target.value);
            setForm((prev: AnyMap) => ({ ...prev, workoutId: e.target.value, title: w ? (prev.title || w.title) : prev.title, minutes: w ? String(w.minutes) : prev.minutes, date: w ? w.completedOn : prev.date }));
          } },
            [el("option", { key: "empty", value: "" }, "—"), ...workouts.map((w) => el("option", { key: w.id, value: w.id }, `${w.title} · ${w.minutes} min · ${w.completedOn}`))]), "workout") : null,
        events.length ? field(L("linkEvent"),
          el("select", { value: form.eventId, onChange: (e: { target: HTMLSelectElement }) => setF("eventId", e.target.value) },
            [el("option", { key: "empty", value: "" }, L("noneWord")), ...events.map((ev) => el("option", { key: ev.id, value: ev.id }, ev.title))]), "event") : null,
        myChallenges.length ? field(L("linkChallenge"),
          el("select", { value: form.challengeId, onChange: (e: { target: HTMLSelectElement }) => setF("challengeId", e.target.value) },
            [el("option", { key: "empty", value: "" }, L("noneWord")), ...myChallenges.map((ch) => el("option", { key: ch.id, value: ch.id }, ch.title))]), "challenge") : null,
        field(L("photoWord"),
          el("span", null,
            el("input", { type: "file", accept: "image/*", ref: setPhotoInput, onChange: onPhoto }),
            form.photoData ? el("span", null, " ✓ ", el("button", { className: "button secondary", type: "button", onClick: () => setF("photoData", null) }, L("removePhoto"))) : null), "photo"),
        el("div", { className: "eco-actions" },
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            const body: AnyMap = {
              category: form.category, title: form.title, description: form.description, date: form.date,
              minutes: Number(form.minutes), unit: form.unit,
              quantity: form.quantity === "" ? null : Number(form.quantity),
              photoData: form.photoData ?? null,
              ...(form.workoutId ? { workoutId: form.workoutId } : {}),
              ...(form.eventId ? { eventId: form.eventId } : {}),
              ...(form.challengeId ? { challengeId: form.challengeId } : {}),
              ...(form.taskId ? { taskId: form.taskId } : {}),
            };
            if (editingRecordId) {
              if (form.workoutId) delete body.workoutId;
              await api(`eco/records/${editingRecordId}`, "PUT", body);
            } else {
              body.clientId = form.clientId;
              await api("eco/records", "POST", body);
            }
            setEditingRecordId(null);
            setForm({ category: "eco_walk", title: "", description: "", date: new Date().toISOString().slice(0, 10), minutes: "30", quantity: "", unit: "minutes", photoData: null, eventId: "", challengeId: "", workoutId: "", clientId: crypto.randomUUID() });
            await loadRecords();
          }) }, L("saveActivity")),
          editingRecordId ? el("button", { className: "button secondary", onClick: () => { setEditingRecordId(null); setForm((prev: AnyMap) => ({ ...prev, title: "", clientId: crypto.randomUUID() })); } }, L("cancelEdit")) : null,
        ),
        safetyBlock("safety-form"),
      ),
      el("h3", null, L("tabActivities")),
      records.length ? el("div", { className: "eco-grid" }, records.map((r) => el("article", { key: r.id, className: "eco-card" },
        el("h4", null, r.title),
        el("p", { className: "eco-meta" }, `${catLabel(r.category)} · ${r.activityDay} · ${r.minutes} min${r.quantity ? " · " + qtyText(r.unit, r.quantity) : ""} · ${stateLabel(r.confirmState)}${r.hasPhoto ? " 📷" : ""}`),
        r.description ? el("p", null, r.description) : null,
        r.rejectReason ? el("p", { className: "eco-meta" }, `${L("rejectReason")}: ${r.rejectReason}`) : null,
        el("div", { className: "eco-actions" },
          r.confirmState !== "verified" ? el("button", { className: "button secondary", onClick: () => {
            setEditingRecordId(r.id);
            setForm((prev: AnyMap) => ({ ...prev, category: r.category, title: r.title, description: r.description ?? "", date: r.activityDay, minutes: String(r.minutes), unit: r.unit, quantity: r.quantity ? String(r.unit === "kg" ? r.quantity / 1000 : r.quantity) : "", photoData: null, eventId: r.eventId ?? "", challengeId: r.challengeId ?? "" }));
          } }, L("editActivity")) : null,
          r.confirmState !== "verified" ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/records/${r.id}`, "DELETE"); await loadRecords(); }) }, L("deleteActivity")) : null,
          r.confirmState !== "rejected" ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/records/${r.id}/publish`, "POST", {}); }, "published") }, L("publish")) : null,
          el("button", { className: "button secondary", onClick: () => act(async () => {
            if (historyById[r.id]) { setHistoryById((prev) => ({ ...prev, [r.id]: [] })); return; }
            const h = (await get(`records/${r.id}/history`)).history ?? [];
            setHistoryById((prev) => ({ ...prev, [r.id]: h }));
          }) }, L("history")),
        ),
        historyById[r.id]?.length ? el("ul", { className: "eco-list" }, historyById[r.id].map((h: AnyMap) =>
          el("li", { key: h.id }, `${dateFmt(h.createdAt)} · ${h.action} · ${h.actorName}${h.note ? ` · ${h.note}` : ""}`))) : null,
      ))) : el("p", { className: "eco-empty" }, L("noData")),
      recordCursor ? el("button", { className: "button secondary", onClick: () => act(async () => { await loadRecords(recordCursor, true); }) }, L("details")) : null,
    );
  }

  function challengeCard(ch: AnyMap) {
    return el("article", { key: ch.id, className: "eco-card" },
      el("h4", null, ch.title),
      el("p", { className: "eco-meta" }, `${catLabel(ch.category)} · ${ch.status} · ${L("participants")}: ${ch.participants ?? 0} · ${ch.startsOn} — ${ch.endsOn}`),
      el("p", { className: "eco-meta" }, `${L("targetWord")}: ${qtyText(ch.unit, ch.targetValue)}`),
      ch.description ? el("p", null, ch.description) : null,
      el("div", { className: "eco-actions" },
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadChallengeDetail(ch.id); }) }, L("details")),
        ch.status === "open" ? el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${ch.id}/entry`, "POST", {}); await loadChallenges(); if (selectedChallenge?.id === ch.id) await loadChallengeDetail(ch.id); }) }, L("join")) : null,
      ),
    );
  }

  function challengesView() {
    return el("div", null,
      el("h3", null, L("createChallenge")),
      el("div", { className: "eco-form" },
        field(L("titleWord"), textInput(chForm.title, (v) => setCh("title", v)), "ctitle"),
        field(L("descriptionWord"), textInput(chForm.description, (v) => setCh("description", v)), "cdesc"),
        field(L("rulesWord"), textInput(chForm.rules, (v) => setCh("rules", v)), "crules"),
        field(L("category"), select(chForm.category, (v) => setCh("category", v), Object.keys(categoryLabels), catLabel), "ccat"),
        field(L("unitWord"), select(chForm.unit, (v) => setCh("unit", v), Object.keys(unitLabels), (o) => o), "cunit"),
        field(L("targetWord"), textInput(chForm.targetValue, (v) => setCh("targetValue", v), { inputMode: "decimal" }), "ctarget"),
        field(L("startsOn"), textInput(chForm.startsOn, (v) => setCh("startsOn", v), { type: "date" }), "cstart"),
        field(L("endsOn"), textInput(chForm.endsOn, (v) => setCh("endsOn", v), { type: "date" }), "cend"),
        field(L("teamWord"),
          el("select", { value: chForm.teamId, onChange: (e: { target: HTMLSelectElement }) => setCh("teamId", e.target.value) },
            [el("option", { key: "empty", value: "" }, L("noneWord")), ...teams.map((t) => el("option", { key: t.id, value: t.id }, t.name))]), "cteam"),
        field(L("roomWord"), textInput(chForm.roomId, (v) => setCh("roomId", v)), "croom"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("eco/challenges", "POST", {
            title: chForm.title, description: chForm.description, rules: chForm.rules, category: chForm.category, unit: chForm.unit,
            targetValue: Number(chForm.targetValue), startsOn: chForm.startsOn, endsOn: chForm.endsOn,
            teamId: chForm.teamId || null, roomId: chForm.roomId || null,
          });
          setChForm({ title: "", description: "", rules: "", category: "cleanup_area", unit: "kg", targetValue: "", startsOn: "", endsOn: "", teamId: "", roomId: "" });
          await loadChallenges();
        }) }, L("saveChallenge")),
      ),
      el("h3", null, L("tabChallenges")),
      challenges.length ? el("div", { className: "eco-grid" }, challenges.map(challengeCard)) : el("p", { className: "eco-empty" }, L("noData")),
      selectedChallenge && challengeDetail ? el("section", { className: "eco-detail" },
        el("div", { className: "eco-detail-head" }, el("h3", null, selectedChallenge.title), el("button", { className: "button secondary", onClick: () => { setSelectedChallenge(null); setChallengeDetail(null); } }, L("close"))),
        el("p", { className: "eco-meta" }, `${selectedChallenge.status} · ${L("targetWord")}: ${qtyText(selectedChallenge.unit, selectedChallenge.targetValue)}`),
        selectedChallenge.description ? el("p", null, selectedChallenge.description) : null,
        selectedChallenge.rules ? el("div", null, el("h4", null, L("rulesWord")), el("p", null, selectedChallenge.rules)) : null,
        challengeDetail.myEntry ? el("div", null,
          el("h4", null, L("myResult")),
          challengeDetail.myResult ? el("p", null, `${qtyText(selectedChallenge.unit, challengeDetail.myResult.value)} · ${challengeDetail.myResult.state === "verified" ? L("stateVerified") : challengeDetail.myResult.state === "rejected" ? L("stateRejected") : L("pending")}`) : el("p", { className: "eco-empty" }, L("noData")),
          ["open", "active"].includes(selectedChallenge.status) && challengeDetail.myResult?.state !== "verified" ? el("div", { className: "eco-form" },
            field(`${L("quantityWord")} (${selectedChallenge.unit})`, textInput(challengeValue, setChallengeValue, { inputMode: "decimal" }), "chval"),
            el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${selectedChallenge.id}/result`, "PUT", { value: Number(challengeValue) }); setChallengeValue(""); await loadChallengeDetail(selectedChallenge.id); }) }, L("submitValue")),
          ) : null,
          !["finished", "cancelled"].includes(selectedChallenge.status) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${selectedChallenge.id}/entry`, "DELETE"); setSelectedChallenge(null); setChallengeDetail(null); await loadChallenges(); }) }, L("leave")) : null,
        ) : null,
        challengeDetail.isOwner ? el("div", null,
          el("div", { className: "eco-actions" },
            (challengeNextClient[selectedChallenge.status] ?? []).map((target: string) =>
              el("button", { key: target, className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${selectedChallenge.id}/transition`, "POST", { status: target }); await loadChallengeDetail(selectedChallenge.id); await loadChallenges(); }) }, `${L("transitions")}: ${target}`)),
          ),
          el("h4", null, L("reviewQueue")),
          el("div", { className: "eco-actions" },
            el("button", { className: "button secondary", onClick: () => act(async () => { await loadChallengeReviews(selectedChallenge.id, "pending"); }) }, L("pending")),
            el("button", { className: "button secondary", onClick: () => act(async () => { await loadChallengeReviews(selectedChallenge.id, "verified"); }) }, L("stateVerified")),
          ),
          challengeReviews.length ? el("ul", { className: "eco-list" }, challengeReviews.map((r) => el("li", { key: r.userId },
            `${r.name} · ${qtyText(selectedChallenge.unit, r.value)} · ${r.state} `,
            r.state === "pending" ? el("span", null,
              field(L("rejectReason"), textInput(reviewReasons[r.userId] ?? "", (v) => setReviewReasons((prev) => ({ ...prev, [r.userId]: v }))), "cr" + r.userId),
              el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${selectedChallenge.id}/results/${r.userId}/review`, "POST", { decision: "verify" }); await loadChallengeReviews(selectedChallenge.id); await loadChallengeDetail(selectedChallenge.id); }) }, L("verify")),
              el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/challenges/${selectedChallenge.id}/results/${r.userId}/review`, "POST", { decision: "reject", reason: reviewReasons[r.userId] ?? "" }); await loadChallengeReviews(selectedChallenge.id); await loadChallengeDetail(selectedChallenge.id); }) }, L("reject")),
            ) : null))) : el("p", { className: "eco-empty" }, L("noData")),
        ) : null,
        el("h4", null, L("ranking")),
        challengeRanking.length ? el("ul", { className: "eco-list" }, challengeRanking.map((r) =>
          el("li", { key: r.userId }, `#${r.place} ${r.name} · ${qtyText(selectedChallenge.unit, r.value)}`))) : el("p", { className: "eco-empty" }, L("noData")),
      ) : null,
    );
  }
  const challengeNextClient: Record<string, string[]> = { open: ["active", "cancelled"], active: ["finished", "cancelled"], finished: [], cancelled: [] };
  const eventNextClient: Record<string, string[]> = { draft: ["registration", "cancelled"], registration: ["active", "cancelled"], active: ["finished", "cancelled"], finished: [], cancelled: [] };

  function eventCard(ev: AnyMap) {
    return el("article", { key: ev.id, className: "eco-card" },
      el("h4", null, ev.title),
      el("p", { className: "eco-meta" }, `${kindLabel(ev.kind)} · ${ev.status} · ${ev.eventDay} · ${ev.remoteFormat ? L("remoteWord") : ev.placeText} · ${L("participants")}: ${ev.participants ?? 0}${ev.maxParticipants ? ` / ${ev.maxParticipants}` : ""}`),
      ev.description ? el("p", null, ev.description) : null,
      el("div", { className: "eco-actions" },
        el("button", { className: "button secondary", onClick: () => act(async () => { await loadEventDetail(ev.id); }) }, L("details")),
        ev.status === "registration" ? el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`eco/events/${ev.id}/entry`, "POST", {}); await loadEvents(); if (selectedEvent?.id === ev.id) await loadEventDetail(ev.id); }) }, L("join")) : null,
      ),
    );
  }

  function eventsView() {
    return el("div", null,
      safetyBlock("safety-events"),
      el("h3", null, L("createEvent")),
      el("div", { className: "eco-form" },
        field(L("titleWord"), textInput(evForm.title, (v) => setEv("title", v)), "etitle"),
        field(L("descriptionWord"), textInput(evForm.description, (v) => setEv("description", v)), "edesc"),
        field(L("rulesWord"), textInput(evForm.rules, (v) => setEv("rules", v)), "erules"),
        field(L("eventKindWord"), select(evForm.kind, (v) => setEv("kind", v), Object.keys(eventKindLabels), kindLabel), "ekind"),
        field(L("placeWord"), textInput(evForm.placeText, (v) => setEv("placeText", v)), "eplace"),
        el("label", { className: "eco-check" },
          el("input", { type: "checkbox", checked: !!evForm.remoteFormat, onChange: (e: { target: HTMLInputElement }) => setEv("remoteFormat", e.target.checked) }),
          el("span", null, L("remoteWord"))),
        field(L("eventDayWord"), textInput(evForm.eventDay, (v) => setEv("eventDay", v), { type: "date" }), "eday"),
        field(L("maxParticipants"), textInput(evForm.maxParticipants, (v) => setEv("maxParticipants", v), { inputMode: "numeric" }), "emax"),
        field(L("teamWord"),
          el("select", { value: evForm.teamId, onChange: (e: { target: HTMLSelectElement }) => setEv("teamId", e.target.value) },
            [el("option", { key: "empty", value: "" }, L("noneWord")), ...teams.map((t) => el("option", { key: t.id, value: t.id }, t.name))]), "eteam"),
        field(L("roomWord"), textInput(evForm.roomId, (v) => setEv("roomId", v)), "eroom"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("eco/events", "POST", {
            title: evForm.title, description: evForm.description, rules: evForm.rules, kind: evForm.kind,
            placeText: evForm.placeText, remoteFormat: !!evForm.remoteFormat, eventDay: evForm.eventDay,
            maxParticipants: evForm.maxParticipants === "" ? null : Number(evForm.maxParticipants),
            teamId: evForm.teamId || null, roomId: evForm.roomId || null,
          });
          setEvForm({ title: "", description: "", rules: "", kind: "cleanup", placeText: "", remoteFormat: false, eventDay: "", maxParticipants: "", teamId: "", roomId: "" });
          await loadEvents();
        }) }, L("saveEvent")),
      ),
      el("h3", null, L("tabEvents")),
      events.length ? el("div", { className: "eco-grid" }, events.map(eventCard)) : el("p", { className: "eco-empty" }, L("noData")),
      selectedEvent && eventDetail ? el("section", { className: "eco-detail" },
        el("div", { className: "eco-detail-head" }, el("h3", null, selectedEvent.title), el("button", { className: "button secondary", onClick: () => { setSelectedEvent(null); setEventDetail(null); } }, L("close"))),
        el("p", { className: "eco-meta" }, `${kindLabel(selectedEvent.kind)} · ${selectedEvent.status} · ${selectedEvent.eventDay} · ${selectedEvent.remoteFormat ? L("remoteWord") : selectedEvent.placeText}`),
        selectedEvent.description ? el("p", null, selectedEvent.description) : null,
        selectedEvent.rules ? el("div", null, el("h4", null, L("rulesWord")), el("p", null, selectedEvent.rules)) : null,
        selectedEvent.report ? el("div", null, el("h4", null, L("reportWord")), el("p", null, selectedEvent.report)) : null,
        el("h4", null, L("participants")),
        el("p", null, eventEntries.map((en) => en.name).join(", ") || L("noData")),
        eventDetail.myEntry ? el("div", { className: "eco-actions" },
          el("button", { className: "button primary", onClick: () => { setForm((prev: AnyMap) => ({ ...prev, eventId: selectedEvent.id })); setTab("activities"); } }, L("quickAdd")),
          !["finished", "cancelled"].includes(selectedEvent.status) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/events/${selectedEvent.id}/entry`, "DELETE"); setSelectedEvent(null); setEventDetail(null); await loadEvents(); }) }, L("leave")) : null,
        ) : null,
        eventDetail.isOwner ? el("div", null,
          el("div", { className: "eco-form" },
            field(L("reportWord"), textInput(eventReport, setEventReport), "ereport"),
            el("div", { className: "eco-actions" },
              (eventNextClient[selectedEvent.status] ?? []).map((target: string) =>
                el("button", { key: target, className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/events/${selectedEvent.id}/transition`, "POST", { status: target, report: eventReport }); await loadEventDetail(selectedEvent.id); await loadEvents(); }) }, `${L("transitions")}: ${target}`)),
            ),
          ),
          el("h4", null, L("reviewQueue")),
          select(eventQueueState, (v) => { setEventQueueState(v); act(async () => { await loadEventQueue(selectedEvent.id, v); }); }, ["declared", "documented", "verified", "rejected"], (o) => stateLabel(o)),
          eventQueue.length ? el("ul", { className: "eco-list" }, eventQueue.map((r) => el("li", { key: r.id },
            `${r.title} · ${r.activityDay} · ${r.minutes} min${r.quantity ? " · " + qtyText(r.unit, r.quantity) : ""} · ${stateLabel(r.confirmState)} `,
            ["declared", "documented"].includes(r.confirmState) ? el("span", null,
              field(L("rejectReason"), textInput(reviewReasons[r.id] ?? "", (v) => setReviewReasons((prev) => ({ ...prev, [r.id]: v }))), "er" + r.id),
              el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => { await api(`eco/records/${r.id}/review`, "POST", { decision: "verify" }); await loadEventQueue(selectedEvent.id, eventQueueState); }) }, L("verify")),
              el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => { await api(`eco/records/${r.id}/review`, "POST", { decision: "reject", reason: reviewReasons[r.id] ?? "" }); await loadEventQueue(selectedEvent.id, eventQueueState); }) }, L("reject")),
            ) : null))) : el("p", { className: "eco-empty" }, L("noData")),
        ) : null,
      ) : null,
    );
  }

  function contributionView() {
    return el("div", null, el("h3", null, L("contribution")), contributionGrid(contribution?.contribution));
  }

  function teamsView() {
    return el("div", null,
      el("p", { className: "eco-meta" }, L("teamWord") + ": IRON ARENA"),
      teams.length ? el("div", { className: "eco-grid" }, teams.map((team) =>
        el("article", { key: team.id, className: "eco-card" },
          el("h4", null, `${team.emblem ? team.emblem + " " : ""}${team.name}`),
          el("p", { className: "eco-meta" }, `${L("activitiesCount")}: ${team.activities} · ${L("minutesWord")}: ${team.minutes}`),
          el("h5", null, L("tabChallenges")),
          (team.challenges ?? []).length ? el("ul", { className: "eco-list" }, (team.challenges).map((ch: AnyMap) =>
            el("li", { key: ch.id }, `${ch.title} · ${ch.status} · ${qtyText(ch.unit, ch.verifiedTotal)} / ${qtyText(ch.unit, ch.targetValue)}`))) : el("p", { className: "eco-empty" }, L("noData")),
          el("h5", null, L("tabEvents")),
          (team.events ?? []).length ? el("ul", { className: "eco-list" }, (team.events).map((ev: AnyMap) =>
            el("li", { key: ev.id }, `${ev.title} · ${ev.status} · ${ev.verifiedRecords}`))) : el("p", { className: "eco-empty" }, L("noData")),
        ))) : el("p", { className: "eco-empty" }, L("noData")),
    );
  }

  function achievementsView() {
    return el("div", null,
      el("h3", null, L("achRules")),
      el("p", null, L("achRulesText")),
      achievements.length ? el("ul", { className: "eco-list" }, achievements.map((a) =>
        el("li", { key: a.id, className: "eco-ach" }, `${achLabel(a.kind)} · ${a.detail} · ${dateFmt(a.createdAt)}`))) : el("p", { className: "eco-empty" }, L("noData")),
    );
  }

  function statsView() {
    const daily: AnyMap[] = stats?.daily ?? [];
    const maxCount = Math.max(1, ...daily.map((d) => d.activities));
    return el("div", null,
      field(L("rangeWord"), select(statsRange, setStatsRange, ["7", "30", "90", "all"], (o) => o === "all" ? "∞" : o), "range"),
      contributionGrid(stats?.contribution),
      el("h3", null, L("byCategory")),
      (stats?.byCategory ?? []).length ? el("table", { className: "eco-table" },
        el("thead", null, el("tr", null, el("th", null, L("category")), el("th", null, L("activitiesCount")), el("th", null, L("minutesWord")))),
        el("tbody", null, (stats?.byCategory ?? []).map((r: AnyMap) => el("tr", { key: r.category }, el("td", null, catLabel(r.category)), el("td", null, String(r.activities)), el("td", null, String(r.minutes))))),
      ) : el("p", { className: "eco-empty" }, L("noData")),
      el("h3", null, L("calendarWord")),
      daily.length ? el("div", { className: "eco-calendar" }, daily.map((d) =>
        el("div", { key: d.day, className: "eco-cal-cell", title: `${d.day}: ${d.activities} · ${d.minutes} min`, style: { opacity: String(0.25 + 0.75 * (d.activities / maxCount)) } },
          el("span", null, d.day.slice(5)), el("strong", null, String(d.activities))))) : el("p", { className: "eco-empty" }, L("noData")),
    );
  }

  function settingsView() {
    return el("div", null,
      el("div", { className: "eco-form" },
        el("label", { className: "eco-check" },
          el("input", { type: "checkbox", checked: prefs.showInStats === 1, onChange: (e: { target: HTMLInputElement }) => setPrefs((p: AnyMap) => ({ ...p, showInStats: e.target.checked ? 1 : 0 })) }),
          el("span", null, L("showInStats"))),
        el("label", { className: "eco-check" },
          el("input", { type: "checkbox", checked: prefs.notifyResults === 1, onChange: (e: { target: HTMLInputElement }) => setPrefs((p: AnyMap) => ({ ...p, notifyResults: e.target.checked ? 1 : 0 })) }),
          el("span", null, L("notifyResults"))),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          setPrefs((await api("eco/prefs", "PUT", { showInStats: prefs.showInStats === 1, notifyResults: prefs.notifyResults === 1 }) as AnyMap).prefs);
        }) }, L("saved")),
      ),
      safetyBlock("safety-settings"),
    );
  }

  const tabs: [string, string][] = [
    ["overview", "tabOverview"], ["tasks", "tabTasks"], ["activities", "tabActivities"], ["challenges", "tabChallenges"],
    ["events", "tabEvents"], ["contribution", "tabContribution"], ["teams", "tabTeams"], ["achievements", "tabAchievements"],
    ["stats", "tabStats"], ["settings", "tabSettings"],
  ];

  return el("section", { className: "eco-cabinet" },
    el("div", { className: "eco-cabinet-head" }, el("h2", null, L("title")), el("p", null, L("slogan"))),
    error ? el("p", { className: "alert", role: "alert" }, error) : null,
    flash ? el("p", { className: "eco-flash", role: "status" }, flash) : null,
    busy ? el("p", { className: "eco-loading", role: "status" }, L("loading")) : null,
    el("nav", { className: "eco-tabs", "aria-label": "IRON ECO" },
      tabs.map(([key, label]) => el("button", {
        key, type: "button", role: "tab", "aria-selected": tab === key,
        className: "button secondary" + (tab === key ? " eco-active" : ""),
        onClick: () => setTab(key),
      }, L(label)))),
    tab === "overview" ? overviewView()
      : tab === "tasks" ? tasksView()
      : tab === "activities" ? activitiesView()
      : tab === "challenges" ? challengesView()
      : tab === "events" ? eventsView()
      : tab === "contribution" ? contributionView()
      : tab === "teams" ? teamsView()
      : tab === "achievements" ? achievementsView()
      : tab === "stats" ? statsView()
      : settingsView(),
  );
}
