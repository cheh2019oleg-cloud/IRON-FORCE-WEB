import type { createElement, useEffect, useRef, useState } from "react";

type Locale = "uk" | "en" | "ru" | "zh-Hant";
const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];

interface SocialReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface Props {
  react: SocialReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  onLogin?: () => void;
}
type AnyMap = Record<string, any>;

const copy: Record<string, [string, string, string, string]> = {
  title: ["IRON SOCIAL · Твоя сила об’єднує", "IRON SOCIAL · Your strength unites", "IRON SOCIAL · Твоя сила объединяет", "IRON SOCIAL · 你的力量凝聚人心"],
  slogan: ["Спілкування, спортивні публікації, досягнення та персональні повідомлення спортивної спільноти.", "Communication, sports posts, achievements and personal messages for the sports community.", "Общение, спортивные публикации, достижения и личные сообщения спортивного сообщества.", "體育社群的溝通、體育貼文、成就與個人訊息。"],
  loginNeeded: ["Увійдіть, щоб відкрити IRON SOCIAL: стрічку, спортсменів, тренерів, повідомлення та сповіщення.", "Sign in to open IRON SOCIAL: feed, athletes, coaches, messages and notifications.", "Войдите, чтобы открыть IRON SOCIAL: ленту, спортсменов, тренеров, сообщения и уведомления.", "請登入以開啟 IRON SOCIAL：動態、運動員、教練、訊息與通知。"],
  login: ["Увійти", "Sign in", "Войти", "登入"],
  loading: ["Завантаження…", "Loading…", "Загрузка…", "載入中…"],
  errorGeneric: ["Щось пішло не так. Спробуйте ще раз.", "Something went wrong. Please try again.", "Что-то пошло не так. Попробуйте ещё раз.", "發生錯誤，請再試一次。"],
  tooFast: ["Забагато дій за хвилину. Зачекайте трохи.", "Too many actions per minute. Wait a moment.", "Слишком много действий в минуту. Подождите немного.", "操作過於頻繁，請稍候。"],
  saved: ["Збережено", "Saved", "Сохранено", "已儲存"],
  linkCopied: ["Посилання скопійовано", "Link copied", "Ссылка скопирована", "連結已複製"],
  tabFeed: ["Стрічка", "Feed", "Лента", "動態"],
  tabProfile: ["Мій профіль", "My profile", "Мой профиль", "我的簡介"],
  tabAthletes: ["Спортсмени", "Athletes", "Спортсмены", "運動員"],
  tabCoaches: ["Тренери", "Coaches", "Тренеры", "教練"],
  tabFollowing: ["Підписки", "Following", "Подписки", "追蹤"],
  tabMessages: ["Повідомлення", "Messages", "Сообщения", "訊息"],
  tabNotifications: ["Сповіщення", "Notifications", "Уведомления", "通知"],
  tabSaved: ["Збережене", "Saved", "Сохранённое", "已儲存"],
  tabSettings: ["Налаштування", "Settings", "Настройки", "設定"],
  feedGlobal: ["Загальна", "Global", "Общая", "全部"],
  feedFollowing: ["Підписки", "Following", "Подписки", "追蹤中"],
  newPost: ["Нова публікація", "New post", "Новая публикация", "新增貼文"],
  postPlaceholder: ["Поділіться результатом, порадою або запитанням до спільноти…", "Share a result, a tip or a question for the community…", "Поделитесь результатом, советом или вопросом к сообществу…", "分享成果、建議或問題給社群…"],
  kindPost: ["Допис", "Post", "Публикация", "貼文"],
  kindResult: ["Спортивний результат", "Sports result", "Спортивный результат", "體育成果"],
  kindWorkout: ["Завершене тренування", "Completed workout", "Завершённая тренировка", "已完成訓練"],
  kindRecord: ["Персональний рекорд", "Personal record", "Личный рекорд", "個人紀錄"],
  kindTip: ["Спортивна порада", "Sports tip", "Спортивный совет", "體育建議"],
  kindMotivation: ["Мотивація", "Motivation", "Мотивация", "激勵"],
  kindQuestion: ["Запитання спільноті", "Question to the community", "Вопрос сообществу", "社群問題"],
  kindAchievement: ["Досягнення", "Achievement", "Достижение", "成就"],
  typeLabel: ["Тип публікації", "Post type", "Тип публикации", "貼文類型"],
  sourceLabel: ["Поділитися з модуля (необов’язково)", "Share from a module (optional)", "Поделиться из модуля (необязательно)", "從模組分享（選填）"],
  sourceNone: ["Без джерела", "No source", "Без источника", "無來源"],
  sourceAthlete: ["IRON ATHLETE — моє тренування", "IRON ATHLETE — my workout", "IRON ATHLETE — моя тренировка", "IRON ATHLETE — 我的訓練"],
  sourceZero: ["ZERO EQUIPMENT — моє тренування", "ZERO EQUIPMENT — my workout", "ZERO EQUIPMENT — моя тренировка", "ZERO EQUIPMENT — 我的訓練"],
  sourceEco: ["IRON ECO — моя активність", "IRON ECO — my activity", "IRON ECO — моя активность", "IRON ECO — 我的活動"],
  sourceArena: ["IRON ARENA — мій підтверджений результат", "IRON ARENA — my verified result", "IRON ARENA — мой подтверждённый результат", "IRON ARENA — 我的已驗證成績"],
  pickRecord: ["Запис для публікації", "Record to publish", "Запись для публикации", "要發布的紀錄"],
  previewLabel: ["Буде оприлюднено", "Will be published", "Будет опубликовано", "將發布"],
  privacyNote: ["Публікується лише обраний запис. Вага тіла, фото прогресу, медичні обмеження, харчування та щоденник IRON WILL ніколи не публікуються автоматично.", "Only the selected record is published. Body weight, progress photos, medical limits, nutrition and the IRON WILL diary are never published automatically.", "Публикуется только выбранная запись. Вес тела, фото прогресса, медицинские ограничения, питание и дневник IRON WILL никогда не публикуются автоматически.", "僅發布所選紀錄。體重、進度照片、醫療限制、營養與 IRON WILL 日記絕不會自動發布。"],
  photo: ["Додати фото", "Add photo", "Добавить фото", "加照片"],
  removePhoto: ["Прибрати фото", "Remove photo", "Убрать фото", "移除照片"],
  publish: ["Опублікувати", "Publish", "Опубликовать", "發布"],
  support: ["Підтримати", "Support", "Поддержать", "支持"],
  comments: ["Коментарі", "Comments", "Комментарии", "留言"],
  addComment: ["Додати коментар", "Add a comment", "Добавить комментарий", "新增留言"],
  reply: ["Відповісти", "Reply", "Ответить", "回覆"],
  send: ["Надіслати", "Send", "Отправить", "傳送"],
  writeReply: ["Ваша відповідь…", "Your reply…", "Ваш ответ…", "你的回覆…"],
  edit: ["Редагувати", "Edit", "Изменить", "編輯"],
  del: ["Видалити", "Delete", "Удалить", "刪除"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  cancel: ["Скасувати", "Cancel", "Отмена", "取消"],
  share: ["Поділитися", "Share", "Поделиться", "分享"],
  savePost: ["Зберегти публікацію", "Save post", "Сохранить публикацию", "儲存貼文"],
  unsavePost: ["Прибрати зі збереженого", "Remove from saved", "Убрать из сохранённого", "從已儲存移除"],
  report: ["Скарга", "Report", "Жалоба", "檢舉"],
  submitReport: ["Надіслати скаргу", "Submit report", "Отправить жалобу", "送出檢舉"],
  catHarassment: ["Образи та переслідування", "Harassment and abuse", "Оскорбления и преследование", "騷擾與辱罵"],
  catSpam: ["Спам", "Spam", "Спам", "垃圾訊息"],
  catFraud: ["Шахрайство", "Fraud", "Мошенничество", "詐欺"],
  catDangerous: ["Небезпечний контент", "Dangerous content", "Опасный контент", "危險內容"],
  catPrivacy: ["Порушення приватності", "Privacy violation", "Нарушение приватности", "侵犯隱私"],
  catInappropriate: ["Неприйнятні матеріали", "Inappropriate materials", "Неприемлемые материалы", "不當內容"],
  catOther: ["Інше порушення", "Other violation", "Другое нарушение", "其他違規"],
  reportReason: ["Деталі скарги (необов’язково)", "Report details (optional)", "Детали жалобы (необязательно)", "檢舉詳情（選填）"],
  loadMore: ["Завантажити ще", "Load more", "Загрузить ещё", "載入更多"],
  emptyFeed: ["Поки немає публікацій. Напишіть перший допис або знайдіть спортсменів для підписки.", "No posts yet. Write the first post or find athletes to follow.", "Пока нет публикаций. Напишите первый пост или найдите спортсменов для подписки.", "尚無貼文。發布第一篇貼文，或尋找要追蹤的運動員。"],
  emptySaved: ["Немає збережених публікацій.", "No saved posts.", "Нет сохранённых публикаций.", "尚無已儲存貼文。"],
  followers: ["Підписники", "Followers", "Подписчики", "追蹤者"],
  following: ["Підписки", "Following", "Подписки", "追蹤中"],
  postsWord: ["Публікації", "Posts", "Публикации", "貼文"],
  follow: ["Підписатися", "Follow", "Подписаться", "追蹤"],
  unfollow: ["Відписатися", "Unfollow", "Отписаться", "取消追蹤"],
  message: ["Повідомлення", "Message", "Сообщение", "訊息"],
  block: ["Заблокувати", "Block", "Заблокировать", "封鎖"],
  unblock: ["Розблокувати", "Unblock", "Разблокировать", "解除封鎖"],
  blocked: ["Заблоковано", "Blocked", "Заблокировано", "已封鎖"],
  reportProfile: ["Скарга на профіль", "Report profile", "Жалоба на профиль", "檢舉個人簡介"],
  searchName: ["Пошук за ім’ям", "Search by name", "Поиск по имени", "依姓名搜尋"],
  searchInterest: ["Спортивний інтерес", "Sports interest", "Спортивный интерес", "體育興趣"],
  search: ["Знайти", "Search", "Найти", "搜尋"],
  peopleEmpty: ["Нікого не знайдено. Спробуйте інший запит.", "No one found. Try another query.", "Никого не найдено. Попробуйте другой запрос.", "找不到符合者，請換個關鍵字。"],
  bioLabel: ["Про себе", "About me", "О себе", "關於我"],
  interestsLabel: ["Спортивні інтереси (через кому)", "Sports interests (comma separated)", "Спортивные интересы (через запятую)", "體育興趣（以逗號分隔）"],
  visibilityLabel: ["Видимість профілю", "Profile visibility", "Видимость профиля", "個人簡介可見度"],
  visPublic: ["Публічний", "Public", "Публичный", "公開"],
  visFollowers: ["Для підписників", "Followers only", "Для подписчиков", "僅追蹤者"],
  visPrivate: ["Приватний", "Private", "Приватный", "私人"],
  avatarLabel: ["Аватар", "Avatar", "Аватар", "大頭貼"],
  uploadAvatar: ["Завантажити аватар", "Upload avatar", "Загрузить аватар", "上傳大頭貼"],
  removeAvatar: ["Прибрати аватар", "Remove avatar", "Убрать аватар", "移除大頭貼"],
  searchableLabel: ["Показувати мене в пошуку спортсменів і тренерів", "Show me in athlete and coach search", "Показывать меня в поиске спортсменов и тренеров", "在運動員與教練搜尋中顯示我"],
  privateProfile: ["Цей профіль приватний. Його публікації та контакти приховані.", "This profile is private. Its posts and contacts are hidden.", "Этот профиль приватный. Его публикации и контакты скрыты.", "此簡介為私人設定，其貼文與聯絡資訊已隱藏。"],
  restrictedProfile: ["Видимість обмежена підписниками. Підпишіться, щоб бачити публікації.", "Visibility is limited to followers. Follow to see posts.", "Видимость ограничена подписчиками. Подпишитесь, чтобы видеть публикации.", "可見度僅限追蹤者。追蹤後即可查看貼文。"],
  coachSpecialty: ["Спеціалізація", "Specialization", "Специализация", "專長"],
  coachAbout: ["Про послуги", "About services", "Об услугах", "服務介紹"],
  coachRoom: ["Доступно в IRON ROOM", "Available in IRON ROOM", "Доступно в IRON ROOM", "於 IRON ROOM 提供"],
  conversationsEmpty: ["Немає діалогів. Почніть спілкування з профілю спортсмена або тренера.", "No conversations yet. Start from an athlete or coach profile.", "Нет диалогов. Начните общение из профиля спортсмена или тренера.", "尚無對話。從運動員或教練簡介開始聯絡。"],
  dialogsSearch: ["Пошук діалогів", "Search conversations", "Поиск диалогов", "搜尋對話"],
  writeMessage: ["Написати повідомлення…", "Write a message…", "Написать сообщение…", "輸入訊息…"],
  unreadWord: ["непрочитаних", "unread", "непрочитанных", "未讀"],
  notificationsEmpty: ["Немає сповіщень.", "No notifications.", "Нет уведомлений.", "尚無通知。"],
  markAllRead: ["Позначити все прочитаним", "Mark all as read", "Отметить всё прочитанным", "全部標示已讀"],
  notifFollow: ["новий підписник", "new follower", "новый подписчик", "新追蹤者"],
  notifReaction: ["відреагував на вашу публікацію", "reacted to your post", "отреагировал на вашу публикацию", "反應了你的貼文"],
  notifComment: ["прокоментував вашу публікацію", "commented on your post", "прокомментировал вашу публикацию", "留言了你的貼文"],
  notifReply: ["відповів на ваш коментар", "replied to your comment", "ответил на ваш комментарий", "回覆了你的留言"],
  notifMessage: ["надіслав вам повідомлення", "sent you a message", "отправил вам сообщение", "傳送訊息給你"],
  notifEvent: ["опублікував спортивну подію", "published a sports event", "опубликовал спортивное событие", "發布了體育活動"],
  notifModeration: ["результат розгляду скарги", "report review result", "результат рассмотрения жалобы", "檢舉審查結果"],
  notifPrefs: ["Категорії сповіщень", "Notification categories", "Категории уведомлений", "通知類別"],
  npFollow: ["Підписки", "New followers", "Подписки", "新追蹤者"],
  npReaction: ["Реакції", "Reactions", "Реакции", "反應"],
  npComment: ["Коментарі та відповіді", "Comments and replies", "Комментарии и ответы", "留言與回覆"],
  npMessage: ["Повідомлення", "Messages", "Сообщения", "訊息"],
  npEvent: ["Спортивні події", "Sports events", "Спортивные события", "體育活動"],
  blockedList: ["Заблоковані користувачі", "Blocked users", "Заблокированные пользователи", "已封鎖使用者"],
  blockedEmpty: ["Немає заблокованих користувачів.", "No blocked users.", "Нет заблокированных пользователей.", "沒有被封鎖的使用者。"],
  confirmDeletePost: ["Видалити цю публікацію назавжди?", "Delete this post permanently?", "Удалить эту публикацию навсегда?", "永久刪除此貼文？"],
  roleAthlete: ["Спортсмен", "Athlete", "Спортсмен", "運動員"],
  roleCoach: ["Тренер", "Coach", "Тренер", "教練"],
  edited: ["відредаговано", "edited", "изменено", "已編輯"],
  olderMessages: ["Старіші повідомлення", "Older messages", "Более ранние сообщения", "較早訊息"],
  myPosts: ["Мої публікації", "My posts", "Мои публикации", "我的貼文"],
  followingTabHint: ["Люди, за якими ви стежите, і ваші підписники.", "People you follow and your followers.", "Люди, на которых вы подписаны, и ваши подписчики.", "你追蹤的人與你的追蹤者。"],
};

const kindKeys: Record<string, string> = {
  post: "kindPost", result: "kindResult", workout: "kindWorkout", record: "kindRecord",
  tip: "kindTip", motivation: "kindMotivation", question: "kindQuestion", achievement: "kindAchievement",
};
const categoryKeys = ["catHarassment", "catSpam", "catFraud", "catDangerous", "catPrivacy", "catInappropriate", "catOther"];

async function compressImage(file: File, maxDim: number, maxChars: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("image")); img.src = url; });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58, 0.46]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= maxChars) return data;
    }
    throw new Error("image_too_large");
  } finally { URL.revokeObjectURL(url); }
}

