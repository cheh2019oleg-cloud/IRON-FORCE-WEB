import type { createElement, useEffect, useState } from "react";
import { ZERO_EXERCISES } from "./zero-catalog.js";
import { qrSvgDataUri } from "./qr.js";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface RoomReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: RoomReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
  navigate?: (path: string) => void;
}
type AnyMap = Record<string, any>;

const copy: Record<string, [string, string, string, string]> = {
  title: ["IRON ROOM · Твоя команда. Твій простір. Твоя сила", "IRON ROOM · Your team. Your space. Your strength", "IRON ROOM · Твоя команда. Твоё пространство. Твоя сила", "IRON ROOM · 你的團隊。你的空間。你的力量"],
  slogan: ["Персональний цифровий спортивний простір тренера: кімнати, запрошення, тренування, матеріали, події та досягнення.", "The coach's personal digital sports space: rooms, invitations, training, materials, events and achievements.", "Персональное цифровое спортивное пространство тренера: комнаты, приглашения, тренировки, материалы, события и достижения.", "教練的個人數位運動空間：房間、邀請、訓練、資料、活動與成就。"],
  loginNeeded: ["Увійдіть, щоб відкрити свої кімнати IRON ROOM.", "Sign in to open your IRON ROOM rooms.", "Войдите, чтобы открыть свои комнаты IRON ROOM.", "請登入以開啟您的 IRON ROOM 房間。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "載入中…"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  errRate: ["Забагато спроб за хвилину. Зачекайте трохи.", "Too many attempts per minute. Wait a moment.", "Слишком много попыток в минуту. Подождите немного.", "嘗試次數過多，請稍候。"],
  errExpired: ["Запрошення прострочене.", "This invitation has expired.", "Приглашение просрочено.", "邀請已過期。"],
  errArchived: ["Кімната в архіві.", "The room is archived.", "Комната в архиве.", "房間已封存。"],
  errJoinClosed: ["Набір призупинено або потрібна заявка через презентацію кімнати.", "Admission is paused or requires a request from the room presentation.", "Набор приостановлен или требуется заявка со страницы презентации.", "暫停加入或需要透過房間介紹頁送出申請。"],
  errSlug: ["Такий slug уже зайнятий.", "This slug is already taken.", "Этот slug уже занят.", "此 slug 已被使用。"],
  errMinor: ["Неповнолітні не можуть переглядати відкриті кімнати. Запрошення тренера через його кімнату залишаються доступними.", "Minors cannot browse open rooms. A coach invitation through their room remains available.", "Несовершеннолетние не могут просматривать открытые комнаты. Приглашение тренера через его комнату доступно.", "未成年者無法瀏覽公開房間，但教練透過其房間的邀請仍可使用。"],
  errRole: ["Недостатньо прав для цієї дії.", "You do not have permission for this action.", "Недостаточно прав для этого действия.", "權限不足。"],
  errInvalid: ["Перевірте введені дані.", "Please check the entered data.", "Проверьте введённые данные.", "請檢查輸入資料。"],
  errMissing: ["Не знайдено або доступ закрито.", "Not found or access closed.", "Не найдено или доступ закрыт.", "找不到或存取已關閉。"],
  tabRooms: ["Мої кімнати", "My rooms", "Мои комнаты", "我的房間"],
  tabOverview: ["Огляд", "Overview", "Обзор", "總覽"],
  tabMembers: ["Учасники", "Members", "Участники", "成員"],
  tabFeed: ["Стрічка", "Feed", "Лента", "動態"],
  tabTrainings: ["Тренування", "Trainings", "Тренировки", "訓練"],
  tabPrograms: ["Програми", "Programs", "Программы", "課程"],
  tabCalendar: ["Календар", "Calendar", "Календарь", "日曆"],
  tabMaterials: ["Матеріали", "Materials", "Материалы", "資料"],
  tabCompetitions: ["Змагання / марафони", "Competitions / marathons", "Соревнования / марафоны", "競賽 / 馬拉松"],
  tabComms: ["Комунікація", "Communication", "Коммуникация", "溝通"],
  tabAchievements: ["Досягнення", "Achievements", "Достижения", "成就"],
  tabManage: ["Керування", "Manage", "Управление", "管理"],
  createRoom: ["Створити кімнату", "Create room", "Создать комнату", "建立房間"],
  roomTitle: ["Назва кімнати", "Room name", "Название комнаты", "房間名稱"],
  description: ["Опис", "Description", "Описание", "描述"],
  direction: ["Напрямок", "Direction", "Направление", "方向"],
  levelWord: ["Рівень", "Level", "Уровень", "程度"],
  slugWord: ["Slug (необовʼязково)", "Slug (optional)", "Slug (необязательно)", "Slug（選填）"],
  accessMode: ["Доступ", "Access", "Доступ", "存取"],
  modePrivate: ["Приватна (лише за запрошенням)", "Private (invite only)", "Закрытая (только по приглашению)", "私人（僅邀請）"],
  modeApproval: ["За заявкою", "By request", "По заявке", "需申請核准"],
  modeDiscoverable: ["Відкрита презентація", "Discoverable presentation", "Открытая презентация", "可探索的介紹頁"],
  accent: ["Акцент", "Accent", "Акцент", "強調色"],
  rules: ["Правила кімнати", "Room rules", "Правила комнаты", "房間規則"],
  welcome: ["Привітання", "Welcome message", "Приветствие", "歡迎訊息"],
  contacts: ["Контакти", "Contacts", "Контакты", "聯絡方式"],
  logo: ["Логотип (до 256 КБ)", "Logo (up to 256 KB)", "Логотип (до 256 КБ)", "標誌（至多 256 KB）"],
  cover: ["Обкладинка (до 256 КБ)", "Cover (up to 256 KB)", "Обложка (до 256 КБ)", "封面（至多 256 KB）"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  joinByCode: ["Приєднатися за кодом запрошення", "Join with an invite code", "Присоединиться по коду приглашения", "以邀請碼加入"],
  inviteCode: ["Код запрошення (32 символи)", "Invite code (32 characters)", "Код приглашения (32 символа)", "邀請碼（32 字元）"],
  join: ["Приєднатися", "Join", "Присоединиться", "加入"],
  joined: ["Ви приєдналися до кімнати.", "You joined the room.", "Вы присоединились к комнате.", "您已加入房間。"],
  pendingSent: ["Заявку надіслано. Очікуйте рішення тренера.", "Request sent. Waiting for the coach's decision.", "Заявка отправлена. Ожидайте решения тренера.", "已送出申請，等待教練決定。"],
  alreadyMember: ["Ви вже учасник цієї кімнати.", "You are already a member of this room.", "Вы уже участник этой комнаты.", "您已是此房間成員。"],
  discover: ["Відкриті кімнати", "Discoverable rooms", "Открытые комнаты", "可探索的房間"],
  search: ["Пошук", "Search", "Поиск", "搜尋"],
  requestJoin: ["Надіслати заявку", "Send request", "Отправить заявку", "送出申請"],
  noRooms: ["Поки немає кімнат. Створіть першу або приєднайтеся за кодом.", "No rooms yet. Create your first one or join with a code.", "Пока нет комнат. Создайте первую или присоединитесь по коду.", "尚無房間。建立您的第一個房間，或以邀請碼加入。"],
  myRole: ["Ваша роль", "Your role", "Ваша роль", "您的角色"],
  roleOwner: ["Власник", "Owner", "Владелец", "擁有者"],
  roleCoach: ["Тренер", "Coach", "Тренер", "教練"],
  roleAssistant: ["Помічник тренера", "Coach assistant", "Ассистент тренера", "教練助理"],
  roleAthlete: ["Спортсмен", "Athlete", "Спортсмен", "運動員"],
  membersCount: ["Учасників", "Members", "Участников", "成員數"],
  materialsWord: ["Матеріалів", "Materials", "Материалов", "資料數"],
  upcoming: ["Найближчі заняття", "Upcoming sessions", "Ближайшие занятия", "即將舉行的課程"],
  completedWord: ["Виконано призначень", "Completed assignments", "Выполнено назначений", "已完成的指派"],
  personalLink: ["Персональне посилання кімнати", "Room personal link", "Персональная ссылка комнаты", "房間個人連結"],
  copy: ["Копіювати", "Copy", "Копировать", "複製"],
  copied: ["Скопійовано", "Copied", "Скопировано", "已複製"],
  inviteLink: ["Посилання-запрошення (QR)", "Invite link (QR)", "Ссылка-приглашение (QR)", "邀請連結（QR）"],
  joinedAt: ["Приєднався", "Joined", "Присоединился", "加入時間"],
  training30: ["Тренування за 30 днів", "Workouts in 30 days", "Тренировки за 30 дней", "過去 30 天訓練"],
  bodyLatest: ["Останні виміри (за згодою)", "Latest measurements (with consent)", "Последние замеры (с согласия)", "最新測量（經同意）"],
  weight: ["Вага, г", "Weight, g", "Вес, г", "體重（克）"],
  waist: ["Талія, мм", "Waist, mm", "Талия, мм", "腰圍（毫米）"],
  sessionsWord: ["Занять", "Sessions", "Занятий", "課程次數"],
  minutesWord: ["Хвилин", "Minutes", "Минут", "分鐘"],
  block: ["Заблокувати", "Block", "Заблокировать", "封鎖"],
  unblock: ["Розблокувати", "Unblock", "Разблокировать", "解除封鎖"],
  removeMember: ["Вилучити", "Remove", "Исключить", "移除"],
  reason: ["Причина", "Reason", "Причина", "原因"],
  blockedList: ["Заблоковані", "Blocked", "Заблокированные", "已封鎖"],
  historyWord: ["Історія членства", "Membership history", "История членства", "成員歷史"],
  requests: ["Заявки", "Join requests", "Заявки", "加入申請"],
  accept: ["Прийняти", "Accept", "Принять", "接受"],
  reject: ["Відхилити", "Reject", "Отклонить", "拒絕"],
  noData: ["Поки нічого немає.", "Nothing here yet.", "Пока ничего нет.", "目前沒有資料。"],
  feedPost: ["Повідомлення для стрічки", "Post to the feed", "Сообщение в ленту", "發布動態"],
  announce: ["Закріплене оголошення (лише менеджмент)", "Pinned announcement (management only)", "Закреплённое объявление (только управление)", "置頂公告（僅管理者）"],
  pinnedBadge: ["Закріплено", "Pinned", "Закреплено", "已置頂"],
  photo: ["Фото до 256 КБ", "Photo up to 256 KB", "Фото до 256 КБ", "照片至多 256 KB"],
  post: ["Опублікувати", "Post", "Опубликовать", "發布"],
  comments: ["Коментарі", "Comments", "Комментарии", "留言"],
  addComment: ["Додати коментар", "Add comment", "Добавить комментарий", "新增留言"],
  edit: ["Редагувати", "Edit", "Редактировать", "編輯"],
  delete: ["Видалити", "Delete", "Удалить", "刪除"],
  hide: ["Приховати", "Hide", "Скрыть", "隱藏"],
  pin: ["Закріпити", "Pin", "Закрепить", "置頂"],
  unpin: ["Відкріпити", "Unpin", "Открепить", "取消置頂"],
  like: ["Реакція", "Reaction", "Реакция", "反應"],
  trainingsNote: ["Фактичні результати записуються лише в чинний журнал IRON ATHLETE; затверджену програму не змінюють ані спортсмен, ані AI.", "Actual results are recorded only in the existing IRON ATHLETE journal; neither the athlete nor AI changes an approved program.", "Фактические результаты записываются только в существующий журнал IRON ATHLETE; утверждённую программу не меняют ни спортсмен, ни AI.", "實際成果僅記錄於既有的 IRON ATHLETE 日誌；運動員與 AI 均不變更已核准的課程。"],
  receive: ["Отримано", "Received", "Получено", "已收到"],
  start: ["Розпочати", "Start", "Начать", "開始"],
  complete: ["Завершити", "Complete", "Завершить", "完成"],
  actualMinutes: ["Фактичні хвилини", "Actual minutes", "Фактические минуты", "實際分鐘"],
  rpeWord: ["Складність (RPE 1–10)", "Difficulty (RPE 1–10)", "Сложность (RPE 1–10)", "難度（RPE 1–10）"],
  difficultyWord: ["Субʼєктивна складність 1–10", "Perceived difficulty 1–10", "Субъективная сложность 1–10", "主觀難度 1–10"],
  noteWord: ["Нотатка", "Note", "Заметка", "備註"],
  scheduledOn: ["Дата виконання", "Scheduled date", "Дата выполнения", "排定日期"],
  instructions: ["Інструкції", "Instructions", "Инструкции", "說明"],
  chooseProgram: ["Програма", "Program", "Программа", "課程"],
  assignToRoom: ["Призначити кімнаті", "Assign to room", "Назначить комнате", "指派給房間"],
  openCoach: ["Повне керування програмами — COACH CENTER", "Full program management — COACH CENTER", "Полное управление программами — COACH CENTER", "完整課程管理 — COACH CENTER"],
  openAthlete: ["Мій журнал — IRON ATHLETE", "My journal — IRON ATHLETE", "Мой журнал — IRON ATHLETE", "我的日誌 — IRON ATHLETE"],
  openZero: ["ZERO EQUIPMENT", "ZERO EQUIPMENT", "ZERO EQUIPMENT", "ZERO EQUIPMENT"],
  createSession: ["Запланувати заняття кімнати", "Schedule a room session", "Запланировать занятие комнаты", "排定房間課程"],
  sessionTitle: ["Назва", "Title", "Название", "名稱"],
  startsAt: ["Початок", "Starts", "Начало", "開始"],
  durationMin: ["Тривалість (хв, 10–240)", "Duration (min, 10–240)", "Длительность (мин, 10–240)", "時長（分，10–240）"],
  cancelSession: ["Скасувати заняття", "Cancel session", "Отменить занятие", "取消課程"],
  cancelled: ["Скасовано", "Cancelled", "Отменено", "已取消"],
  fromDate: ["Від", "From", "От", "起"],
  toDate: ["До", "To", "До", "迄"],
  sessionsList: ["Заняття кімнати", "Room sessions", "Занятия комнаты", "房間課程"],
  coachEvents: ["Події тренера", "Coach events", "События тренера", "教練活動"],
  arenaList: ["ARENA-події кімнати", "Room ARENA events", "ARENA-события комнаты", "房間 ARENA 活動"],
  ecoList: ["ECO-події кімнати", "Room ECO events", "ECO-события комнаты", "房間 ECO 活動"],
  createMaterial: ["Додати матеріал", "Add material", "Добавить материал", "新增資料"],
  matKind: ["Тип матеріалу", "Material kind", "Тип материала", "資料類型"],
  matTitle: ["Заголовок", "Title", "Заголовок", "標題"],
  matBody: ["Текст", "Text", "Текст", "內容"],
  matCategory: ["Категорія", "Category", "Категория", "分類"],
  matUrl: ["Зовнішнє посилання (для типу «посилання»)", "External URL (for link kind)", "Внешняя ссылка (для типа «ссылка»)", "外部連結（適用於連結類型）"],
  matExercise: ["Вправа з каталогу", "Catalog exercise", "Упражнение из каталога", "目錄動作"],
  matProgram: ["Програма тренера", "Coach program", "Программа тренера", "教練課程"],
  matPinned: ["Закріпити вгорі", "Pin on top", "Закрепить вверху", "置頂"],
  archiveMat: ["Архівувати", "Archive", "Архивировать", "封存"],
  restoreMat: ["Відновити", "Restore", "Восстановить", "還原"],
  showArchived: ["Показати архівні (менеджмент)", "Show archived (management)", "Показать архивные (управление)", "顯示封存項目（管理者）"],
  tabVideos: ["Відеокімната", "Video room", "Видеокомната", "影片室"],
  addVideo: ["Додати відео", "Add video", "Добавить видео", "新增影片"],
  videoUrl: ["Посилання YouTube (youtube.com, youtu.be або Shorts)", "YouTube link (youtube.com, youtu.be or Shorts)", "Ссылка YouTube (youtube.com, youtu.be или Shorts)", "YouTube 連結（youtube.com、youtu.be 或 Shorts）"],
  videoDuration: ["Тривалість (сек, необовʼязково)", "Duration (sec, optional)", "Длительность (сек, необязательно)", "時長（秒，選填）"],
  videoWatch: ["Дивитися", "Watch", "Смотреть", "觀看"],
  videoPreview: ["Попередній перегляд", "Preview", "Предварительный просмотр", "預覽"],
  videoPrivacy: ["Увага: режим «Доступ за посиланням» на YouTube не є приватним сховищем. Кожен, хто отримав оригінальне посилання, може переглядати відео поза IRON FORCE. Не публікуйте конфіденційні матеріали, зокрема матеріали неповнолітніх.", "Note: YouTube “anyone with the link” is not private storage. Anyone who receives the original link can watch the video outside IRON FORCE. Do not publish confidential materials here, especially materials involving minors.", "Внимание: режим YouTube «доступ по ссылке» не является приватным хранилищем. Каждый, кто получил оригинальную ссылку, может смотреть видео вне IRON FORCE. Не публикуйте конфиденциальные материалы, особенно материалы несовершеннолетних.", "注意：YouTube 的「知道連結即可觀看」並非私人儲存。取得原始連結的任何人都能在 IRON FORCE 之外觀看影片。請勿在此發布機密資料，尤其是涉及未成年人的資料。"],
  videoInstruction: ["Як додати: завантажте відео на свій YouTube-канал із видимістю «Доступ за посиланням» і дозволеним вбудовуванням, потім вставте посилання. Перед публікацією перевірте превʼю.", "How to add: upload the video to your YouTube channel with “Anyone with the link” visibility and embedding allowed, then paste the link. Check the preview before publishing.", "Как добавить: загрузите видео на свой YouTube-канал с видимостью «доступ по ссылке» и разрешённым встраиванием, затем вставьте ссылку. Проверьте предпросмотр перед публикацией.", "如何新增：將影片上傳至您的 YouTube 頻道，設定為「知道連結即可觀看」並允許嵌入，然後貼上連結。發布前請檢查預覽。"],
  competitionsNote: ["Закриті змагання, марафони та ECO-ініціативи кімнати проводяться чинними модулями IRON ARENA та IRON ECO без дублювання.", "Closed room competitions, marathons and ECO initiatives run through the existing IRON ARENA and IRON ECO modules without duplication.", "Закрытые соревнования, марафоны и ECO-инициативы комнаты проводятся существующими модулями IRON ARENA и IRON ECO без дублирования.", "房間的封閉競賽、馬拉松與 ECO 活動透過既有的 IRON ARENA 與 IRON ECO 模块舉辦，不重複建立。"],
  openArena: ["Відкрити IRON ARENA", "Open IRON ARENA", "Открыть IRON ARENA", "開啟 IRON ARENA"],
  openEco: ["Відкрити IRON ECO", "Open IRON ECO", "Открыть IRON ECO", "開啟 IRON ECO"],
  commNote: ["Листування відбувається лише через чинний IRON SOCIAL — окремої системи повідомлень у кімнаті немає.", "Messaging happens only through the existing IRON SOCIAL — there is no separate room messaging system.", "Переписка идёт только через существующий IRON SOCIAL — отдельной системы сообщений в комнате нет.", "訊息僅透過既有的 IRON SOCIAL，不另設房間訊息系統。"],
  messageWord: ["Повідомлення", "Message", "Сообщение", "訊息"],
  sendWord: ["Надіслати", "Send", "Отправить", "送出"],
  writeMessage: ["Написати користувачу (пошук)", "Message a user (search)", "Написать пользователю (поиск)", "寄訊息給使用者（搜尋）"],
  achievedTotals: ["Підсумки кімнати (фактичні дані)", "Room totals (factual data)", "Итоги комнаты (фактические данные)", "房間總覽（實際資料）"],
  activeAthletes: ["Активні спортсмени", "Active athletes", "Активные спортсмены", "活躍運動員"],
  finishedArena: ["Завершені ARENA-події", "Finished ARENA events", "Завершённые ARENA-события", "已完成的 ARENA 活動"],
  verifiedResults: ["Підтверджені результати ARENA", "Verified ARENA results", "Подтверждённые результаты ARENA", "已驗證的 ARENA 成績"],
  myAchievements: ["Мої досягнення", "My achievements", "Мои достижения", "我的成就"],
  ecoRecords: ["Мої ECO-записи", "My ECO records", "Мои ECO-записи", "我的 ECO 紀錄"],
  manageNote: ["Налаштування доступні власнику; запрошення створюють власник і тренери кімнати. Ролі платформи прав у кімнаті не дають.", "Settings are available to the owner; invitations can be created by the owner and room coaches. Platform roles grant no room rights.", "Настройки доступны владельцу; приглашения создают владелец и тренеры комнаты. Роли платформы прав в комнате не дают.", "設定僅擁有者可調整；邀請由擁有者與房間教練建立。平台角色不授予房間權限。"],
  admissionPaused: ["Призупинити набір нових учасників", "Pause new admissions", "Приостановить набор новых участников", "暫停新成員加入"],
  archiveRoom: ["Архівувати кімнату", "Archive room", "Архивировать комнату", "封存房間"],
  restoreRoom: ["Відновити кімнату", "Restore room", "Восстановить комнату", "還原房間"],
  leaveRoom: ["Покинути кімнату", "Leave room", "Покинуть комнату", "離開房間"],
  createInvite: ["Створити посилання-запрошення", "Create invite link", "Создать ссылку-приглашение", "建立邀請連結"],
  inviteLabel: ["Мітка посилання", "Link label", "Метка ссылки", "連結標籤"],
  expiresDays: ["Строк дії (днів; порожньо — безстрокове)", "Expires in days (empty — never)", "Срок действия (дней; пусто — бессрочно)", "到期天數（留空表示不過期）"],
  oneTime: ["Одноразове", "One-time", "Одноразовая", "一次性"],
  maxUses: ["Ліміт використань", "Usage limit", "Лимит использований", "使用次數上限"],
  revokeInvite: ["Відкликати", "Revoke", "Отозвать", "撤銷"],
  usedCount: ["Використано", "Used", "Использовано", "已使用"],
  legacyInvite: ["Сталий код кімнати (власник)", "Permanent room code (owner)", "Постоянный код комнаты (владелец)", "房間永久代碼（擁有者）"],
  auditWord: ["Журнал критичних дій", "Critical actions audit", "Журнал критических действий", "關鍵操作稽核"],
  invitePresentation: ["Запрошення до кімнати", "Room invitation", "Приглашение в комнату", "房間邀請"],
  confirmJoin: ["Приєднатися до кімнати", "Join this room", "Присоединиться к комнате", "加入此房間"],
  dismiss: ["Скасувати", "Dismiss", "Отменить", "關閉"],
  roomRulesWord: ["Правила", "Rules", "Правила", "規則"],
  ownerWord: ["Тренер / власник", "Coach / owner", "Тренер / владелец", "教練 / 擁有者"],
  membersWord: ["Учасники", "Members", "Участники", "成員"],
  archivedBadge: ["В архіві", "Archived", "В архиве", "已封存"],
  kindGuide: ["Інструкція", "Guide", "Инструкция", "指南"],
  kindInstruction: ["Памʼятка", "Memo", "Памятка", "備忘"],
  kindExercise: ["Опис вправи", "Exercise description", "Описание упражнения", "動作說明"],
  kindComplex: ["Комплекс", "Complex", "Комплекс", "組合"],
  kindRecovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
  kindPhoto: ["Фото", "Photo", "Фото", "照片"],
  kindLink: ["Посилання", "Link", "Ссылка", "連結"],
  kindProgram: ["Програма", "Program", "Программа", "課程"],
  kindTip: ["Порада", "Tip", "Совет", "提示"],
};

export function RoomCabinet({ react, t, locale, api, accountId, onLogin, navigate }: Props) {
  const el = react.createElement;
  const { useEffect, useState } = react;
  const li = Math.max(0, locales.indexOf(locale as Locale));
  const L = (key: string) => copy[key]?.[li] ?? copy[key]?.[0] ?? key;
  const go = (path: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (navigate) navigate(path);
    else window.location.href = path;
  };

  const [role, setRole] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [tab, setTab] = useState("rooms");

  const [rooms, setRooms] = useState<AnyMap[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<AnyMap | null>(null);
  const [counts, setCounts] = useState<AnyMap | null>(null);
  const [roomForm, setRoomForm] = useState<AnyMap>({
    title: "", description: "", direction: "", level: "", slug: "", accessMode: "private",
    accent: "orange", rules: "", welcomeMessage: "", contacts: "", logoData: null, coverData: null,
  });
  const [joinCode, setJoinCode] = useState("");
  const [discoverQuery, setDiscoverQuery] = useState("");
  const [discovered, setDiscovered] = useState<AnyMap[]>([]);

  const [inviteCode, setInviteCode] = useState(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("invite");
      if (fromUrl) {
        window.sessionStorage.setItem("ironRoomInvite", fromUrl);
        return fromUrl;
      }
      return window.sessionStorage.getItem("ironRoomInvite") ?? "";
    } catch { return ""; }
  });
  const [presentation, setPresentation] = useState<AnyMap | null>(null);

  const [members, setMembers] = useState<AnyMap[]>([]);
  const [blocked, setBlocked] = useState<AnyMap[]>([]);
  const [history, setHistory] = useState<AnyMap[]>([]);
  const [requests, setRequests] = useState<AnyMap[]>([]);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [blockReason, setBlockReason] = useState("");

  const [posts, setPosts] = useState<AnyMap[]>([]);
  const [postBody, setPostBody] = useState("");
  const [postAnnounce, setPostAnnounce] = useState(false);
  const [postPhoto, setPostPhoto] = useState<string | null>(null);
  const [openPost, setOpenPost] = useState("");
  const [postComments, setPostComments] = useState<Record<string, AnyMap[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [editDrafts, setEditDrafts] = useState<Record<string, string>>({});

  const [materials, setMaterials] = useState<AnyMap[]>([]);
  const [matForm, setMatForm] = useState<AnyMap>({
    kind: "guide", title: "", body: "", category: "", url: "", exerciseId: "", programId: "", pinned: false, photoData: null,
  });
  const [editingMaterial, setEditingMaterial] = useState("");
  const [matQuery, setMatQuery] = useState("");
  const [showArchivedMats, setShowArchivedMats] = useState(false);

  const [videos, setVideos] = useState<AnyMap[]>([]);
  const [videoForm, setVideoForm] = useState<AnyMap>({ url: "", title: "", description: "", category: "", durationSec: "", pinned: false });
  const [editingVideo, setEditingVideo] = useState("");
  const [videoQuery, setVideoQuery] = useState("");
  const [videoCategory, setVideoCategory] = useState("");
  const [playingVideo, setPlayingVideo] = useState("");
  const [previewYoutubeId, setPreviewYoutubeId] = useState("");
  const [playingPreview, setPlayingPreview] = useState(false);

  const [programs, setPrograms] = useState<AnyMap[]>([]);
  const [trainings, setTrainings] = useState<AnyMap[]>([]);
  const [assignForm, setAssignForm] = useState<AnyMap>({
    programId: "", scheduledOn: new Date().toISOString().slice(0, 10), instructions: "",
  });
  const [completeForms, setCompleteForms] = useState<Record<string, AnyMap>>({});

  const [calendar, setCalendar] = useState<AnyMap | null>(null);
  const [calFrom, setCalFrom] = useState(new Date().toISOString().slice(0, 10));
  const [calTo, setCalTo] = useState(new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10));
  const [sessionForm, setSessionForm] = useState<AnyMap>({ title: "", startsAt: "", durationMinutes: "60" });

  const [settingsForm, setSettingsForm] = useState<AnyMap | null>(null);
  const [invites, setInvites] = useState<AnyMap[]>([]);
  const [legacyInvite, setLegacyInvite] = useState<string | null>(null);
  const [inviteForm, setInviteForm] = useState<AnyMap>({ label: "", expiresInDays: "", oneTime: false, maxUses: "" });
  const [freshInvite, setFreshInvite] = useState<AnyMap | null>(null);
  const [audit, setAudit] = useState<AnyMap[]>([]);

  const [achievements, setAchievements] = useState<AnyMap | null>(null);
  const [conversations, setConversations] = useState<AnyMap[]>([]);
  const [activeConv, setActiveConv] = useState<AnyMap | null>(null);
  const [convMessages, setConvMessages] = useState<AnyMap[]>([]);
  const [convDraft, setConvDraft] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState<AnyMap[]>([]);

  const mapError = (e: unknown) => {
    const msg = String((e as { message?: string })?.message ?? e ?? "");
    if (msg.includes("rate")) return L("errRate");
    if (msg.includes("expired")) return L("errExpired");
    if (msg.includes("archived")) return L("errArchived");
    if (msg.includes("join_closed")) return L("errJoinClosed");
    if (msg.includes("slug")) return L("errSlug");
    if (msg.includes("minor")) return L("errMinor");
    if (msg.includes("role")) return L("errRole");
    if (msg.includes("invalid")) return L("errInvalid");
    if (msg.includes("missing")) return L("errMissing");
    return L("errorGeneric");
  };
  const rc = (path: string) => "room-center/" + path;
  async function act(fn: () => Promise<void>, okKey = "saved") {
    setBusy(true); setError(""); setFlash("");
    try { await fn(); setFlash(L(okKey)); }
    catch (e) { setError(mapError(e)); }
    finally { setBusy(false); }
  }
  const textInput = (value: string, onChange: (v: string) => void, extra: AnyMap = {}) =>
    el("input", { ...extra, value: value ?? "", onChange: (e: { target: HTMLInputElement }) => onChange(e.target.value) });
  const textArea = (value: string, onChange: (v: string) => void, extra: AnyMap = {}) =>
    el("textarea", { ...extra, value: value ?? "", rows: 3, onChange: (e: { target: HTMLTextAreaElement }) => onChange(e.target.value) });
  const select = (value: string, onChange: (v: string) => void, options: string[], labels?: (o: string) => string) =>
    el("select", { value: value ?? "", onChange: (e: { target: HTMLSelectElement }) => onChange(e.target.value) },
      options.map((o) => el("option", { key: o, value: o }, labels ? labels(o) : o)));
  const check = (value: boolean, onChange: (v: boolean) => void) =>
    el("input", { type: "checkbox", checked: !!value, onChange: (e: { target: HTMLInputElement }) => onChange(e.target.checked) });
  const field = (label: string, node: any, key: string) => el("label", { key, className: "coach-field" }, el("span", null, label), node);
  const dateFmt = (ts: number) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(ts)); } catch { return new Date(ts).toISOString(); } };
  const dayFmt = (d: string) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(d + "T00:00:00Z")); } catch { return d; } };
  const roleLabel = (r: string) => r === "owner" ? L("roleOwner") : r === "coach" ? L("roleCoach") : r === "assistant" ? L("roleAssistant") : L("roleAthlete");
  const youtubeIdOf = (value: string): string | null => {
    const raw = (value ?? "").trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
    try {
      const parsed = new URL(raw);
      if (!["http:", "https:"].includes(parsed.protocol)) return null;
      const host = parsed.hostname.toLowerCase();
      const parts = parsed.pathname.split("/").filter(Boolean);
      let candidate: string | null = null;
      if (host === "youtu.be" || host === "www.youtu.be") candidate = parts[0] ?? null;
      else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"].includes(host)) {
        if (parts[0] === "watch") candidate = parsed.searchParams.get("v");
        else if (["shorts", "embed", "live", "v"].includes(parts[0])) candidate = parts[1] ?? null;
      }
      return candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
    } catch { return null; }
  };
  const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
  const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const videoPlayer = (id: string, title: string) => el("iframe", {
    src: youtubeEmbed(id), title, className: "room-video-frame", loading: "lazy",
    allowFullScreen: true, referrerPolicy: "strict-origin-when-cross-origin",
    allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share",
  });
  const inviteLinkOf = (code: string) => window.location.origin + "/room?invite=" + code;
  const copyText = (value: string) => act(async () => {
    await navigator.clipboard.writeText(value);
  }, "copied");

  function readPhoto(file: File | undefined, apply: (dataUrl: string | null) => void) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 262144) {
      setError(L("errInvalid"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => apply(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  }
  const fileInput = (apply: (dataUrl: string | null) => void) =>
    el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (e: { target: HTMLInputElement }) => readPhoto(e.target.files?.[0], apply) });

  async function loadMe() {
    try {
      const data = await api("me") as AnyMap;
      const account = data.account ?? data;
      setRole(account.role ?? null);
    } catch { setRole(null); }
  }
  async function loadRooms(keepSelection = true) {
    const data = await api(rc("rooms")) as AnyMap;
    const list = data.rooms ?? [];
    setRooms(list);
    if (!keepSelection || !list.some((r: AnyMap) => r.id === selectedId)) {
      const own = list.find((r: AnyMap) => r.owned === 1 || r.owned === true);
      setSelectedId((own ?? list[0])?.id ?? "");
    }
  }
  async function loadDetail(id: string) {
    if (!id) { setDetail(null); return; }
    const data = await api(rc(`rooms/${id}`)) as AnyMap;
    setDetail(data.room ?? null);
    setCounts(data.counts ?? null);
    if (data.legacyInvite) setLegacyInvite(data.legacyInvite);
    else setLegacyInvite(null);
    const r = data.room ?? {};
    setSettingsForm({
      title: r.title ?? "", description: r.description ?? "", slug: r.slug ?? "", accessMode: r.accessMode ?? "private",
      accent: r.accent ?? "orange", direction: r.direction ?? "", level: r.level ?? "", rules: r.rules ?? "",
      welcomeMessage: r.welcomeMessage ?? "", contacts: r.contacts ?? "", admissionPaused: !!r.admissionPaused,
      logoData: r.logoData ?? null, coverData: r.coverData ?? null,
    });
  }
  async function loadMembers(id: string) {
    const data = await api(rc(`rooms/${id}/members`)) as AnyMap;
    setMembers(data.members ?? []);
    setBlocked(data.blocked ?? []);
    setHistory(data.history ?? []);
  }
  async function loadRequests(id: string) {
    try {
      const data = await api(rc(`rooms/${id}/requests?status=pending`)) as AnyMap;
      setRequests(data.requests ?? []);
    } catch { setRequests([]); }
  }
  async function loadFeed(id: string) {
    const data = await api(rc(`rooms/${id}/feed`)) as AnyMap;
    setPosts(data.posts ?? []);
  }
  async function loadMaterials(id: string) {
    const q = matQuery.trim() ? "&q=" + encodeURIComponent(matQuery.trim()) : "";
    const arch = showArchivedMats ? "&archived=1" : "";
    const data = await api(rc(`rooms/${id}/materials?${q}${arch}`)) as AnyMap;
    setMaterials(data.materials ?? []);
  }
  async function loadVideos(id: string) {
    const params: string[] = [];
    if (videoQuery.trim()) params.push("q=" + encodeURIComponent(videoQuery.trim()));
    if (videoCategory) params.push("category=" + encodeURIComponent(videoCategory));
    const data = await api(rc(`rooms/${id}/videos${params.length ? "?" + params.join("&") : ""}`)) as AnyMap;
    setVideos(data.videos ?? []);
  }
  async function loadCalendar(id: string) {
    const data = await api(rc(`rooms/${id}/calendar?from=${calFrom}&to=${calTo}`)) as AnyMap;
    setCalendar(data.items ?? null);
  }
  async function loadInvites(id: string) {
    try {
      const data = await api(rc(`rooms/${id}/invites`)) as AnyMap;
      setInvites(data.invites ?? []);
      if (data.legacyInvite) setLegacyInvite(data.legacyInvite);
    } catch { setInvites([]); }
  }
  async function loadPrograms() {
    try { setPrograms(((await api("coach/programs")) as AnyMap).programs ?? []); } catch { setPrograms([]); }
  }
  async function loadTrainings(id: string) {
    if (role === "coach") {
      const data = await api("coach/assignments?limit=100") as AnyMap;
      setTrainings((data.assignments ?? []).filter((a: AnyMap) => a.roomId === id));
    } else {
      const data = await api("coach/assignments/mine?limit=50") as AnyMap;
      const list = data.assignments ?? [];
      const detailed: AnyMap[] = [];
      for (const a of list.slice(0, 30)) {
        try {
          const d = (await api(`coach/assignments/${a.id}`)) as AnyMap;
          if ((d.assignment?.roomId ?? d.assignment?.room_id) === id) detailed.push(d.assignment);
        } catch { /* skip */ }
      }
      setTrainings(detailed);
    }
  }
  async function loadAchievements(id: string) {
    setAchievements((await api(rc(`rooms/${id}/achievements`))) as AnyMap);
  }
  async function loadAudit(id: string) {
    try { setAudit(((await api(rc(`rooms/${id}/audit`))) as AnyMap).audit ?? []); } catch { setAudit([]); }
  }
  async function loadPresentation(code: string) {
    try {
      const data = await api(rc(`public/token/${code}`)) as AnyMap;
      setPresentation(data.room ?? null);
    } catch { setPresentation(null); }
  }
  async function joinWithCode(code: string) {
    await act(async () => {
      const res = await api(rc("join"), "POST", { code }) as AnyMap;
      if (res.status === "pending") setFlash(L("pendingSent"));
      else if (res.alreadyMember) setFlash(L("alreadyMember"));
      else setFlash(L("joined"));
      try { window.sessionStorage.removeItem("ironRoomInvite"); } catch { /* ignore */ }
      setInviteCode("");
      setPresentation(null);
      try { window.history.replaceState(null, "", window.location.pathname); } catch { /* ignore */ }
      await loadRooms(false);
      if (res.roomId) setSelectedId(res.roomId);
    });
  }

  useEffect(() => {
    if (inviteCode) void loadPresentation(inviteCode);
  }, [inviteCode]);
  useEffect(() => {
    if (!accountId) return;
    void loadMe();
    void loadRooms(false);
  }, [accountId]);
  useEffect(() => {
    if (!accountId || !selectedId) return;
    void loadDetail(selectedId);
    void loadMembers(selectedId);
    void loadRequests(selectedId);
    void loadFeed(selectedId);
    void loadMaterials(selectedId);
    void loadVideos(selectedId);
    void loadCalendar(selectedId);
    void loadAchievements(selectedId);
    void loadInvites(selectedId);
    if (role === "coach") void loadPrograms();
    void loadTrainings(selectedId);
    if (detail?.myRole === "owner") void loadAudit(selectedId);
  }, [accountId, selectedId, role]);
  useEffect(() => {
    if (selectedId && accountId) {
      void loadMaterials(selectedId);
    }
  }, [matQuery, showArchivedMats]);
  useEffect(() => {
    if (selectedId && accountId) void loadVideos(selectedId);
  }, [videoQuery, videoCategory]);
  useEffect(() => {
    if (selectedId && accountId) void loadCalendar(selectedId);
  }, [calFrom, calTo]);
  useEffect(() => {
    if (!accountId || !selectedId || !detail) return;
    if (tab === "overview") void loadDetail(selectedId);
    else if (tab === "members") { void loadMembers(selectedId); void loadRequests(selectedId); }
    else if (tab === "feed") void loadFeed(selectedId);
    else if (tab === "materials") void loadMaterials(selectedId);
    else if (tab === "videos") void loadVideos(selectedId);
    else if (tab === "calendar" || tab === "competitions") void loadCalendar(selectedId);
    else if (tab === "trainings") void loadTrainings(selectedId);
    else if (tab === "achievements") void loadAchievements(selectedId);
    else if (tab === "programs") { if (role === "coach") void loadPrograms(); }
    else if (tab === "manage") { void loadInvites(selectedId); if (detail.myRole === "owner") void loadAudit(selectedId); }
  }, [tab]);

  const roomRole = detail?.myRole ?? "";
  const isOwner = roomRole === "owner";
  const isRoomCoach = roomRole === "coach";
  const isManager = ["owner", "coach", "assistant"].includes(roomRole);
  const canPublishVideo = isOwner || isRoomCoach;
  const canInvite = isOwner || isRoomCoach;
  const selectedRoom = rooms.find((r) => r.id === selectedId);

  function presentationView() {
    if (!presentation) return null;
    return el("section", { className: "coach-detail room-presentation", key: "presentation" },
      presentation.coverData ? el("img", { className: "room-cover", src: presentation.coverData, alt: "" }) : null,
      el("h3", null, L("invitePresentation") + ": " + (presentation.title ?? "")),
      presentation.description ? el("p", null, presentation.description) : null,
      el("p", { className: "coach-meta" }, `${L("ownerWord")}: ${presentation.ownerName ?? ""} · ${L("membersCount")}: ${presentation.membersCount ?? 0}`),
      presentation.rules ? el("p", null, `${L("roomRulesWord")}: ${presentation.rules}`) : null,
      presentation.welcomeMessage ? el("p", null, presentation.welcomeMessage) : null,
      accountId
        ? el("div", { className: "coach-actions" },
            el("button", { className: "button primary", disabled: busy, onClick: () => void joinWithCode(inviteCode) }, L("confirmJoin")),
            el("button", { className: "button secondary", onClick: () => { setInviteCode(""); setPresentation(null); try { window.sessionStorage.removeItem("ironRoomInvite"); } catch { /* ignore */ } } }, L("dismiss")),
          )
        : el("button", { className: "button primary", onClick: () => onLogin?.() }, L("login")),
    );
  }

  if (!accountId) {
    return el("section", { className: "room-cabinet coach-cabinet" },
      el("h2", null, L("title")),
      el("p", null, L("slogan")),
      presentationView(),
      el("p", null, L("loginNeeded")),
      el("button", { className: "button primary", onClick: () => onLogin?.() }, L("login")),
    );
  }
  if (!role) return el("section", { className: "room-cabinet coach-cabinet" }, el("p", null, L("loading")));

  function statusLine() {
    return el("div", { key: "status" },
      error ? el("p", { className: "coach-error", role: "alert" }, error) : null,
      flash ? el("p", { className: "coach-flash", role: "status" }, flash) : null,
    );
  }

  function roomsView() {
    return el("div", { key: "rooms" },
      el("h3", null, L("tabRooms")),
      rooms.length ? el("div", { className: "coach-cards" }, rooms.map((r: AnyMap) =>
        el("article", { key: r.id, className: "coach-card" + (r.id === selectedId ? " room-selected" : "") },
          r.archived === 1 || r.archived === true ? el("span", { className: "coach-meta" }, L("archivedBadge")) : null,
          el("h4", null, r.title ?? ""),
          el("p", { className: "coach-meta" }, `${r.direction ?? ""} ${r.level ?? ""}`.trim()),
          el("p", { className: "coach-meta" }, `${L("membersWord")}: ${r.membersCount ?? 0} · ${L("accessMode")}: ${r.accessMode ?? "private"}`),
          el("button", { className: "button secondary", onClick: () => { setSelectedId(r.id); setTab("overview"); } }, L("tabOverview")),
        ),
      )) : el("p", { className: "coach-empty" }, L("noRooms")),
      role === "coach" ? el("div", { className: "coach-form" },
        el("h4", null, L("createRoom")),
        field(L("roomTitle"), textInput(roomForm.title, (v) => setRoomForm((p: AnyMap) => ({ ...p, title: v }))), "rt"),
        field(L("description"), textArea(roomForm.description, (v) => setRoomForm((p: AnyMap) => ({ ...p, description: v }))), "rd"),
        field(L("direction"), textInput(roomForm.direction, (v) => setRoomForm((p: AnyMap) => ({ ...p, direction: v }))), "rdir"),
        field(L("levelWord"), textInput(roomForm.level, (v) => setRoomForm((p: AnyMap) => ({ ...p, level: v }))), "rlvl"),
        field(L("slugWord"), textInput(roomForm.slug, (v) => setRoomForm((p: AnyMap) => ({ ...p, slug: v }))), "rslug"),
        field(L("accessMode"), select(roomForm.accessMode, (v) => setRoomForm((p: AnyMap) => ({ ...p, accessMode: v })),
          ["private", "approval", "discoverable"], (o) => o === "private" ? L("modePrivate") : o === "approval" ? L("modeApproval") : L("modeDiscoverable")), "rmode"),
        field(L("accent"), select(roomForm.accent, (v) => setRoomForm((p: AnyMap) => ({ ...p, accent: v })), ["orange", "green", "blue"]), "racc"),
        field(L("rules"), textArea(roomForm.rules, (v) => setRoomForm((p: AnyMap) => ({ ...p, rules: v }))), "rrules"),
        field(L("welcome"), textArea(roomForm.welcomeMessage, (v) => setRoomForm((p: AnyMap) => ({ ...p, welcomeMessage: v }))), "rwel"),
        field(L("contacts"), textInput(roomForm.contacts, (v) => setRoomForm((p: AnyMap) => ({ ...p, contacts: v }))), "rcon"),
        field(L("logo"), fileInput((d) => setRoomForm((p: AnyMap) => ({ ...p, logoData: d }))), "rlogo"),
        field(L("cover"), fileInput((d) => setRoomForm((p: AnyMap) => ({ ...p, coverData: d }))), "rcov"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          const payload: AnyMap = { ...roomForm };
          if (!payload.slug) delete payload.slug;
          if (!payload.logoData) delete payload.logoData;
          if (!payload.coverData) delete payload.coverData;
          const created = await api(rc("rooms"), "POST", payload) as AnyMap;
          setRoomForm({ title: "", description: "", direction: "", level: "", slug: "", accessMode: "private", accent: "orange", rules: "", welcomeMessage: "", contacts: "", logoData: null, coverData: null });
          await loadRooms(false);
          if (created.room?.id) setSelectedId(created.room.id);
        }) }, L("createRoom")),
      ) : null,
      el("div", { className: "coach-form" },
        el("h4", null, L("joinByCode")),
        field(L("inviteCode"), textInput(joinCode, setJoinCode), "jc"),
        el("button", { className: "button secondary", disabled: busy, onClick: () => void joinWithCode(joinCode.trim()) }, L("join")),
      ),
      el("div", { className: "coach-form" },
        el("h4", null, L("discover")),
        field(L("search"), textInput(discoverQuery, setDiscoverQuery), "dq"),
        el("button", { className: "button secondary", onClick: () => act(async () => {
          const data = await api(rc(`discover?q=${encodeURIComponent(discoverQuery.trim())}`)) as AnyMap;
          setDiscovered(data.rooms ?? []);
        }) }, L("search")),
        discovered.length ? el("ul", { className: "coach-list" }, discovered.map((r: AnyMap) =>
          el("li", { key: r.id }, `${r.title ?? ""} — ${r.ownerName ?? ""} `,
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${r.id}/request`), "POST", { note: "" });
              setFlash(L("pendingSent"));
            }) }, L("requestJoin")),
          ))) : null,
      ),
    );
  }

  function overviewView() {
    if (!detail) return el("p", { className: "coach-empty", key: "overview" }, L("noData"));
    const roomLink = detail.slug ? window.location.origin + "/room?slug=" + detail.slug : "";
    return el("div", { key: "overview" },
      detail.coverData ? el("img", { className: "room-cover", src: detail.coverData, alt: "" }) : null,
      el("div", { className: "coach-detail-head" },
        detail.logoData ? el("img", { className: "room-logo", src: detail.logoData, alt: "" }) : null,
        el("h3", null, detail.title ?? ""),
        detail.archived ? el("span", { className: "coach-meta" }, L("archivedBadge")) : null,
      ),
      el("p", null, detail.description ?? ""),
      el("p", { className: "coach-meta" }, `${L("ownerWord")}: ${detail.ownerName ?? ""}${detail.ownerSpecialty ? " · " + detail.ownerSpecialty : ""}`),
      el("p", { className: "coach-meta" }, `${L("myRole")}: ${roleLabel(roomRole)} · ${L("direction")}: ${detail.direction ?? ""} · ${L("levelWord")}: ${detail.level ?? ""}`),
      el("p", { className: "coach-meta" }, `${L("accessMode")}: ${detail.accessMode ?? ""} · slug: ${detail.slug ?? ""}`),
      counts ? el("div", { className: "coach-grid" },
        el("div", { key: "c1", className: "coach-stat" }, el("span", null, L("membersCount")), el("strong", null, String(counts.members ?? 0))),
        el("div", { key: "c2", className: "coach-stat" }, el("span", null, L("materialsWord")), el("strong", null, String(counts.materials ?? 0))),
        el("div", { key: "c3", className: "coach-stat" }, el("span", null, L("upcoming")), el("strong", null, String(counts.upcomingSessions ?? 0))),
        el("div", { key: "c4", className: "coach-stat" }, el("span", null, L("completedWord")), el("strong", null, String(counts.completedAssignments ?? 0))),
      ) : null,
      detail.rules ? el("p", null, `${L("roomRulesWord")}: ${detail.rules}`) : null,
      detail.welcomeMessage ? el("p", null, detail.welcomeMessage) : null,
      detail.contacts ? el("p", { className: "coach-meta" }, `${L("contacts")}: ${detail.contacts}`) : null,
      roomLink ? el("div", { className: "coach-actions" },
        el("span", { className: "coach-meta" }, `${L("personalLink")}: ${roomLink}`),
        el("button", { className: "button secondary", onClick: () => void copyText(roomLink) }, L("copy")),
      ) : null,
      legacyInvite ? el("div", { className: "coach-actions" },
        el("span", { className: "coach-meta" }, `${L("legacyInvite")}: ${inviteLinkOf(legacyInvite)}`),
        el("button", { className: "button secondary", onClick: () => void copyText(inviteLinkOf(legacyInvite)) }, L("copy")),
        el("img", { className: "room-qr", src: qrSvgDataUri(inviteLinkOf(legacyInvite)), alt: "QR" }),
      ) : null,
      !isOwner ? el("div", { className: "coach-actions" },
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
          await api(rc(`rooms/${selectedId}/leave`), "POST", {});
          await loadRooms(false);
        }) }, L("leaveRoom")),
      ) : null,
    );
  }

  function membersView() {
    return el("div", { key: "members" },
      el("h3", null, L("tabMembers")),
      requests.length && isManager ? el("section", null,
        el("h4", null, L("requests")),
        el("ul", { className: "coach-list" }, requests.map((r: AnyMap) =>
          el("li", { key: r.id }, `${r.name ?? ""} `,
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/requests/${r.id}/decide`), "POST", { accept: true });
              await loadRequests(selectedId); await loadMembers(selectedId); await loadDetail(selectedId);
            }) }, L("accept")),
            " ",
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/requests/${r.id}/decide`), "POST", { accept: false });
              await loadRequests(selectedId);
            }) }, L("reject")),
          )))) : null,
      members.length ? el("table", { className: "coach-table" },
        el("thead", null, el("tr", null,
          el("th", null, L("roomTitle")), el("th", null, L("myRole")), el("th", null, L("joinedAt")),
          el("th", null, L("training30")), el("th", null, L("bodyLatest")), isManager ? el("th", null, "") : null,
        )),
        el("tbody", null, members.map((m: AnyMap) =>
          el("tr", { key: m.id },
            el("td", null, m.name ?? ""),
            el("td", null, isManager
              ? el("span", null,
                  select(roleDrafts[m.id] ?? m.roomRole ?? "athlete", (v) => setRoleDrafts((p) => ({ ...p, [m.id]: v })), ["athlete", "assistant", "coach"]),
                  isOwner ? el("button", { className: "button secondary", onClick: () => act(async () => {
                    await api(rc(`rooms/${selectedId}/members/${m.id}/role`), "POST", { role: roleDrafts[m.id] ?? m.roomRole });
                    await loadMembers(selectedId);
                  }) }, L("save")) : null,
                )
              : roleLabel(m.roomRole ?? "athlete")),
            el("td", null, m.joinedAt ? dateFmt(m.joinedAt) : ""),
            el("td", null, m.training30 ? `${m.training30.sessions ?? 0} · ${m.training30.minutes ?? 0}` : "—"),
            el("td", null, m.bodyLatest ? `${L("weight")}: ${m.bodyLatest.weightG ?? "—"} · ${L("waist")}: ${m.bodyLatest.waistMm ?? "—"}` : "—"),
            isManager ? el("td", null,
              m.roomRole !== "owner" ? el("span", null,
                el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
                  await api(rc(`rooms/${selectedId}/members/${m.id}/block`), "POST", { reason: blockReason });
                  await loadMembers(selectedId);
                }) }, L("block")),
                " ",
                el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
                  await api(rc(`rooms/${selectedId}/members/${m.id}/remove`), "POST", {});
                  await loadMembers(selectedId);
                }) }, L("removeMember")),
              ) : null,
            ) : null,
          ),
        )),
      ) : el("p", { className: "coach-empty" }, L("noData")),
      isManager ? el("div", { className: "coach-form" },
        field(L("reason"), textInput(blockReason, setBlockReason), "br"),
      ) : null,
      isManager && blocked.length ? el("section", null,
        el("h4", null, L("blockedList")),
        el("ul", { className: "coach-list" }, blocked.map((b: AnyMap) =>
          el("li", { key: b.userId }, `${b.name ?? ""}${b.reason ? " — " + b.reason : ""} `,
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/members/${b.userId}/unblock`), "POST", {});
              await loadMembers(selectedId);
            }) }, L("unblock")),
          )))) : null,
      isManager && history.length ? el("section", null,
        el("h4", null, L("historyWord")),
        el("ul", { className: "coach-list" }, history.map((h: AnyMap, i: number) =>
          el("li", { key: String(i) }, `${h.name ?? ""} — ${roleLabel(h.role ?? "athlete")} — ${h.status ?? ""}`))),
      ) : null,
    );
  }

  function feedView() {
    return el("div", { key: "feed" },
      el("h3", null, L("tabFeed")),
      el("div", { className: "coach-form" },
        field(L("feedPost"), textArea(postBody, setPostBody), "pb"),
        field(L("photo"), fileInput(setPostPhoto), "pp"),
        isManager ? el("label", { className: "coach-check" }, check(postAnnounce, setPostAnnounce), L("announce")) : null,
        el("button", { className: "button primary", disabled: busy || !postBody.trim(), onClick: () => act(async () => {
          await api(rc(`rooms/${selectedId}/feed`), "POST", { body: postBody.trim(), announce: postAnnounce, photoData: postPhoto ?? undefined });
          setPostBody(""); setPostAnnounce(false); setPostPhoto(null);
          await loadFeed(selectedId);
        }) }, L("post")),
      ),
      posts.length ? el("div", { className: "coach-cards" }, posts.map((p: AnyMap) => {
        const mine = p.authorId === accountId || (detail?.ownerId === accountId);
        const own = p.authorId === accountId;
        const editing = editDrafts[p.id] !== undefined;
        return el("article", { key: p.id, className: "coach-card" },
          p.pinned === 1 ? el("span", { className: "coach-meta" }, L("pinnedBadge")) : null,
          el("p", { className: "coach-meta" }, `${p.author ?? ""} · ${p.createdAt ? dateFmt(p.createdAt) : ""}`),
          p.photoData ? el("img", { className: "room-photo", src: p.photoData, alt: "" }) : null,
          editing
            ? el("span", null, textArea(editDrafts[p.id], (v) => setEditDrafts((pr) => ({ ...pr, [p.id]: v }))))
            : el("p", null, p.body ?? ""),
          el("div", { className: "coach-actions" },
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              if (p.reacted) await api(`community/posts/${p.id}/reaction`, "DELETE");
              else await api(`community/posts/${p.id}/reaction`, "PUT");
              await loadFeed(selectedId);
            }) }, `${L("like")} (${p.reactions ?? 0})`),
            el("button", { className: "button secondary", onClick: () => act(async () => {
              if (openPost === p.id) { setOpenPost(""); return; }
              const data = await api(`community/posts/${p.id}/comments`) as AnyMap;
              setPostComments((pr) => ({ ...pr, [p.id]: data.comments ?? [] }));
              setOpenPost(p.id);
            }) }, `${L("comments")} (${p.comments ?? 0})`),
            own && !editing ? el("button", { className: "button secondary", onClick: () => setEditDrafts((pr) => ({ ...pr, [p.id]: p.body ?? "" })) }, L("edit")) : null,
            editing ? el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/feed/${p.id}`), "PUT", { body: (editDrafts[p.id] ?? "").trim() });
              setEditDrafts((pr) => { const n = { ...pr }; delete n[p.id]; return n; });
              await loadFeed(selectedId);
            }) }, L("save")) : null,
            isManager ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/feed/${p.id}/pin`), "POST", { pinned: p.pinned !== 1 });
              await loadFeed(selectedId);
            }) }, p.pinned === 1 ? L("unpin") : L("pin")) : null,
            mine ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/feed/${p.id}`), "DELETE");
              await loadFeed(selectedId);
            }) }, own ? L("delete") : L("hide")) : null,
          ),
          openPost === p.id ? el("div", null,
            el("ul", { className: "coach-list" }, (postComments[p.id] ?? []).map((c: AnyMap) =>
              el("li", { key: c.id }, `${c.author ?? ""}: ${c.body ?? ""} `,
                (c.owned || isManager) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
                  await api(rc(`rooms/${selectedId}/feed/${p.id}/comments/${c.id}`), "DELETE");
                  const data = await api(`community/posts/${p.id}/comments`) as AnyMap;
                  setPostComments((pr) => ({ ...pr, [p.id]: data.comments ?? [] }));
                  await loadFeed(selectedId);
                }) }, L("delete")) : null,
              ))) ,
            el("span", { className: "coach-actions" },
              textInput(commentDrafts[p.id] ?? "", (v) => setCommentDrafts((pr) => ({ ...pr, [p.id]: v }))),
              el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
                await api(`community/posts/${p.id}/comments`, "POST", { body: (commentDrafts[p.id] ?? "").trim() });
                setCommentDrafts((pr) => ({ ...pr, [p.id]: "" }));
                const data = await api(`community/posts/${p.id}/comments`) as AnyMap;
                setPostComments((pr) => ({ ...pr, [p.id]: data.comments ?? [] }));
                await loadFeed(selectedId);
              }) }, L("addComment")),
            ),
          ) : null,
        );
      })) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function trainingsView() {
    const completeForm = (a: AnyMap) => {
      const f = completeForms[a.id] ?? { minutes: "60", rpe: "7", difficulty: "5", note: "" };
      const set = (patch: AnyMap) => setCompleteForms((p) => ({ ...p, [a.id]: { ...f, ...patch } }));
      return el("span", { className: "coach-actions" },
        field(L("actualMinutes"), textInput(f.minutes, (v) => set({ minutes: v })), "cm" + a.id),
        field(L("rpeWord"), textInput(f.rpe, (v) => set({ rpe: v })), "cr" + a.id),
        field(L("difficultyWord"), textInput(f.difficulty, (v) => set({ difficulty: v })), "cd" + a.id),
        field(L("noteWord"), textInput(f.note, (v) => set({ note: v })), "cn" + a.id),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api(`coach/assignments/${a.id}/complete`, "POST", {
            minutes: Number(f.minutes), rpe: Number(f.rpe), difficulty: Number(f.difficulty), note: f.note,
          });
          await loadTrainings(selectedId);
          await loadDetail(selectedId);
        }) }, L("complete")),
      );
    };
    return el("div", { key: "trainings" },
      el("h3", null, L("tabTrainings")),
      el("p", { className: "coach-meta" }, L("trainingsNote")),
      el("div", { className: "coach-actions" },
        el("a", { className: "button secondary", href: "/athlete", onClick: go("/athlete") }, L("openAthlete")),
        el("a", { className: "button secondary", href: "/zero", onClick: go("/zero") }, L("openZero")),
        el("a", { className: "button secondary", href: "/coach", onClick: go("/coach") }, L("openCoach")),
      ),
      trainings.length ? el("ul", { className: "coach-list" }, trainings.map((a: AnyMap) =>
        el("li", { key: a.id },
          el("strong", null, `${a.title ?? ""} — ${a.scheduledOn ?? ""} — ${a.status ?? ""}`),
          role !== "coach" ? el("span", { className: "coach-actions" },
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(`coach/assignments/${a.id}/receive`, "POST", {});
              await loadTrainings(selectedId);
            }) }, L("receive")),
            el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(`coach/assignments/${a.id}/start`, "POST", {});
              await loadTrainings(selectedId);
            }) }, L("start")),
          ) : null,
          role !== "coach" ? completeForm(a) : null,
        ))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function programsView() {
    return el("div", { key: "programs" },
      el("h3", null, L("tabPrograms")),
      el("div", { className: "coach-actions" },
        el("a", { className: "button secondary", href: "/coach", onClick: go("/coach") }, L("openCoach")),
      ),
      role === "coach" ? el("div", { className: "coach-form" },
        field(L("chooseProgram"), select(assignForm.programId, (v) => setAssignForm((p: AnyMap) => ({ ...p, programId: v })),
          ["", ...programs.map((p: AnyMap) => p.id)], (o) => o === "" ? "—" : (programs.find((p: AnyMap) => p.id === o)?.title ?? o)), "ap"),
        field(L("scheduledOn"), textInput(assignForm.scheduledOn, (v) => setAssignForm((p: AnyMap) => ({ ...p, scheduledOn: v })), { type: "date" }), "ao"),
        field(L("instructions"), textArea(assignForm.instructions, (v) => setAssignForm((p: AnyMap) => ({ ...p, instructions: v }))), "ai"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api("coach/assignments", "POST", {
            programId: assignForm.programId, roomId: selectedId, scheduledOn: assignForm.scheduledOn, instructions: assignForm.instructions,
          });
          await loadTrainings(selectedId);
        }) }, L("assignToRoom")),
      ) : null,
      programs.length && role === "coach" ? el("ul", { className: "coach-list" }, programs.map((p: AnyMap) =>
        el("li", { key: p.id }, `${p.title ?? ""} — ${p.kind ?? ""} — ${p.status ?? ""}`))) : null,
    );
  }

  function calendarView() {
    const items = calendar ?? { sessions: [], events: [], assignments: [], arena: [], eco: [] };
    return el("div", { key: "calendar" },
      el("h3", null, L("tabCalendar")),
      el("div", { className: "coach-row" },
        field(L("fromDate"), textInput(calFrom, setCalFrom, { type: "date" }), "cf"),
        field(L("toDate"), textInput(calTo, setCalTo, { type: "date" }), "ct"),
      ),
      isManager ? el("div", { className: "coach-form" },
        el("h4", null, L("createSession")),
        field(L("sessionTitle"), textInput(sessionForm.title, (v) => setSessionForm((p: AnyMap) => ({ ...p, title: v }))), "st"),
        field(L("startsAt"), textInput(sessionForm.startsAt, (v) => setSessionForm((p: AnyMap) => ({ ...p, startsAt: v })), { type: "datetime-local" }), "ss"),
        field(L("durationMin"), textInput(sessionForm.durationMinutes, (v) => setSessionForm((p: AnyMap) => ({ ...p, durationMinutes: v }))), "sd"),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api(rc(`rooms/${selectedId}/sessions`), "POST", {
            title: sessionForm.title, startsAt: new Date(sessionForm.startsAt).getTime(), durationMinutes: Number(sessionForm.durationMinutes),
          });
          setSessionForm({ title: "", startsAt: "", durationMinutes: "60" });
          await loadCalendar(selectedId);
          await loadDetail(selectedId);
        }) }, L("createSession")),
      ) : null,
      el("h4", null, L("sessionsList")),
      (items.sessions ?? []).length ? el("ul", { className: "coach-list" }, (items.sessions ?? []).map((s: AnyMap) =>
        el("li", { key: s.id }, `${s.title ?? ""} — ${s.startsAt ? dateFmt(s.startsAt) : ""}${s.cancelledAt ? " (" + L("cancelled") + ")" : ""} `,
          isManager && !s.cancelledAt ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(rc(`rooms/${selectedId}/sessions/${s.id}/cancel`), "POST", {});
            await loadCalendar(selectedId);
          }) }, L("cancelSession")) : null,
        ))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h4", null, L("coachEvents")),
      (items.events ?? []).length ? el("ul", { className: "coach-list" }, (items.events ?? []).map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title ?? ""} — ${e.startsAt ? dateFmt(e.startsAt) : ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h4", null, L("tabTrainings")),
      (items.assignments ?? []).length ? el("ul", { className: "coach-list" }, (items.assignments ?? []).map((a: AnyMap) =>
        el("li", { key: a.id }, `${a.title ?? ""} — ${a.scheduledOn ? dayFmt(a.scheduledOn) : ""} — ${a.status ?? ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h4", null, L("arenaList")),
      (items.arena ?? []).length ? el("ul", { className: "coach-list" }, (items.arena ?? []).map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title ?? ""} — ${e.startsOn ?? ""}…${e.endsOn ?? ""} — ${e.status ?? ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h4", null, L("ecoList")),
      (items.eco ?? []).length ? el("ul", { className: "coach-list" }, (items.eco ?? []).map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title ?? ""} — ${e.eventDay ?? ""} — ${e.status ?? ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function materialsView() {
    const kindLabel = (k: string) => L("kind" + k.charAt(0).toUpperCase() + k.slice(1));
    const exerciseOptions = ["", ...ZERO_EXERCISES.map((e: AnyMap) => e.id)];
    return el("div", { key: "materials" },
      el("h3", null, L("tabMaterials")),
      el("div", { className: "coach-row" },
        field(L("search"), textInput(matQuery, setMatQuery), "mq"),
        isManager ? el("label", { className: "coach-check" }, check(showArchivedMats, setShowArchivedMats), L("showArchived")) : null,
      ),
      isManager ? el("div", { className: "coach-form" },
        el("h4", null, editingMaterial ? L("edit") : L("createMaterial")),
        field(L("matKind"), select(matForm.kind, (v) => setMatForm((p: AnyMap) => ({ ...p, kind: v })),
          ["guide", "instruction", "exercise", "complex", "recovery", "photo", "link", "program", "tip"], kindLabel), "mk"),
        field(L("matTitle"), textInput(matForm.title, (v) => setMatForm((p: AnyMap) => ({ ...p, title: v }))), "mt"),
        field(L("matBody"), textArea(matForm.body, (v) => setMatForm((p: AnyMap) => ({ ...p, body: v }))), "mb"),
        field(L("matCategory"), textInput(matForm.category, (v) => setMatForm((p: AnyMap) => ({ ...p, category: v }))), "mc"),
        field(L("matUrl"), textInput(matForm.url, (v) => setMatForm((p: AnyMap) => ({ ...p, url: v }))), "mu"),
        field(L("matExercise"), select(matForm.exerciseId, (v) => setMatForm((p: AnyMap) => ({ ...p, exerciseId: v })),
          exerciseOptions, (o) => o === "" ? "—" : (ZERO_EXERCISES.find((e: AnyMap) => e.id === o)?.name?.[li] ?? o)), "me"),
        role === "coach" ? field(L("matProgram"), select(matForm.programId, (v) => setMatForm((p: AnyMap) => ({ ...p, programId: v })),
          ["", ...programs.map((p: AnyMap) => p.id)], (o) => o === "" ? "—" : (programs.find((p: AnyMap) => p.id === o)?.title ?? o)), "mp") : null,
        field(L("photo"), fileInput((d) => setMatForm((p: AnyMap) => ({ ...p, photoData: d }))), "mph"),
        el("label", { className: "coach-check" }, check(matForm.pinned, (v) => setMatForm((p: AnyMap) => ({ ...p, pinned: v }))), L("matPinned")),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          const payload: AnyMap = { ...matForm };
          if (!payload.exerciseId) delete payload.exerciseId;
          if (!payload.programId) delete payload.programId;
          if (!payload.photoData) delete payload.photoData;
          if (editingMaterial) {
            await api(rc(`rooms/${selectedId}/materials/${editingMaterial}`), "PUT", payload);
          } else {
            await api(rc(`rooms/${selectedId}/materials`), "POST", payload);
          }
          setMatForm({ kind: "guide", title: "", body: "", category: "", url: "", exerciseId: "", programId: "", pinned: false, photoData: null });
          setEditingMaterial("");
          await loadMaterials(selectedId);
        }) }, editingMaterial ? L("save") : L("createMaterial")),
      ) : null,
      materials.length ? el("div", { className: "coach-cards" }, materials.map((m: AnyMap) => {
        const mine = m.authorId === accountId;
        const archived = !!m.archivedAt;
        return el("article", { key: m.id, className: "coach-card" },
          m.pinned === 1 ? el("span", { className: "coach-meta" }, L("pinnedBadge")) : null,
          archived ? el("span", { className: "coach-meta" }, L("archivedBadge")) : null,
          el("h4", null, m.title ?? ""),
          el("p", { className: "coach-meta" }, `${kindLabel(m.kind ?? "guide")} · ${m.category ?? ""} · ${m.authorName ?? ""}`),
          m.photoData ? el("img", { className: "room-photo", src: m.photoData, alt: "" }) : null,
          m.body ? el("p", null, m.body) : null,
          m.url ? el("p", null, el("a", { href: m.url, target: "_blank", rel: "noreferrer" }, m.url)) : null,
          m.exerciseId ? el("p", { className: "coach-meta" }, `${L("matExercise")}: ${ZERO_EXERCISES.find((e: AnyMap) => e.id === m.exerciseId)?.name?.[li] ?? m.exerciseId}`) : null,
          el("div", { className: "coach-actions" },
            (mine || isManager) && !archived ? el("button", { className: "button secondary", onClick: () => {
              setEditingMaterial(m.id);
              setMatForm({
                kind: m.kind ?? "guide", title: m.title ?? "", body: m.body ?? "", category: m.category ?? "",
                url: m.url ?? "", exerciseId: m.exerciseId ?? "", programId: m.programId ?? "", pinned: m.pinned === 1, photoData: m.photoData ?? null,
              });
            } }, L("edit")) : null,
            (mine || isManager) ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`rooms/${selectedId}/materials/${m.id}/archive`), "POST", { archived: !archived });
              await loadMaterials(selectedId);
            }) }, archived ? L("restoreMat") : L("archiveMat")) : null,
          ),
        );
      })) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function videosView() {
    const categories = [...new Set(videos.map((v: AnyMap) => String(v.category ?? "")).filter(Boolean))];
    const durationLabel = (sec: number | null) => sec === null || sec === undefined ? "" : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    const formYoutubeId = youtubeIdOf(String(videoForm.url ?? ""));
    return el("div", { key: "videos" },
      el("h3", null, L("tabVideos")),
      el("div", { className: "coach-row" },
        field(L("search"), textInput(videoQuery, setVideoQuery), "vq"),
        field(L("matCategory"), select(videoCategory, (v) => setVideoCategory(v), ["", ...categories], (o) => o === "" ? "—" : o), "vc"),
      ),
      canPublishVideo ? el("div", { className: "coach-form" },
        el("h4", null, editingVideo ? L("edit") : L("addVideo")),
        el("p", { className: "coach-meta" }, L("videoInstruction")),
        field(L("videoUrl"), textInput(videoForm.url, (v) => { setVideoForm((p: AnyMap) => ({ ...p, url: v })); setPreviewYoutubeId(""); setPlayingPreview(false); }), "vu"),
        field(L("matTitle"), textInput(videoForm.title, (v) => setVideoForm((p: AnyMap) => ({ ...p, title: v }))), "vt"),
        field(L("description"), textArea(videoForm.description, (v) => setVideoForm((p: AnyMap) => ({ ...p, description: v }))), "vd"),
        field(L("matCategory"), textInput(videoForm.category, (v) => setVideoForm((p: AnyMap) => ({ ...p, category: v }))), "vcg"),
        field(L("videoDuration"), textInput(videoForm.durationSec, (v) => setVideoForm((p: AnyMap) => ({ ...p, durationSec: v })), { type: "number", min: 0, max: 86400, inputMode: "numeric" }), "vdu"),
        el("label", { className: "coach-check" }, check(videoForm.pinned, (v) => setVideoForm((p: AnyMap) => ({ ...p, pinned: v }))), L("matPinned")),
        el("p", { className: "coach-meta", role: "alert" }, L("videoPrivacy")),
        formYoutubeId || previewYoutubeId ? el("div", { className: "room-video-preview" },
          el("img", { className: "room-video-thumb", src: youtubeThumb(previewYoutubeId || formYoutubeId || ""), alt: videoForm.title ?? "", loading: "lazy" }),
          playingPreview ? videoPlayer(previewYoutubeId || formYoutubeId || "", videoForm.title ?? "") : el("button", { className: "button secondary", onClick: () => { setPreviewYoutubeId(formYoutubeId || previewYoutubeId); setPlayingPreview(true); } }, L("videoPreview")),
        ) : null,
        el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", disabled: busy || !formYoutubeId, onClick: () => { setPreviewYoutubeId(formYoutubeId || ""); setPlayingPreview(true); } }, L("videoPreview")),
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            const payload: AnyMap = {
              youtubeUrl: videoForm.url, title: videoForm.title, description: videoForm.description,
              category: videoForm.category, pinned: !!videoForm.pinned,
            };
            const dur = String(videoForm.durationSec ?? "").trim();
            payload.durationSec = dur === "" ? null : Number(dur);
            if (editingVideo) await api(rc(`rooms/${selectedId}/videos/${editingVideo}`), "PUT", payload);
            else await api(rc(`rooms/${selectedId}/videos`), "POST", payload);
            setVideoForm({ url: "", title: "", description: "", category: "", durationSec: "", pinned: false });
            setEditingVideo(""); setPreviewYoutubeId(""); setPlayingPreview(false);
            await loadVideos(selectedId);
          }) }, editingVideo ? L("save") : L("addVideo")),
          editingVideo ? el("button", { className: "button secondary", onClick: () => { setEditingVideo(""); setVideoForm({ url: "", title: "", description: "", category: "", durationSec: "", pinned: false }); setPreviewYoutubeId(""); setPlayingPreview(false); } }, L("dismiss")) : null,
        ),
      ) : null,
      videos.length ? el("div", { className: "coach-cards" }, videos.map((v: AnyMap) => el("article", { key: v.id, className: "coach-card" },
        v.pinned === 1 ? el("span", { className: "coach-meta" }, L("pinnedBadge")) : null,
        el("h4", null, v.title ?? ""),
        el("p", { className: "coach-meta" }, `${v.category ?? ""} · ${v.coachName ?? ""}${v.durationSec !== null && v.durationSec !== undefined ? " · " + durationLabel(v.durationSec) : ""}`),
        playingVideo === v.id
          ? videoPlayer(v.youtubeId, v.title ?? "")
          : el("button", { className: "room-video-watch", onClick: () => setPlayingVideo(v.id) },
            el("img", { className: "room-video-thumb", src: youtubeThumb(v.youtubeId), alt: v.title ?? "", loading: "lazy" }),
            el("span", null, L("videoWatch"))),
        v.description ? el("p", null, v.description) : null,
        canPublishVideo ? el("div", { className: "coach-actions" },
          el("button", { className: "button secondary", onClick: () => {
            setEditingVideo(v.id);
            setVideoForm({ url: `https://www.youtube.com/watch?v=${v.youtubeId}`, title: v.title ?? "", description: v.description ?? "", category: v.category ?? "", durationSec: v.durationSec ?? "", pinned: v.pinned === 1 });
          } }, L("edit")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(rc(`rooms/${selectedId}/videos/${v.id}`), "PUT", { pinned: v.pinned !== 1 });
            await loadVideos(selectedId);
          }) }, v.pinned === 1 ? L("unpin") : L("pin")),
          el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
            await api(rc(`rooms/${selectedId}/videos/${v.id}`), "DELETE");
            if (playingVideo === v.id) setPlayingVideo("");
            await loadVideos(selectedId);
          }) }, L("delete")),
        ) : null,
      ))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function competitionsView() {
    const items = calendar ?? { arena: [], eco: [] };
    return el("div", { key: "competitions" },
      el("h3", null, L("tabCompetitions")),
      el("p", { className: "coach-meta" }, L("competitionsNote")),
      el("div", { className: "coach-actions" },
        el("a", { className: "button secondary", href: "/arena", onClick: go("/arena") }, L("openArena")),
        el("a", { className: "button secondary", href: "/eco", onClick: go("/eco") }, L("openEco")),
      ),
      el("h4", null, L("arenaList")),
      (items.arena ?? []).length ? el("ul", { className: "coach-list" }, (items.arena ?? []).map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title ?? ""} — ${e.startsOn ?? ""}…${e.endsOn ?? ""} — ${e.status ?? ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      el("h4", null, L("ecoList")),
      (items.eco ?? []).length ? el("ul", { className: "coach-list" }, (items.eco ?? []).map((e: AnyMap) =>
        el("li", { key: e.id }, `${e.title ?? ""} — ${e.eventDay ?? ""} — ${e.status ?? ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
    );
  }

  function commsView() {
    return el("div", { key: "comms" },
      el("h3", null, L("tabComms")),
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
      el("div", { className: "coach-actions" },
        el("button", { className: "button secondary", onClick: () => act(async () => {
          setConversations(((await api("social/conversations")) as AnyMap)?.conversations ?? []);
        }) }, L("tabComms")),
      ),
      conversations.length ? el("ul", { className: "coach-list" }, conversations.map((c: AnyMap) =>
        el("li", { key: c.id },
          el("button", { className: "button secondary", onClick: () => act(async () => {
            setActiveConv(c);
            const data = await api(`social/conversations/${c.id}/messages?limit=30`) as AnyMap;
            setConvMessages(data.messages ?? []);
            await api(`social/conversations/${c.id}/read`, "POST", {}).catch(() => null);
          }) }, c.peerName ?? c.title ?? c.otherName ?? c.id),
        ))) : null,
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

  function achievementsView() {
    if (!achievements) return el("p", { className: "coach-empty", key: "achievements" }, L("loading"));
    const totals = achievements.totals ?? {};
    const mine = achievements.mine ?? {};
    return el("div", { key: "achievements" },
      el("h3", null, L("tabAchievements")),
      el("div", { className: "coach-grid" },
        el("div", { key: "a1", className: "coach-stat" }, el("span", null, L("completedWord")), el("strong", null, String(totals.completedAssignments ?? 0))),
        el("div", { key: "a2", className: "coach-stat" }, el("span", null, L("activeAthletes")), el("strong", null, String(totals.activeAthletes ?? 0))),
        el("div", { key: "a3", className: "coach-stat" }, el("span", null, L("finishedArena")), el("strong", null, String(totals.finishedArenaEvents ?? 0))),
        el("div", { key: "a4", className: "coach-stat" }, el("span", null, L("verifiedResults")), el("strong", null, String(totals.verifiedArenaResults ?? 0))),
      ),
      el("h4", null, L("myAchievements")),
      el("div", { className: "coach-grid" },
        el("div", { key: "m1", className: "coach-stat" }, el("span", null, L("completedWord")), el("strong", null, String(mine.completedAssignments ?? 0))),
        el("div", { key: "m2", className: "coach-stat" }, el("span", null, L("ecoRecords")), el("strong", null, String(mine.ecoRecords ?? 0))),
      ),
      (mine.arena ?? []).length ? el("ul", { className: "coach-list" }, (mine.arena ?? []).map((a: AnyMap, i: number) =>
        el("li", { key: "ar" + i }, `${a.kind ?? ""} — ${a.createdAt ? dateFmt(a.createdAt) : ""}`))) : null,
      (mine.eco ?? []).length ? el("ul", { className: "coach-list" }, (mine.eco ?? []).map((a: AnyMap, i: number) =>
        el("li", { key: "ec" + i }, `${a.kind ?? ""} — ${a.createdAt ? dateFmt(a.createdAt) : ""}`))) : null,
    );
  }

  function manageView() {
    const f = settingsForm ?? {};
    const setF = (patch: AnyMap) => setSettingsForm((p: AnyMap | null) => ({ ...(p ?? {}), ...patch }));
    return el("div", { key: "manage" },
      el("h3", null, L("tabManage")),
      el("p", { className: "coach-meta" }, L("manageNote")),
      isOwner ? el("div", { className: "coach-form" },
        field(L("roomTitle"), textInput(f.title, (v) => setF({ title: v })), "mtitle"),
        field(L("description"), textArea(f.description, (v) => setF({ description: v })), "mdesc"),
        field(L("slugWord"), textInput(f.slug, (v) => setF({ slug: v })), "mslug"),
        field(L("accessMode"), select(f.accessMode ?? "private", (v) => setF({ accessMode: v }),
          ["private", "approval", "discoverable"], (o) => o === "private" ? L("modePrivate") : o === "approval" ? L("modeApproval") : L("modeDiscoverable")), "mmode"),
        field(L("accent"), select(f.accent ?? "orange", (v) => setF({ accent: v }), ["orange", "green", "blue"]), "macc"),
        field(L("direction"), textInput(f.direction, (v) => setF({ direction: v })), "mdir"),
        field(L("levelWord"), textInput(f.level, (v) => setF({ level: v })), "mlvl"),
        field(L("rules"), textArea(f.rules, (v) => setF({ rules: v })), "mrules"),
        field(L("welcome"), textArea(f.welcomeMessage, (v) => setF({ welcomeMessage: v })), "mwel"),
        field(L("contacts"), textInput(f.contacts, (v) => setF({ contacts: v })), "mcon"),
        field(L("logo"), fileInput((d) => setF({ logoData: d })), "mlogo"),
        field(L("cover"), fileInput((d) => setF({ coverData: d })), "mcov"),
        el("label", { className: "coach-check" }, check(f.admissionPaused, (v) => setF({ admissionPaused: v })), L("admissionPaused")),
        el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
          await api(rc(`rooms/${selectedId}`), "PUT", f);
          await loadDetail(selectedId);
          await loadRooms();
        }) }, L("save")),
        el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
          await api(rc(`rooms/${selectedId}/archive`), "POST", { archived: !detail?.archived });
          await loadDetail(selectedId);
          await loadRooms();
        }) }, detail?.archived ? L("restoreRoom") : L("archiveRoom")),
      ) : null,
      canInvite ? el("div", null,
        el("h4", null, L("createInvite")),
        el("div", { className: "coach-form" },
          field(L("inviteLabel"), textInput(inviteForm.label, (v) => setInviteForm((p: AnyMap) => ({ ...p, label: v }))), "il"),
          field(L("expiresDays"), textInput(inviteForm.expiresInDays, (v) => setInviteForm((p: AnyMap) => ({ ...p, expiresInDays: v }))), "ie"),
          field(L("maxUses"), textInput(inviteForm.maxUses, (v) => setInviteForm((p: AnyMap) => ({ ...p, maxUses: v }))), "imu"),
          el("label", { className: "coach-check" }, check(inviteForm.oneTime, (v) => setInviteForm((p: AnyMap) => ({ ...p, oneTime: v }))), L("oneTime")),
          el("button", { className: "button primary", disabled: busy, onClick: () => act(async () => {
            const payload: AnyMap = { label: inviteForm.label };
            if (inviteForm.expiresInDays !== "") payload.expiresInDays = Number(inviteForm.expiresInDays);
            if (inviteForm.oneTime) payload.oneTime = true;
            else if (inviteForm.maxUses !== "") payload.maxUses = Number(inviteForm.maxUses);
            const created = await api(rc(`rooms/${selectedId}/invites`), "POST", payload) as AnyMap;
            setFreshInvite(created);
            await loadInvites(selectedId);
          }) }, L("createInvite")),
        ),
        freshInvite?.code ? el("section", { className: "coach-detail" },
          el("p", null, `${L("inviteLink")}: ${inviteLinkOf(freshInvite.code)}`),
          el("img", { className: "room-qr", src: qrSvgDataUri(inviteLinkOf(freshInvite.code)), alt: "QR" }),
          el("div", { className: "coach-actions" },
            el("button", { className: "button secondary", onClick: () => void copyText(inviteLinkOf(freshInvite.code)) }, L("copy")),
          ),
        ) : null,
        legacyInvite ? el("section", { className: "coach-detail" },
          el("p", { className: "coach-meta" }, L("legacyInvite")),
          el("p", null, inviteLinkOf(legacyInvite)),
          el("img", { className: "room-qr", src: qrSvgDataUri(inviteLinkOf(legacyInvite)), alt: "QR" }),
          el("div", { className: "coach-actions" },
            el("button", { className: "button secondary", onClick: () => void copyText(inviteLinkOf(legacyInvite)) }, L("copy")),
          ),
        ) : null,
        invites.length ? el("ul", { className: "coach-list" }, invites.map((inv: AnyMap) =>
          el("li", { key: inv.id },
            `${inv.label ?? "—"} · ${L("usedCount")}: ${inv.usedCount ?? 0}${inv.maxUses ? "/" + inv.maxUses : ""}${inv.expiresAt ? " · " + dateFmt(inv.expiresAt) : ""}${inv.revokedAt ? " · ✕" : ""} `,
            !inv.revokedAt ? el("button", { className: "button secondary", disabled: busy, onClick: () => act(async () => {
              await api(rc(`invites/${inv.id}/revoke`), "POST", {});
              await loadInvites(selectedId);
            }) }, L("revokeInvite")) : null,
          ))) : null,
      ) : null,
      isOwner ? el("section", null,
        el("h4", null, L("auditWord")),
        audit.length ? el("ul", { className: "coach-list" }, audit.map((a: AnyMap) =>
          el("li", { key: a.id }, `${a.createdAt ? dateFmt(a.createdAt) : ""} — ${a.action ?? ""} — ${a.actorName ?? ""}${a.details ? " · " + a.details : ""}`))) : el("p", { className: "coach-empty" }, L("noData")),
      ) : null,
    );
  }

  const tabs: [string, string][] = [
    ["rooms", L("tabRooms")], ["overview", L("tabOverview")], ["members", L("tabMembers")],
    ["feed", L("tabFeed")], ["trainings", L("tabTrainings")], ["programs", L("tabPrograms")],
    ["calendar", L("tabCalendar")], ["materials", L("tabMaterials")], ["videos", L("tabVideos")], ["competitions", L("tabCompetitions")],
    ["comms", L("tabComms")], ["achievements", L("tabAchievements")], ["manage", L("tabManage")],
  ];
  const view = tab === "rooms" ? roomsView()
    : tab === "overview" ? overviewView()
    : tab === "members" ? membersView()
    : tab === "feed" ? feedView()
    : tab === "trainings" ? trainingsView()
    : tab === "programs" ? programsView()
    : tab === "calendar" ? calendarView()
    : tab === "materials" ? materialsView()
    : tab === "videos" ? videosView()
    : tab === "competitions" ? competitionsView()
    : tab === "comms" ? commsView()
    : tab === "achievements" ? achievementsView()
    : manageView();

  return el("section", { className: "room-cabinet coach-cabinet", id: "room-cabinet" },
    el("div", { className: "coach-cabinet-head" },
      el("h2", null, L("title")),
      el("p", null, L("slogan")),
    ),
    presentationView(),
    statusLine(),
    rooms.length ? el("div", { className: "coach-actions" },
      el("label", { className: "coach-field" }, el("span", null, L("tabRooms")),
        select(selectedId, (v) => setSelectedId(v), rooms.map((r: AnyMap) => r.id),
          (o) => rooms.find((r: AnyMap) => r.id === o)?.title ?? o)),
    ) : null,
    selectedRoom ? el("p", { className: "coach-meta" }, `${selectedRoom.title ?? ""} · ${L("myRole")}: ${roleLabel(roomRole)}`) : null,
    el("nav", { className: "coach-tabs", "aria-label": L("title") },
      tabs.map(([key, label]) =>
        el("button", {
          key, className: "button secondary", "aria-selected": tab === key,
          onClick: () => setTab(key),
        }, label)),
    ),
    view,
  );
}