export function SocialCabinet({ react, locale, api, accountId, onLogin }: Props) {
  const el = react.createElement;
  const { useEffect, useRef, useState } = react;
  const li = Math.max(0, locales.indexOf(locale as Locale));
  const L = (key: string) => copy[key]?.[li] ?? copy[key]?.[0] ?? key;
  const dateFmt = (ts: number) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(ts)); } catch { return new Date(ts).toISOString(); } };
  const initials = (name: string) => (name ?? "?").trim().split(/\s+/).slice(0, 2).map((w: string) => w[0]?.toUpperCase() ?? "").join("") || "?";

  const [tab, setTab] = useState("feed");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [overview, setOverview] = useState<AnyMap | null>(null);
  const [meProfile, setMeProfile] = useState<AnyMap | null>(null);

  const [feedMode, setFeedMode] = useState("global");
  const [posts, setPosts] = useState<AnyMap[]>([]);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState("");
  const [openComments, setOpenComments] = useState<Record<string, AnyMap[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string>>({});
  const [reportFor, setReportFor] = useState<AnyMap | null>(null);
  const [reportCategory, setReportCategory] = useState("harassment");
  const [reportReason, setReportReason] = useState("");

  const [composerBody, setComposerBody] = useState("");
  const [composerKind, setComposerKind] = useState("post");
  const [composerSource, setComposerSource] = useState("");
  const [sourceRecord, setSourceRecord] = useState("");
  const [sourceOptions, setSourceOptions] = useState<AnyMap[]>([]);
  const [composerImage, setComposerImage] = useState("");
  const photoInput = useRef<HTMLInputElement | null>(null);

  const [savedPosts, setSavedPosts] = useState<AnyMap[]>([]);
  const [savedCursor, setSavedCursor] = useState<string | null>(null);

  const [peopleQuery, setPeopleQuery] = useState("");
  const [peopleInterest, setPeopleInterest] = useState("");
  const [people, setPeople] = useState<AnyMap[]>([]);
  const [peopleRole, setPeopleRole] = useState("");
  const [followingList, setFollowingList] = useState<AnyMap[]>([]);
  const [followersList, setFollowersList] = useState<AnyMap[]>([]);
  const [blockedList, setBlockedList] = useState<AnyMap[]>([]);

  const [viewProfile, setViewProfile] = useState<AnyMap | null>(null);
  const [viewPosts, setViewPosts] = useState<AnyMap[]>([]);
  const [viewCursor, setViewCursor] = useState<string | null>(null);

  const [conversations, setConversations] = useState<AnyMap[]>([]);
  const [convQuery, setConvQuery] = useState("");
  const [activeConv, setActiveConv] = useState<AnyMap | null>(null);
  const [messages, setMessages] = useState<AnyMap[]>([]);
  const [messagesBefore, setMessagesBefore] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");

  const [notifications, setNotifications] = useState<AnyMap[]>([]);
  const [notifCursor, setNotifCursor] = useState<string | null>(null);

  const [formBio, setFormBio] = useState("");
  const [formInterests, setFormInterests] = useState("");
  const [formVisibility, setFormVisibility] = useState("public");
  const [formAvatar, setFormAvatar] = useState<string | null>(null);
  const [formAvatarTouched, setFormAvatarTouched] = useState(false);
  const [formSearchable, setFormSearchable] = useState(true);
  const [prefs, setPrefs] = useState<AnyMap>({});
  const avatarInput = useRef<HTMLInputElement | null>(null);

  function failText(e: unknown): string {
    const message = e instanceof Error ? e.message : String(e);
    if (message.includes("rate")) return L("tooFast");
    return L("errorGeneric");
  }
  async function run(task: () => Promise<void>, ok?: string) {
    setBusy(true); setError(""); setFlash("");
    try { await task(); if (ok) setFlash(ok); }
    catch (e) { setError(failText(e)); }
    finally { setBusy(false); }
  }
  const get = async (path: string) => api(path) as Promise<any>;

  async function loadOverview() {
    const data = await get("social/overview");
    setOverview(data);
    setPrefs(data.prefs ?? {});
  }
  async function loadMe() {
    const data = await get("social/profile/me");
    setMeProfile(data.profile);
    if (data.profile) {
      setFormBio(data.profile.bio ?? ""); setFormInterests(data.profile.interests ?? "");
      setFormVisibility(data.profile.visibility ?? "public"); setFormSearchable(data.profile.searchable === 1 || data.profile.searchable === true);
      setFormAvatar(data.profile.avatarData ?? null); setFormAvatarTouched(false);
    }
    return data.profile;
  }
  async function loadFeed(mode: string, cursor?: string | null, append = false) {
    const query = "social/feed?mode=" + mode + "&limit=12" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
    const data = await get(query);
    setPosts((prev) => append ? [...prev, ...(data.posts ?? [])] : (data.posts ?? []));
    setFeedCursor(data.nextCursor ?? null);
  }
  async function loadSaved(cursor?: string | null, append = false) {
    const data = await get("social/saved?limit=12" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
    setSavedPosts((prev) => append ? [...prev, ...(data.posts ?? [])] : (data.posts ?? []));
    setSavedCursor(data.nextCursor ?? null);
  }
  async function loadPeople(role: string) {
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (peopleQuery.trim()) params.set("q", peopleQuery.trim());
    if (peopleInterest.trim()) params.set("interest", peopleInterest.trim());
    const data = await get("social/people?" + params.toString());
    setPeople(data.people ?? []);
  }
  async function loadFollowing() {
    const [a, b] = await Promise.all([get("social/following"), get("social/followers")]);
    setFollowingList(a.people ?? []); setFollowersList(b.people ?? []);
  }
  async function loadBlocked() {
    const data = await get("social/blocks");
    setBlockedList(data.people ?? []);
  }
  async function loadConversations() {
    const data = await get("social/conversations" + (convQuery.trim() ? "?q=" + encodeURIComponent(convQuery.trim()) : ""));
    setConversations(data.conversations ?? []);
  }
  async function loadNotifications(cursor?: string | null, append = false) {
    const data = await get("social/notifications?limit=15" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
    setNotifications((prev) => append ? [...prev, ...(data.notifications ?? [])] : (data.notifications ?? []));
    setNotifCursor(data.nextCursor ?? null);
  }
  async function openProfile(id: string) {
    const data = await get("social/profiles/" + id);
    setViewProfile(data.profile);
    setViewPosts([]); setViewCursor(null);
    setTab("profile-view");
    if (!data.profile?.limited && !data.profile?.restricted) {
      const list = await get("social/profiles/" + id + "/posts?limit=12");
      setViewPosts(list.posts ?? []); setViewCursor(list.nextCursor ?? null);
    }
  }
  async function openPost(id: string) {
    const data = await get("social/posts/" + id);
    setTab("feed"); setFeedMode("global");
    setPosts((prev) => prev.some((p: any) => p.id === id) ? prev : [data.post, ...prev]);
    setHighlightId(id);
  }
  async function loadComments(postId: string) {
    const data = await get(`social/posts/${postId}/comments?limit=20`);
    setOpenComments((prev) => ({ ...prev, [postId]: data.comments ?? [] }));
  }
  async function loadMessages(convId: string, before?: string | null, appendOlder = false) {
    const data = await get(`social/conversations/${convId}/messages?limit=30` + (before ? "&before=" + encodeURIComponent(before) : ""));
    setMessages((prev) => appendOlder ? [...(data.messages ?? []), ...prev] : (data.messages ?? []));
    setMessagesBefore(data.nextBefore ?? null);
  }
  async function openConversation(conv: AnyMap) {
    setActiveConv(conv);
    await loadMessages(conv.id);
    await run(async () => { await api(`social/conversations/${conv.id}/read`, "POST", {}); await Promise.all([loadConversations(), loadOverview()]); });
  }
  async function startConversation(userId: string) {
    const created = await api("social/conversations", "POST", { userId }) as any;
    setTab("messages");
    await loadConversations();
    await openConversation({ id: created.conversationId, peerId: userId, peerName: created.peer?.name ?? "" });
  }

  useEffect(() => {
    if (!accountId) { setOverview(null); setMeProfile(null); return; }
    const boot = async () => {
      try {
        await loadOverview();
        const me = await loadMe();
        await loadFeed("global");
        const params = new URLSearchParams(window.location.search);
        const postId = params.get("post"), userId = params.get("user");
        if (postId) await openPost(postId);
        else if (userId) await openProfile(userId);
        else if (me) { /* default feed */ }
      } catch (e) { setError(failText(e)); }
    };
    void boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  useEffect(() => {
    if (!accountId) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void (async () => {
        try {
          await loadOverview();
          if (tab === "messages") {
            await loadConversations();
            if (activeConv) { await loadMessages(activeConv.id); await api(`social/conversations/${activeConv.id}/read`, "POST", {}).catch(() => null); }
          }
          if (tab === "notifications") await loadNotifications();
        } catch { /* silent refresh */ }
      })();
    }, 30000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, tab, activeConv?.id]);

  useEffect(() => {
    if (!accountId) return;
    if (tab === "saved") void loadSaved().catch((e) => setError(failText(e)));
    if (tab === "following") void loadFollowing().catch((e) => setError(failText(e)));
    if (tab === "messages") void loadConversations().catch((e) => setError(failText(e)));
    if (tab === "notifications") void loadNotifications().catch((e) => setError(failText(e)));
    if (tab === "settings") void loadBlocked().catch((e) => setError(failText(e)));
    if (tab === "athletes" || tab === "coaches") void loadPeople(tab === "coaches" ? "coach" : "athlete").catch((e) => setError(failText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function onPhotoFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8_000_000) { setError(L("errorGeneric")); return; }
    await run(async () => setComposerImage(await compressImage(file, 1280, 262144)));
  }
  async function onAvatarFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 4_000_000) { setError(L("errorGeneric")); return; }
    await run(async () => { setFormAvatar(await compressImage(file, 256, 140000)); setFormAvatarTouched(true); });
  }
  async function onSourceChange(source: string) {
    setComposerSource(source); setSourceRecord(""); setSourceOptions([]);
    if (!source) return;
    await run(async () => {
      if (source === "athlete" || source === "zero") {
        const data = await get("workouts");
        setSourceOptions((data.workouts ?? []).map((w: any) => ({ id: w.id, label: `${w.title} · ${w.minutes} min · ${w.completed_on}` })));
      } else if (source === "eco") {
        const data = await get("community/eco-activities");
        setSourceOptions((data.activities ?? []).map((a: any) => ({ id: a.id, label: `${a.activity} · ${a.activity_day} · ${a.minutes} min` })));
      } else if (source === "arena") {
        const data = await get("social/arena-results");
        setSourceOptions((data.results ?? []).map((r: any) => ({ id: r.eventId, label: `${r.title} · ${r.value} ${r.unit}` })));
      }
    });
  }
  function selectedSnapshot(): string {
    const found = sourceOptions.find((o) => o.id === sourceRecord);
    return found?.label ? `${L("previewLabel")}: ${found.label}` : "";
  }

  async function publish() {
    await run(async () => {
      const payload: AnyMap = { body: composerBody.trim(), kind: composerKind, source: composerSource };
      if (composerSource === "athlete" || composerSource === "zero") payload.workoutId = sourceRecord;
      if (composerSource === "eco") payload.ecoId = sourceRecord;
      if (composerSource === "arena") payload.eventId = sourceRecord;
      if (composerImage) payload.imageData = composerImage;
      await api("social/posts", "POST", payload);
      setComposerBody(""); setComposerImage(""); setComposerSource(""); setSourceRecord(""); setSourceOptions([]);
      if (feedMode === "global") await loadFeed("global"); else await loadFeed(feedMode);
      await loadOverview();
    }, L("saved"));
  }

  function patchPost(id: string, patch: AnyMap, listSetter?: (fn: (prev: AnyMap[]) => AnyMap[]) => void) {
    const apply = (rows: AnyMap[]) => rows.map((p) => p.id === id ? { ...p, ...patch } : p);
    setPosts(apply); setSavedPosts(apply); setViewPosts(apply);
    void listSetter;
  }
  async function toggleReaction(post: AnyMap) {
    await run(async () => {
      if (post.reacted) { await api(`social/posts/${post.id}/reaction`, "DELETE"); patchPost(post.id, { reacted: false, reactions: Math.max(0, post.reactions - 1) }); }
      else { await api(`social/posts/${post.id}/reaction`, "PUT"); patchPost(post.id, { reacted: true, reactions: post.reactions + 1 }); }
    });
  }
  async function toggleSave(post: AnyMap) {
    await run(async () => {
      if (post.saved) { await api(`social/posts/${post.id}/save`, "DELETE"); patchPost(post.id, { saved: false }); if (tab === "saved") setSavedPosts((prev) => prev.filter((p: any) => p.id !== post.id)); }
      else { await api(`social/posts/${post.id}/save`, "PUT"); patchPost(post.id, { saved: true }); }
    });
  }
  async function sharePost(id: string) {
    const link = window.location.origin + "/social?post=" + id;
    try { await navigator.clipboard.writeText(link); setFlash(L("linkCopied")); }
    catch { window.prompt("IRON SOCIAL", link); }
  }
  async function deletePost(id: string) {
    if (!window.confirm(L("confirmDeletePost"))) return;
    await run(async () => {
      await api("social/posts/" + id, "DELETE");
      setPosts((p) => p.filter((x: any) => x.id !== id));
      setSavedPosts((p) => p.filter((x: any) => x.id !== id));
      setViewPosts((p) => p.filter((x: any) => x.id !== id));
    });
  }
  async function submitEdit(post: AnyMap) {
    const body = (editDraft[post.id] ?? post.body).trim();
    await run(async () => {
      await api("social/posts/" + post.id, "PUT", { body });
      patchPost(post.id, { body });
      setEditDraft((d) => ({ ...d, [post.id]: "", __open: "" }));
    }, L("saved"));
  }
  async function submitComment(postId: string, parentId?: string) {
    const key = parentId ? `reply:${parentId}` : postId;
    const body = (commentDrafts[key] ?? "").trim();
    if (!body) return;
    await run(async () => {
      await api(`social/posts/${postId}/comments`, "POST", parentId ? { body, parentId } : { body });
      setCommentDrafts((d) => ({ ...d, [key]: "" }));
      setReplyTo(null);
      await loadComments(postId);
      const post = posts.find((p: any) => p.id === postId);
      if (post) patchPost(postId, { comments: post.comments + 1 });
    });
  }
  async function deleteComment(postId: string, commentId: string) {
    await run(async () => {
      await api(`social/posts/${postId}/comments/${commentId}`, "DELETE");
      await loadComments(postId);
    });
  }
  async function submitReport() {
    if (!reportFor) return;
    await run(async () => {
      await api("social/reports", "POST", { targetType: reportFor.targetType, targetId: reportFor.targetId, category: reportCategory, reason: reportReason.trim() });
      setReportFor(null); setReportReason(""); setFlash(L("saved"));
    });
  }
  function openReport(targetType: string, targetId: string) {
    setReportFor({ targetType, targetId }); setReportCategory("harassment"); setReportReason("");
  }

  async function toggleFollow(person: AnyMap) {
    await run(async () => {
      if (person.followingMe) await api("social/follows/" + person.id, "DELETE");
      else await api("social/follows/" + person.id, "PUT", {});
      if (tab === "athletes" || tab === "coaches") await loadPeople(peopleRole);
      if (tab === "profile-view" && viewProfile?.id === person.id) await openProfile(person.id);
      if (tab === "following") await loadFollowing();
      setPeople((prev) => prev.map((p: any) => p.id === person.id ? { ...p, followingMe: !person.followingMe, followers: p.followers + (person.followingMe ? -1 : 1) } : p));
      await loadOverview();
    });
  }
  async function toggleBlock(person: AnyMap) {
    await run(async () => {
      await api("social/blocks/" + person.id, "PUT", {});
      setViewProfile(null); setTab("feed");
      await loadFeed(feedMode); await loadConversations(); await loadOverview();
    }, L("saved"));
  }
  async function sendMessage() {
    if (!activeConv || !messageDraft.trim()) return;
    await run(async () => {
      const data = await api(`social/conversations/${activeConv.id}/messages`, "POST", { body: messageDraft.trim() }) as any;
      setMessages((prev) => [...prev, data.message]);
      setMessageDraft("");
      await loadConversations();
    });
  }

  const categoryValues: Record<string, string> = { catHarassment: "harassment", catSpam: "spam", catFraud: "fraud", catDangerous: "dangerous", catPrivacy: "privacy", catInappropriate: "inappropriate", catOther: "other" };
  function reportBox() {
    if (!reportFor) return null;
    return el("form", { className: "social-report", onSubmit: (e: any) => { e.preventDefault(); void submitReport(); } },
      el("label", null, L("report"),
        el("select", { "aria-label": L("report"), value: reportCategory, onChange: (e: any) => setReportCategory(e.target.value) },
          categoryKeys.map((k) => el("option", { key: k, value: categoryValues[k] }, L(k))))),
      el("input", { "aria-label": L("reportReason"), value: reportReason, maxLength: 240, onChange: (e: any) => setReportReason(e.target.value), placeholder: L("reportReason") }),
      el("button", { className: "button secondary", type: "submit", disabled: busy }, L("submitReport")),
      el("button", { className: "button secondary", type: "button", onClick: () => setReportFor(null) }, L("cancel")),
    );
  }

  function commentBlock(postId: string, c: AnyMap, isReply: boolean): any {
    const key = `reply:${c.id}`;
    return el("li", { key: c.id, className: "social-comment" + (isReply ? " social-reply" : "") },
      el("div", { className: "social-comment-head" },
        el("button", { className: "social-author-link", type: "button", onClick: () => void run(async () => openProfile(c.authorId)) }, c.authorName),
        el("time", null, dateFmt(c.createdAt)),
        c.owned ? el("button", { className: "button secondary social-mini", type: "button", onClick: () => void deleteComment(postId, c.id) }, L("del")) : null,
        !c.owned ? el("button", { className: "button secondary social-mini", type: "button", onClick: () => openReport("comment", c.id) }, L("report")) : null,
      ),
      el("p", null, c.body),
      !isReply ? el("button", { className: "button secondary social-mini", type: "button", onClick: () => setReplyTo(replyTo === c.id ? null : c.id) }, L("reply")) : null,
      replyTo === c.id && !isReply ? el("form", { className: "social-inline-form", onSubmit: (e: any) => { e.preventDefault(); void submitComment(postId, c.id); } },
        el("input", { "aria-label": L("writeReply"), value: commentDrafts[key] ?? "", placeholder: L("writeReply"), onChange: (e: any) => setCommentDrafts((d) => ({ ...d, [key]: e.target.value })) }),
        el("button", { className: "button primary", type: "submit" }, L("send")),
      ) : null,
      Array.isArray(c.replies) && c.replies.length ? el("ul", { className: "social-replies" }, c.replies.map((r: AnyMap) => commentBlock(postId, r, true))) : null,
    );
  }

  function postCard(post: AnyMap) {
    const comments = openComments[post.id];
    const editing = Object.hasOwn(editDraft, post.id) && editDraft[post.id] !== undefined && editDraft[post.id] !== null && (editDraft as any).__open === post.id;
    return el("article", { key: post.id, className: "social-post functional-card" + (highlightId === post.id ? " social-highlight" : ""), "data-post-id": post.id },
      el("header", { className: "social-post-head" },
        el("button", { className: "social-author", type: "button", onClick: () => void run(async () => openProfile(post.authorId)) },
          el("span", { className: "social-avatar", "aria-hidden": true }, initials(post.authorName)),
          el("span", null, el("strong", null, post.authorName), el("small", null, post.authorRole === "coach" ? L("roleCoach") : L("roleAthlete"))),
        ),
        el("span", { className: "social-chip" }, L(kindKeys[post.kind] ?? "kindPost")),
        post.source ? el("span", { className: "social-chip social-source" }, post.source === "eco" ? "IRON ECO" : post.source === "arena" ? "IRON ARENA" : post.source === "zero" ? "ZERO EQUIPMENT" : "IRON ATHLETE") : null,
        el("time", null, dateFmt(post.createdAt)),
      ),
      post.imageData ? el("img", { className: "social-photo", src: post.imageData, alt: "" }) : null,
      editing
        ? el("form", { className: "social-edit", onSubmit: (e: any) => { e.preventDefault(); void submitEdit(post); } },
            el("textarea", { "aria-label": L("edit"), value: editDraft[post.id] ?? post.body, maxLength: 600, rows: 3, onChange: (e: any) => setEditDraft((d) => ({ ...d, [post.id]: e.target.value })) }),
            el("button", { className: "button primary", type: "submit" }, L("save")),
            el("button", { className: "button secondary", type: "button", onClick: () => setEditDraft((d) => ({ ...d, [post.id]: post.body, __open: "" })) }, L("cancel")),
          )
        : el("p", { className: "social-body" }, post.body),
      reportFor?.targetType === "post" && reportFor?.targetId === post.id ? reportBox() : null,
      el("div", { className: "social-actions" },
        el("button", { className: "button secondary" + (post.reacted ? " social-active" : ""), type: "button", "aria-pressed": !!post.reacted, "aria-label": L("support"), onClick: () => void toggleReaction(post) }, `♥ ${post.reactions ?? 0}`),
        el("button", { className: "button secondary", type: "button", "aria-label": L("comments"), onClick: () => void run(async () => { if (openComments[post.id]) setOpenComments((p) => ({ ...p, [post.id]: undefined as any })); else await loadComments(post.id); }) }, `${L("comments")} (${post.comments ?? 0})`),
        el("button", { className: "button secondary" + (post.saved ? " social-active" : ""), type: "button", "aria-label": post.saved ? L("unsavePost") : L("savePost"), "aria-pressed": !!post.saved, onClick: () => void toggleSave(post) }, post.saved ? "★" : "☆"),
        el("button", { className: "button secondary", type: "button", onClick: () => void sharePost(post.id) }, L("share")),
        post.owned ? el("button", { className: "button secondary", type: "button", onClick: () => setEditDraft((d) => ({ ...d, [post.id]: post.body, __open: post.id })) }, L("edit")) : null,
        post.owned ? el("button", { className: "button secondary", type: "button", onClick: () => void deletePost(post.id) }, L("del")) : null,
        !post.owned ? el("button", { className: "button secondary", type: "button", onClick: () => openReport("post", post.id) }, L("report")) : null,
      ),
      comments ? el("div", { className: "social-comments" },
        el("ul", null, comments.map((c: AnyMap) => commentBlock(post.id, c, false))),
        el("form", { className: "social-inline-form", onSubmit: (e: any) => { e.preventDefault(); void submitComment(post.id); } },
          el("input", { "aria-label": L("addComment"), value: commentDrafts[post.id] ?? "", placeholder: L("addComment"), onChange: (e: any) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value })) }),
          el("button", { className: "button primary", type: "submit" }, L("send")),
        ),
      ) : null,
    );
  }

  function personCard(person: AnyMap) {
    return el("article", { key: person.id, className: "social-person functional-card" },
      el("div", { className: "social-person-main" },
        person.avatarData ? el("img", { className: "social-avatar social-avatar-img", src: person.avatarData, alt: "" })
          : el("span", { className: "social-avatar", "aria-hidden": true }, initials(person.name)),
        el("div", null,
          el("button", { className: "social-author-link", type: "button", onClick: () => void run(async () => openProfile(person.id)) }, person.name),
          el("small", null, person.role === "coach" ? L("roleCoach") : L("roleAthlete"), person.followers !== undefined ? ` · ${person.followers} ${L("followers")}` : ""),
          person.interests ? el("p", { className: "social-interests" }, person.interests) : null,
          person.bio ? el("p", null, person.bio) : null,
          person.specialty ? el("p", null, `${L("coachSpecialty")}: ${person.specialty}`) : null,
          person.coachBio ? el("p", null, `${L("coachAbout")}: ${person.coachBio}`) : null,
        ),
      ),
      el("div", { className: "social-actions" },
        person.followingMe !== undefined ? el("button", { className: "button secondary", type: "button", "aria-pressed": !!person.followingMe, onClick: () => void toggleFollow(person) }, person.followingMe ? L("unfollow") : L("follow")) : null,
        el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => startConversation(person.id)) }, L("message")),
      ),
    );
  }

  function composer() {
    const snapshot = selectedSnapshot();
    return el("form", { className: "social-composer functional-card", onSubmit: (e: any) => { e.preventDefault(); void publish(); } },
      el("label", null, L("newPost"),
        el("textarea", { "aria-label": L("newPost"), value: composerBody, maxLength: 600, rows: 3, placeholder: L("postPlaceholder"), onChange: (e: any) => setComposerBody(e.target.value) })),
      el("div", { className: "social-composer-row" },
        el("label", null, L("typeLabel"),
          el("select", { "aria-label": L("typeLabel"), value: composerKind, onChange: (e: any) => setComposerKind(e.target.value) },
            Object.entries(kindKeys).map(([v, k]) => el("option", { key: v, value: v }, L(k))))),
        el("label", null, L("sourceLabel"),
          el("select", { "aria-label": L("sourceLabel"), value: composerSource, onChange: (e: any) => void onSourceChange(e.target.value) },
            el("option", { value: "" }, L("sourceNone")),
            el("option", { value: "athlete" }, L("sourceAthlete")),
            el("option", { value: "zero" }, L("sourceZero")),
            el("option", { value: "eco" }, L("sourceEco")),
            el("option", { value: "arena" }, L("sourceArena")),
          )),
      ),
      composerSource ? el("label", null, L("pickRecord"),
        el("select", { "aria-label": L("pickRecord"), value: sourceRecord, onChange: (e: any) => setSourceRecord(e.target.value) },
          el("option", { value: "" }, "—"),
          sourceOptions.map((o) => el("option", { key: o.id, value: o.id }, o.label)),
        )) : null,
      snapshot ? el("p", { className: "social-preview", role: "note" }, snapshot) : null,
      el("p", { className: "social-privacy-note" }, L("privacyNote")),
      composerImage ? el("div", { className: "social-photo-preview" }, el("img", { src: composerImage, alt: "" }),
        el("button", { className: "button secondary", type: "button", onClick: () => setComposerImage("") }, L("removePhoto"))) : null,
      el("div", { className: "social-actions" },
        el("input", { ref: photoInput, type: "file", accept: "image/jpeg,image/png,image/webp", "aria-label": L("photo"), hidden: true, onChange: (e: any) => void onPhotoFile(e.target.files?.[0]) }),
        el("button", { className: "button secondary", type: "button", onClick: () => photoInput.current?.click() }, L("photo")),
        el("button", { className: "button primary", type: "submit", disabled: busy || (!composerBody.trim() && !sourceRecord) }, L("publish")),
      ),
    );
  }

  function feedView() {
    return el("section", { className: "social-section", "aria-label": L("tabFeed") },
      composer(),
      el("div", { className: "social-tabs social-mode-tabs", role: "tablist" },
        el("button", { className: "button secondary" + (feedMode === "global" ? " social-active" : ""), type: "button", role: "tab", "aria-selected": feedMode === "global", onClick: () => { setFeedMode("global"); void loadFeed("global"); } }, L("feedGlobal")),
        el("button", { className: "button secondary" + (feedMode === "following" ? " social-active" : ""), type: "button", role: "tab", "aria-selected": feedMode === "following", onClick: () => { setFeedMode("following"); void loadFeed("following"); } }, L("feedFollowing")),
      ),
      posts.length ? posts.map(postCard) : el("p", { className: "social-empty" }, L("emptyFeed")),
      feedCursor ? el("button", { className: "button secondary", type: "button", disabled: busy, onClick: () => void run(async () => loadFeed(feedMode, feedCursor, true)) }, L("loadMore")) : null,
    );
  }

  function profileView() {
    const p = meProfile;
    if (!p) return el("p", { className: "social-empty" }, L("loading"));
    return el("section", { className: "social-section", "aria-label": L("tabProfile") },
      el("article", { className: "social-profile functional-card" },
        p.avatarData ? el("img", { className: "social-big-avatar", src: p.avatarData, alt: "" }) : el("span", { className: "social-avatar social-big", "aria-hidden": true }, initials(p.name)),
        el("h3", null, p.name),
        el("p", null, p.role === "coach" ? L("roleCoach") : L("roleAthlete")),
        p.bio ? el("p", null, p.bio) : null,
        p.interests ? el("p", { className: "social-interests" }, p.interests) : null,
        el("p", { className: "social-counts" }, `${p.posts ?? 0} ${L("postsWord")} · ${p.followers ?? 0} ${L("followers")} · ${p.following ?? 0} ${L("following")}`),
        el("div", { className: "social-actions" },
          el("button", { className: "button secondary", type: "button", onClick: () => { setTab("settings"); } }, L("tabSettings")),
          el("button", { className: "button secondary", type: "button", onClick: () => void (async () => { try { await navigator.clipboard.writeText(window.location.origin + "/social?user=" + p.id); setFlash(L("linkCopied")); } catch { window.prompt("IRON SOCIAL", window.location.origin + "/social?user=" + p.id); } })() }, L("share")),
        ),
      ),
      el("h3", null, L("myPosts")),
      el("div", { id: "social-my-posts" }, myPostsHolder()),
    );
  }
  const [myPosts, setMyPosts] = useState<AnyMap[]>([]);
  const [myCursor, setMyCursor] = useState<string | null>(null);
  useEffect(() => {
    if (tab !== "profile" || !meProfile?.id) return;
    void (async () => {
      try {
        const data = await get("social/profiles/" + meProfile.id + "/posts?limit=12");
        setMyPosts(data.posts ?? []); setMyCursor(data.nextCursor ?? null);
      } catch { /* profile tab optional */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, meProfile?.id]);
  function myPostsHolder() {
    if (!myPosts.length) return el("p", { className: "social-empty" }, L("emptyFeed"));
    const myId = meProfile?.id ?? "";
    return el("div", null, myPosts.map(postCard),
      myCursor ? el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => { const d = await get("social/profiles/" + myId + "/posts?limit=12&cursor=" + encodeURIComponent(myCursor)); setMyPosts((prev) => [...prev, ...(d.posts ?? [])]); setMyCursor(d.nextCursor ?? null); }) }, L("loadMore")) : null);
  }

  function viewOtherProfile() {
    const p = viewProfile;
    if (!p) return el("p", { className: "social-empty" }, L("loading"));
    if (p.limited) {
      return el("section", { className: "social-section" },
        el("article", { className: "social-profile functional-card" },
          el("span", { className: "social-avatar social-big", "aria-hidden": true }, initials(p.name)),
          el("h3", null, p.name),
          el("p", null, p.role === "coach" ? L("roleCoach") : L("roleAthlete")),
          el("p", null, L("privateProfile")),
        ));
    }
    return el("section", { className: "social-section", "aria-label": p.name },
      el("article", { className: "social-profile functional-card" },
        p.avatarData ? el("img", { className: "social-big-avatar", src: p.avatarData, alt: "" }) : el("span", { className: "social-avatar social-big", "aria-hidden": true }, initials(p.name)),
        el("h3", null, p.name),
        el("p", null, p.role === "coach" ? L("roleCoach") : L("roleAthlete")),
        p.bio ? el("p", null, p.bio) : null,
        p.interests ? el("p", { className: "social-interests" }, p.interests) : null,
        p.specialty ? el("p", null, `${L("coachSpecialty")}: ${p.specialty}`) : null,
        p.coachBio ? el("p", null, `${L("coachAbout")}: ${p.coachBio}`) : null,
        p.role === "coach" ? el("p", null, el("a", { href: "/room" }, L("coachRoom"))) : null,
        el("p", { className: "social-counts" }, `${p.posts ?? 0} ${L("postsWord")} · ${p.followers ?? 0} ${L("followers")} · ${p.following ?? 0} ${L("following")}`),
        p.restricted ? el("p", null, L("restrictedProfile")) : null,
        reportFor?.targetType === "profile" && reportFor?.targetId === p.id ? reportBox() : null,
        el("div", { className: "social-actions" },
          el("button", { className: "button secondary", type: "button", "aria-pressed": !!p.followingMe, onClick: () => void toggleFollow(p) }, p.followingMe ? L("unfollow") : L("follow")),
          el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => startConversation(p.id)) }, L("message")),
          el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => { try { await navigator.clipboard.writeText(window.location.origin + "/social?user=" + p.id); setFlash(L("linkCopied")); } catch { window.prompt("IRON SOCIAL", window.location.origin + "/social?user=" + p.id); } }) }, L("share")),
          el("button", { className: "button secondary", type: "button", onClick: () => void toggleBlock(p) }, L("block")),
          el("button", { className: "button secondary", type: "button", onClick: () => openReport("profile", p.id) }, L("reportProfile")),
        ),
      ),
      p.restricted ? null : el("div", null,
        viewPosts.map(postCard),
        viewCursor ? el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => { const d = await get("social/profiles/" + p.id + "/posts?limit=12&cursor=" + encodeURIComponent(viewCursor)); setViewPosts((prev) => [...prev, ...(d.posts ?? [])]); setViewCursor(d.nextCursor ?? null); }) }, L("loadMore")) : null,
      ),
    );
  }

  function peopleView(role: string) {
    return el("section", { className: "social-section", "aria-label": role === "coach" ? L("tabCoaches") : L("tabAthletes") },
      el("form", { className: "social-search", onSubmit: (e: any) => { e.preventDefault(); setPeopleRole(role); void run(async () => loadPeople(role)); } },
        el("label", null, L("searchName"), el("input", { "aria-label": L("searchName"), value: peopleQuery, onChange: (e: any) => setPeopleQuery(e.target.value) })),
        el("label", null, L("searchInterest"), el("input", { "aria-label": L("searchInterest"), value: peopleInterest, onChange: (e: any) => setPeopleInterest(e.target.value) })),
        el("button", { className: "button primary", type: "submit" }, L("search")),
      ),
      people.length ? people.map(personCard) : el("p", { className: "social-empty" }, L("peopleEmpty")),
    );
  }

  function followingView() {
    return el("section", { className: "social-section", "aria-label": L("tabFollowing") },
      el("p", null, L("followingTabHint")),
      el("h3", null, L("following")),
      followingList.length ? followingList.map((person) => personCard({ ...person, followingMe: true })) : el("p", { className: "social-empty" }, L("peopleEmpty")),
      el("h3", null, L("followers")),
      followersList.length ? followersList.map((person) => personCard(person)) : el("p", { className: "social-empty" }, L("peopleEmpty")),
    );
  }

  function messagesView() {
    return el("section", { className: "social-section", "aria-label": L("tabMessages") },
      el("div", { className: "social-messages-layout" },
        el("div", { className: "social-conv-list" },
          el("form", { className: "social-search", onSubmit: (e: any) => { e.preventDefault(); void loadConversations(); } },
            el("label", null, L("dialogsSearch"), el("input", { "aria-label": L("dialogsSearch"), value: convQuery, onChange: (e: any) => setConvQuery(e.target.value) }))),
          conversations.length ? conversations.map((c: AnyMap) => el("button", {
            key: c.id, type: "button", className: "social-conv" + (activeConv?.id === c.id ? " social-active" : ""),
            onClick: () => void run(async () => openConversation(c)),
          },
            el("span", { className: "social-avatar", "aria-hidden": true }, initials(c.peerName)),
            el("span", { className: "social-conv-main" },
              el("strong", null, c.peerName),
              el("small", null, c.lastBody ?? ""),
              c.lastAt ? el("time", null, dateFmt(c.lastAt)) : null,
            ),
            c.unread > 0 ? el("span", { className: "social-badge", "aria-label": `${c.unread} ${L("unreadWord")}` }, String(c.unread)) : null,
          )) : el("p", { className: "social-empty" }, L("conversationsEmpty")),
        ),
        activeConv ? el("div", { className: "social-thread" },
          el("header", null, el("strong", null, activeConv.peerName ?? "")),
          messagesBefore ? el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => loadMessages(activeConv.id, messagesBefore, true)) }, L("olderMessages")) : null,
          el("ul", { className: "social-message-list" },
            messages.map((m: AnyMap) => el("li", { key: m.id, className: "social-message" + (m.owned ? " social-own" : "") },
              el("p", null, m.body),
              el("time", null, dateFmt(m.createdAt)),
              !m.owned ? el("button", { className: "button secondary social-mini", type: "button", onClick: () => openReport("message", m.id) }, L("report")) : null,
            ))),
          reportFor?.targetType === "message" ? reportBox() : null,
          el("form", { className: "social-inline-form", onSubmit: (e: any) => { e.preventDefault(); void sendMessage(); } },
            el("input", { "aria-label": L("writeMessage"), value: messageDraft, maxLength: 2000, placeholder: L("writeMessage"), onChange: (e: any) => setMessageDraft(e.target.value) }),
            el("button", { className: "button primary", type: "submit", disabled: busy || !messageDraft.trim() }, L("send")),
          ),
        ) : el("p", { className: "social-empty" }, L("conversationsEmpty")),
      ),
    );
  }

  function notifText(n: AnyMap): string {
    const map: Record<string, string> = { follow: "notifFollow", reaction: "notifReaction", comment: "notifComment", reply: "notifReply", message: "notifMessage", event: "notifEvent", moderation: "notifModeration" };
    return `${n.actorName} — ${L(map[n.type] ?? "saved")}`;
  }
  function notificationsView() {
    return el("section", { className: "social-section", "aria-label": L("tabNotifications") },
      el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => { await api("social/notifications/read-all", "POST", {}); await loadNotifications(); await loadOverview(); }, L("saved")) }, L("markAllRead")),
      notifications.length ? el("ul", { className: "social-notif-list" },
        notifications.map((n: AnyMap) => el("li", { key: n.id, className: "social-notif" + (n.readAt ? "" : " social-unread") },
          el("button", { className: "social-notif-btn", type: "button", onClick: () => void run(async () => {
            await api("social/notifications/read", "POST", { id: n.id }).catch(() => null);
            if (n.targetType === "post" && n.targetId) await openPost(n.targetId);
            else if (n.targetType === "conversation" && n.targetId) { setTab("messages"); const conv = conversations.find((c: any) => c.id === n.targetId) ?? { id: n.targetId }; await openConversation(conv); }
            else if (n.targetType === "profile" && n.targetId) await openProfile(n.targetId);
            else setTab("feed");
            await loadNotifications(); await loadOverview();
          }) },
            el("span", null, notifText(n)),
            el("time", null, dateFmt(n.createdAt)),
          ),
        ))) : el("p", { className: "social-empty" }, L("notificationsEmpty")),
      notifCursor ? el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => loadNotifications(notifCursor, true)) }, L("loadMore")) : null,
    );
  }

  function savedView() {
    return el("section", { className: "social-section", "aria-label": L("tabSaved") },
      savedPosts.length ? savedPosts.map(postCard) : el("p", { className: "social-empty" }, L("emptySaved")),
      savedCursor ? el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => loadSaved(savedCursor, true)) }, L("loadMore")) : null,
    );
  }

  function settingsView() {
    const prefRows: [string, string][] = [["follow", "npFollow"], ["reaction", "npReaction"], ["comment", "npComment"], ["message", "npMessage"], ["event", "npEvent"]];
    return el("section", { className: "social-section", "aria-label": L("tabSettings") },
      el("form", { className: "social-settings functional-card", onSubmit: (e: any) => { e.preventDefault(); void run(async () => {
        if (meProfile?.name) await api("account/profile", "PUT", { name: meProfile.name, searchable: formSearchable });
        const payload: AnyMap = { bio: formBio.trim(), interests: formInterests.trim(), visibility: formVisibility };
        if (formAvatarTouched) payload.avatarData = formAvatar;
        await api("social/profile/me", "PUT", payload);
        await loadMe(); await loadOverview();
      }, L("saved")); } },
        el("label", null, L("bioLabel"), el("textarea", { "aria-label": L("bioLabel"), value: formBio, maxLength: 500, rows: 3, onChange: (e: any) => setFormBio(e.target.value) })),
        el("label", null, L("interestsLabel"), el("input", { "aria-label": L("interestsLabel"), value: formInterests, maxLength: 300, onChange: (e: any) => setFormInterests(e.target.value) })),
        el("label", null, L("visibilityLabel"),
          el("select", { "aria-label": L("visibilityLabel"), value: formVisibility, onChange: (e: any) => setFormVisibility(e.target.value) },
            el("option", { value: "public" }, L("visPublic")),
            el("option", { value: "followers" }, L("visFollowers")),
            el("option", { value: "private" }, L("visPrivate")),
          )),
        el("label", { className: "social-check" }, el("input", { type: "checkbox", checked: formSearchable, onChange: (e: any) => setFormSearchable(e.target.checked) }), L("searchableLabel")),
        el("div", { className: "social-avatar-row" },
          formAvatar ? el("img", { className: "social-big-avatar", src: formAvatar, alt: "" }) : el("span", { className: "social-avatar social-big", "aria-hidden": true }, initials(meProfile?.name ?? "?")),
          el("input", { ref: avatarInput, type: "file", accept: "image/jpeg,image/png,image/webp", "aria-label": L("uploadAvatar"), hidden: true, onChange: (e: any) => void onAvatarFile(e.target.files?.[0]) }),
          el("button", { className: "button secondary", type: "button", onClick: () => avatarInput.current?.click() }, L("uploadAvatar")),
          formAvatar ? el("button", { className: "button secondary", type: "button", onClick: () => { setFormAvatar(null); setFormAvatarTouched(true); } }, L("removeAvatar")) : null,
        ),
        el("fieldset", { className: "social-prefs" },
          el("legend", null, L("notifPrefs")),
          prefRows.map(([key, label]) => el("label", { key, className: "social-check" },
            el("input", { type: "checkbox", checked: prefs[key] !== false, onChange: (e: any) => setPrefs((p: AnyMap) => ({ ...p, [key]: e.target.checked })) }), L(label))),
          el("button", { className: "button secondary", type: "button", disabled: busy, onClick: () => void run(async () => { await api("social/prefs", "PUT", { prefs }); }, L("saved")) }, L("save")),
        ),
        el("button", { className: "button primary", type: "submit", disabled: busy }, L("save")),
      ),
      el("section", { className: "functional-card" },
        el("h3", null, L("blockedList")),
        blockedList.length ? blockedList.map((person: AnyMap) => el("div", { key: person.id, className: "social-blocked-row" },
          el("span", null, person.name),
          el("button", { className: "button secondary", type: "button", onClick: () => void run(async () => { await api("social/blocks/" + person.id, "DELETE"); await loadBlocked(); }, L("saved")) }, L("unblock")),
        )) : el("p", { className: "social-empty" }, L("blockedEmpty")),
      ),
    );
  }

  if (!accountId) {
    return el("section", { className: "social-cabinet functional-card", "aria-label": "IRON SOCIAL" },
      el("h2", null, L("title")),
      el("p", null, L("loginNeeded")),
      el("button", { className: "button primary", type: "button", onClick: () => onLogin?.() }, L("login")),
    );
  }

  const tabs: [string, string][] = [
    ["feed", "tabFeed"], ["profile", "tabProfile"], ["athletes", "tabAthletes"], ["coaches", "tabCoaches"],
    ["following", "tabFollowing"], ["messages", "tabMessages"], ["notifications", "tabNotifications"],
    ["saved", "tabSaved"], ["settings", "tabSettings"],
  ];
  const unreadN = overview?.unreadNotifications ?? 0;
  const unreadM = overview?.unreadMessages ?? 0;

  return el("section", { className: "social-cabinet", "data-social": "1" },
    el("header", { className: "social-cabinet-head" },
      el("h2", null, L("title")),
      el("p", null, L("slogan")),
    ),
    error ? el("p", { className: "alert", role: "alert" }, error) : null,
    flash ? el("p", { className: "social-flash", role: "status" }, flash) : null,
    busy ? el("p", { className: "social-loading", role: "status" }, L("loading")) : null,
    el("nav", { className: "social-tabs", "aria-label": "IRON SOCIAL" },
      tabs.map(([key, label]) => el("button", {
        key, type: "button", role: "tab", "aria-selected": tab === key || (key === "profile" && tab === "profile-view"),
        className: "button secondary" + (tab === key || (key === "profile" && tab === "profile-view") ? " social-active" : ""),
        onClick: () => { setTab(key); setReportFor(null); },
      },
        L(label),
        key === "notifications" && unreadN > 0 ? el("span", { className: "social-badge" }, String(unreadN)) : null,
        key === "messages" && unreadM > 0 ? el("span", { className: "social-badge" }, String(unreadM)) : null,
      )),
    ),
    tab === "feed" ? feedView()
      : tab === "profile" ? profileView()
      : tab === "profile-view" ? viewOtherProfile()
      : tab === "athletes" ? peopleView("athlete")
      : tab === "coaches" ? peopleView("coach")
      : tab === "following" ? followingView()
      : tab === "messages" ? messagesView()
      : tab === "notifications" ? notificationsView()
      : tab === "saved" ? savedView()
      : settingsView(),
  );
}
