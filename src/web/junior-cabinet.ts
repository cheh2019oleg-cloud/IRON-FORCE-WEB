import type { FormEvent, createElement, useEffect, useState } from "react";
import { exerciseText, localized } from "./junior-catalog.js";

type ReactApi = { createElement: typeof createElement; useEffect: typeof useEffect; useState: typeof useState };
type LocaleKey = "uk" | "en" | "ru" | "zh-Hant";
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;
interface JuniorCabinetProps { react: ReactApi; t: (key: string) => string; locale: string; api: Api; accountId: string | null; onLogin: () => void; navigate: (path: string) => void }

const L = (locale: string, values: Record<LocaleKey, string>) => values[(["uk", "en", "ru", "zh-Hant"].includes(locale) ? locale : "uk") as LocaleKey];

const tabsDef: { id: string; name: Record<LocaleKey, string> }[] = [
  { id: "overview", name: { uk: "Огляд", en: "Overview", ru: "Обзор", "zh-Hant": "概覽" } },
  { id: "athletes", name: { uk: "Юні спортсмени", en: "Young athletes", ru: "Юные спортсмены", "zh-Hant": "小運動員" } },
  { id: "groups", name: { uk: "Вікові групи", en: "Age groups", ru: "Возрастные группы", "zh-Hant": "年齡分組" } },
  { id: "consent", name: { uk: "Батьківські дозволи", en: "Guardian consent", ru: "Родительские разрешения", "zh-Hant": "監護人同意" } },
  { id: "programs", name: { uk: "Тренувальні програми", en: "Training programs", ru: "Тренировочные программы", "zh-Hant": "訓練計畫" } },
  { id: "catalog", name: { uk: "Каталог вправ", en: "Exercise catalog", ru: "Каталог упражнений", "zh-Hant": "運動目錄" } },
  { id: "calendar", name: { uk: "Календар", en: "Calendar", ru: "Календарь", "zh-Hant": "日曆" } },
  { id: "attendance", name: { uk: "Відвідуваність", en: "Attendance", ru: "Посещаемость", "zh-Hant": "出勤" } },
  { id: "development", name: { uk: "Фізичний розвиток", en: "Physical development", ru: "Физическое развитие", "zh-Hant": "身體發展" } },
  { id: "achievements", name: { uk: "Досягнення", en: "Achievements", ru: "Достижения", "zh-Hant": "成就" } },
  { id: "reports", name: { uk: "Звіти для батьків", en: "Guardian reports", ru: "Отчёты для родителей", "zh-Hant": "監護人報告" } },
  { id: "settings", name: { uk: "Налаштування та безпека", en: "Settings & safety", ru: "Настройки и безопасность", "zh-Hant": "設定與安全" } },
];

const badgeNames: Record<string, Record<LocaleKey, string>> = {
  "first-step": { uk: "Перший спортивний крок", en: "First sports step", ru: "Первый спортивный шаг", "zh-Hant": "第一步運動" },
  "active-week": { uk: "Активний тиждень", en: "Active week", ru: "Активная неделя", "zh-Hant": "活躍的一週" },
  "balance-master": { uk: "Майстер рівноваги", en: "Balance master", ru: "Мастер равновесия", "zh-Hant": "平衡大師" },
  "team-player": { uk: "Командний гравець", en: "Team player", ru: "Командный игрок", "zh-Hant": "團隊球員" },
  "new-move": { uk: "Новий рух", en: "New move", ru: "Новое движение", "zh-Hant": "新動作" },
  "persistence": { uk: "Спортивна наполегливість", en: "Sports persistence", ru: "Спортивное упорство", "zh-Hant": "運動毅力" },
  "friend-of-sport": { uk: "Дружба зі спортом", en: "Friend of sport", ru: "Дружба со спортом", "zh-Hant": "運動之友" },
  "nature-guardian": { uk: "Маленький захисник природи", en: "Little nature guardian", ru: "Маленький защитник природы", "zh-Hant": "小小自然守護者" },
};

const categoryNames: Record<string, Record<LocaleKey, string>> = {
  balance: { uk: "Рівновага", en: "Balance", ru: "Равновесие", "zh-Hant": "平衡" },
  coordination: { uk: "Координація", en: "Coordination", ru: "Координация", "zh-Hant": "協調" },
  general: { uk: "Загальна підготовка", en: "General fitness", ru: "Общая подготовка", "zh-Hant": "一般體能" },
  bodyweight: { uk: "З власною вагою", en: "Bodyweight", ru: "С собственным весом", "zh-Hant": "徒手訓練" },
  mobility: { uk: "Рухливість", en: "Mobility", ru: "Подвижность", "zh-Hant": "活動度" },
  warmup: { uk: "Розминка", en: "Warm-up", ru: "Разминка", "zh-Hant": "熱身" },
  recovery: { uk: "Відновлення", en: "Recovery", ru: "Восстановление", "zh-Hant": "恢復" },
  games: { uk: "Рухливі ігри", en: "Active games", ru: "Подвижные игры", "zh-Hant": "活動遊戲" },
  team: { uk: "Командні активності", en: "Team activities", ru: "Командные активности", "zh-Hant": "團隊活動" },
};

const equipmentNames: Record<string, Record<LocaleKey, string>> = {
  none: { uk: "Без обладнання", en: "No equipment", ru: "Без оборудования", "zh-Hant": "無需器材" },
  ball: { uk: "М'яч / повітряна кулька", en: "Ball / balloon", ru: "Мяч / воздушный шарик", "zh-Hant": "球／氣球" },
  cones: { uk: "Фішки", en: "Cones", ru: "Фишки", "zh-Hant": "錐形筒" },
  rope: { uk: "Скакалка", en: "Jump rope", ru: "Скакалка", "zh-Hant": "跳繩" },
  mat: { uk: "Килимок", en: "Mat", ru: "Коврик", "zh-Hant": "瑜伽墊" },
};
const supervisionNames: Record<string, Record<LocaleKey, string>> = {
  coach: { uk: "Нагляд тренера", en: "Coach supervision", ru: "Наблюдение тренера", "zh-Hant": "教練監督" },
  adult: { uk: "Нагляд дорослого", en: "Adult supervision", ru: "Наблюдение взрослого", "zh-Hant": "成年人監督" },
};
const safetyByCategory: Record<string, Record<LocaleKey, string>> = {
  balance: { uk: "М'яка поверхня, дорослий поруч, без різких рухів.", en: "Soft surface, adult nearby, no sudden movements.", ru: "Мягкая поверхность, взрослый рядом, без резких движений.", "zh-Hant": "柔軟地面，成年人陪同，動作不突兀。" },
  coordination: { uk: "Вільний простір, дистанція між дітьми щонайменше метр.", en: "Open space, at least a meter between children.", ru: "Свободное пространство, дистанция между детьми минимум метр.", "zh-Hant": "場地寬敞，兒童之間至少相隔一公尺。" },
  general: { uk: "Темп помірний, зупинка за втоми чи болю.", en: "Moderate pace; stop on fatigue or pain.", ru: "Темп умеренный, остановка при усталости или боли.", "zh-Hant": "節奏適中，疲勞或疼痛時停止。" },
  bodyweight: { uk: "Техніка понад кількістю повторів, без форсування.", en: "Technique over repetitions; never force.", ru: "Техника важнее повторений, без принуждения.", "zh-Hant": "姿勢重於次數，絕不強迫。" },
  mobility: { uk: "Без пружинення і без болю.", en: "No bouncing and no pain.", ru: "Без пружинения и без боли.", "zh-Hant": "不彈震，避免疼痛。" },
  warmup: { uk: "Починати повільно, поступово пришвидшуватися.", en: "Start slowly and gradually speed up.", ru: "Начинать медленно, постепенно ускоряться.", "zh-Hant": "由緩慢開始，逐漸加速。" },
  recovery: { uk: "Тиха зона, спокійне дихання.", en: "Quiet zone, calm breathing.", ru: "Тихая зона, спокойное дыхание.", "zh-Hant": "安靜區域，平穩呼吸。" },
  games: { uk: "Дотикання лише легкі, зона гри позначена.", en: "Only gentle touches; the play zone is marked.", ru: "Касания только лёгкие, зона игры обозначена.", "zh-Hant": "僅輕觸，遊戲區域有標示。" },
  team: { uk: "Без поштовхів, синхронні рухи за сигналом.", en: "No pushing; synchronized movements on signal.", ru: "Без толчков, синхронные движения по сигналу.", "zh-Hant": "避免推擠，依信號同步動作。" },
};
const stopText: Record<LocaleKey, string> = {
  uk: "Припинити за болю, запаморочення, задишки або за сильного втомлення.", en: "Stop for pain, dizziness, breathlessness or strong fatigue.",
  ru: "Прекратить при боли, головокружении, одышке или сильной усталости.", "zh-Hant": "出現疼痛、眩暈、呼吸困難或極度疲勞時停止。",
};
const easierText: Record<LocaleKey, string> = {
  uk: "Спрощення: почати біля опори, у повільному темпі, з підтримкою дорослого.", en: "Easier: start near a support, slowly, with adult assistance.",
  ru: "Упрощение: начать у опоры, в медленном темпе, с поддержкой взрослого.", "zh-Hant": "簡化：從支撐旁開始，緩慢進行，並由成年人協助。",
};

interface Profile { id: string; nickname: string; ageBand: string; team: string; viewer: string }
interface Invitation { id: string; team: string; state: string; expiresAt: number; permissions: Record<string, boolean> | null; hasLink: boolean }
interface Group { id: string; name: string; ageBand: string; members: number }
interface Program { id: string; title: string; profileId: string | null; groupId: string | null; exerciseIds: string[]; ageBand: string; sessionsDone: number }
interface ExerciseMeta { id: string; bands: string[]; category: string; equipment: string; supervision: string }

export function JuniorCabinet({ react, t, locale, api, accountId, onLogin }: JuniorCabinetProps) {
  const { createElement: el, useEffect, useState } = react;
  const [tab, setTab] = useState("overview");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [catalog, setCatalog] = useState<ExerciseMeta[]>([]);
  const [age, setAge] = useState<{ category: string; isMinor: boolean; ageUnknown: boolean; birthDateSet: boolean } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [entries, setEntries] = useState<{ activity: string; day: string }[]>([]);
  const [support, setSupport] = useState<{ counts: Record<string, number>; permittedActivities: string[] } | null>(null);
  const [observationRows, setObservationRows] = useState<{ kind: string; note: string }[]>([]);
  const [achievements, setAchievements] = useState<{ badge: string }[]>([]);
  const [report, setReport] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [bandFilter, setBandFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const loc = (v: Record<LocaleKey, string>) => L(locale, v);
  const selected = profiles.find((p) => p.id === selectedId) ?? profiles[0] ?? null;

  const run = (action: () => Promise<void>) => { if (busy) return; setFailed(false); setBusy(true); void action().catch(() => setFailed(true)).finally(() => setBusy(false)); };
  const reloadAll = async () => {
    const [prof, inv, grp, prog, cat, ageInfo] = await Promise.all([
      api("junior/profiles") as Promise<{ profiles: Profile[] }>,
      api("junior/invitations").catch(() => ({ invitations: [] })) as Promise<{ invitations: Invitation[] }>,
      api("junior/groups").catch(() => ({ groups: [] })) as Promise<{ groups: Group[] }>,
      api("junior/programs").catch(() => ({ programs: [] })) as Promise<{ programs: Program[] }>,
      api("junior/catalog").catch(() => ({ exercises: [] })) as Promise<{ exercises: ExerciseMeta[] }>,
      api("account/age").catch(() => null) as Promise<any>,
    ]);
    setProfiles(prof.profiles); setInvitations(inv.invitations); setGroups(grp.groups); setPrograms(prog.programs); setCatalog(cat.exercises); setAge(ageInfo);
    if (!selectedId && prof.profiles[0]) setSelectedId(prof.profiles[0].id);
  };
  useEffect(() => {
    if (!accountId) return;
    run(reloadAll);
    const params = new URLSearchParams(window.location.search);
    const token = params.get("guardianInvite");
    if (token && /^[0-9a-f]{32}$/.test(token)) {
      sessionStorage.setItem("ironJuniorInvite", token);
      setTab("consent");
      void api(`junior/invitations/link/${token}`).catch(() => null).then(() => run(reloadAll));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);
  useEffect(() => {
    if (!selected) return;
    run(async () => {
      const [act, sup, obs, ach] = await Promise.all([
        api(`junior/profiles/${selected.id}/activity`).catch(() => ({ entries: [] })) as Promise<any>,
        api(`junior/profiles/${selected.id}/coach-support`).catch(() => null) as Promise<any>,
        api(`junior/profiles/${selected.id}/observations`).catch(() => ({ observations: [] })) as Promise<any>,
        api(`junior/profiles/${selected.id}/achievements`).catch(() => ({ achievements: [] })) as Promise<any>,
      ]);
      setEntries(act.entries ?? []); setSupport(sup); setObservationRows(obs.observations ?? []); setAchievements(ach.achievements ?? []);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, tab]);

  if (!accountId) {
    return el("div", { className: "module-dashboard junior-cabinet" },
      el("p", null, loc({ uk: "Увійдіть, щоб відкрити кабінет IRON JUNIOR як тренер або законний представник.", en: "Sign in to open the IRON JUNIOR cabinet as a coach or guardian.", ru: "Войдите, чтобы открыть кабинет IRON JUNIOR как тренер или законный представитель.", "zh-Hant": "請以教練或監護人身分登入開啟 IRON JUNIOR 櫃檯。" })),
      el("button", { className: "button primary", onClick: onLogin }, t("join")));
  }
  const submit = (action: (data: FormData) => Promise<void>) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    run(async () => { await action(data); form.reset(); await reloadAll(); });
  };
  const btn = (label: string, perform: () => Promise<void>, cls = "button secondary") => el("button", { className: cls, type: "button", disabled: busy, onClick: () => run(perform) }, label);
  const field = (label: string, name: string, type = "text", maxLength?: number, required = true) => el("label", null, label,
    el("input", { type, name, required, maxLength, ...(maxLength === 2 ? { pattern: "[A-Z]{2}" } : {}) }));
  const form = (handler: (data: FormData) => Promise<void>, ...children: any[]) => el("form", { className: "functional-fieldset", onSubmit: submit(handler) }, ...children);
  const send = (label: string) => el("button", { className: "button primary", disabled: busy }, label);
  const bandLabel = (b: string) => ({ under6: loc({ uk: "до 6 років", en: "under 6", ru: "до 6 лет", "zh-Hant": "6歲以下" }), "6-8": "6–8", "9-11": "9–11", "12-14": "12–14", "15-17": "15–17" } as Record<string, string>)[b] ?? b;

  const loadReport = () => selected && api(`junior/profiles/${selected.id}/guardian-report`).then((r: any) => setReport(r));
  const reloadSelected = async () => { setEntries((await api(`junior/profiles/${selected!.id}/activity`).catch(() => ({ entries: [] })) as any).entries ?? []); };

  let body: any = null;
  if (tab === "overview") {
    body = el("div", null,
      el("p", null, loc({ uk: "IRON JUNIOR — закриті профілі дітей до 12 років: лише тренер команди та законний представник із чинною згодою бачать дані. Публічних профілів дітей не існує.", en: "IRON JUNIOR — private profiles for children under 12: only the team coach and a guardian with active consent can see data. There are no public child profiles.", ru: "IRON JUNIOR — закрытые профили детей до 12 лет: данные видят только тренер команды и законный представитель с действующим согласием. Публичных профилей детей не существует.", "zh-Hant": "IRON JUNIOR 設有未滿12歲兒童的私人檔案：僅團隊教練與具有效同意的監護人可查看資料，不設兒童公開檔案。" })),
      el("div", { className: "junior-grid" },
        el("article", { className: "functional-card" }, el("h3", null, loc({ uk: "Вікова категорія вашого акаунта", en: "Your account age category", ru: "Возрастная категория вашего аккаунта", "zh-Hant": "您的帳戶年齡類別" })),
          el("p", null, age ? `${age.category} · ${age.birthDateSet ? loc({ uk: "дату народження задано", en: "birth date set", ru: "дата рождения задана", "zh-Hant": "已設定出生日期" }) : loc({ uk: "дату не задано — функції з віковими обмеженнями закрито", en: "birth date missing — age-restricted features are closed", ru: "дата не задана — функции с возрастными ограничениями закрыты", "zh-Hant": "尚未設定出生日期——年齡受限功能已關閉" })}` : "—")),
        el("article", { className: "functional-card" }, el("h3", null, loc({ uk: "Профілі", en: "Profiles", ru: "Профили", "zh-Hant": "檔案" })), el("p", null, String(profiles.length))),
        el("article", { className: "functional-card" }, el("h3", null, loc({ uk: "Вікові групи", en: "Age groups", ru: "Возрастные группы", "zh-Hant": "年齡分組" })), el("p", null, String(groups.length))),
        el("article", { className: "functional-card" }, el("h3", null, loc({ uk: "Програми", en: "Programs", ru: "Программы", "zh-Hant": "訓練計畫" })), el("p", null, String(programs.length))),
        el("article", { className: "functional-card" }, el("h3", null, loc({ uk: "Запрошення", en: "Invitations", ru: "Приглашения", "zh-Hant": "邀請" })), el("p", null, String(invitations.length))),
      ));
  } else if (tab === "athletes") {
    body = el("div", null,
      profiles.length ? profiles.map((p) => el("article", { className: "functional-card junior-athlete" + (selected?.id === p.id ? " junior-selected" : ""), key: p.id },
        el("h3", null, p.nickname), el("p", null, p.team, " · ", bandLabel(p.ageBand), " · ", loc({ uk: "вік у захищеному профілі", en: "age kept in the protected profile", ru: "возраст в защищённом профиле", "zh-Hant": "年齡保存在受保護檔案中" })),
        el("button", { className: "button secondary", type: "button", onClick: () => setSelectedId(p.id) }, loc({ uk: "Обрати", en: "Select", ru: "Выбрать", "zh-Hant": "選取" }))))
        : el("p", { className: "help-text" }, loc({ uk: "Закритих профілів ще немає. Створення — через запрошення законного представника у розділі дозволів.", en: "No private profiles yet. Creation happens through a guardian invitation in the consent section.", ru: "Закрытых профилей пока нет. Создание — через приглашение законного представителя в разделе разрешений.", "zh-Hant": "尚無私人檔案。請透過同意區的監護人邀請建立。" })));
  } else if (tab === "groups") {
    body = el("div", null,
      form(async (data) => { await api("junior/groups", "POST", { name: data.get("name"), ageBand: data.get("ageBand"), roomId: data.get("roomId") || null }); },
        field(loc({ uk: "Назва групи", en: "Group name", ru: "Название группы", "zh-Hant": "分組名稱" }), "name", "text", 80),
        el("label", null, loc({ uk: "Вікова категорія", en: "Age category", ru: "Возрастная категория", "zh-Hant": "年齡類別" }),
          el("select", { name: "ageBand" }, ...["under6", "6-8", "9-11", "12-14", "15-17"].map((b) => el("option", { key: b, value: b }, bandLabel(b))))),
        field(loc({ uk: "Кімната команди (необов'язково)", en: "Team room (optional)", ru: "Комната команды (необязательно)", "zh-Hant": "團隊房間（選填）" }), "roomId", "text", 36, false),
        send(loc({ uk: "Створити групу", en: "Create group", ru: "Создать группу", "zh-Hant": "建立分組" }))),
      ...groups.map((g) => el("article", { className: "functional-card", key: g.id },
        el("h3", null, g.name), el("p", null, bandLabel(g.ageBand), " · ", loc({ uk: "учасників", en: "members", ru: "участников", "zh-Hant": "成員" }), ": ", String(g.members)),
        form(async (data) => { await api(`junior/groups/${g.id}/members`, "POST", { kind: data.get("kind"), memberId: data.get("memberId") }); },
          el("select", { name: "kind" }, el("option", { value: "profile" }, loc({ uk: "Закритий профіль дитини", en: "Private child profile", ru: "Закрытый профиль ребёнка", "zh-Hant": "兒童私人檔案" })), el("option", { value: "user" }, loc({ uk: "Підлітковий акаунт (ID)", en: "Teen account (ID)", ru: "Подростковый аккаунт (ID)", "zh-Hant": "青少年帳戶（ID）" }))),
          field(loc({ uk: "ID учасника", en: "Member ID", ru: "ID участника", "zh-Hant": "成員 ID" }), "memberId", "text", 36),
          send(loc({ uk: "Додати учасника", en: "Add member", ru: "Добавить участника", "zh-Hant": "加入成員" }))))));
  } else if (tab === "consent") {
    body = el("div", null,
      el("p", { className: "help-text" }, loc({ uk: "Рівень перевірки: тренер запрошує законного представника; згода фіксується з версією умов і окремими дозволами, оператор підтверджує повноваження. Підтвердження пошти не є документальною перевіркою батьківства. Після відкликання доступ тренера припиняється негайно, а дані профілю видаляються з активної бази.", en: "Verification level: the coach invites the guardian; consent is recorded with its version and separate permissions, and the operator confirms authority. Email confirmation is not documentary proof of parenthood. After withdrawal, coach access stops immediately and profile data is removed from the live database.", ru: "Уровень проверки: тренер приглашает законного представителя; согласие фиксируется с версией условий и отдельными разрешениями, оператор подтверждает полномочия. Подтверждение почты не является документальной проверкой родительства. После отзыва доступ тренера прекращается немедленно, а данные профиля удаляются из рабочей базы.", "zh-Hant": "驗證等級：由教練邀請監護人，同意會記錄版本與各項權限，並由營運方確認授權。電子郵件驗證並非親屬關係的文件查核。撤回後教練存取立即終止，檔案資料亦自運作資料庫移除。" })),
      profiles.length === 0 && form(async (data) => {
        await api("junior/invitations", "POST", { roomId: data.get("roomId"), guardianId: data.get("guardianId") });
      },
        field(loc({ uk: "Кімната команди (ID)", en: "Team room (ID)", ru: "Комната команды (ID)", "zh-Hant": "團隊房間（ID）" }), "roomId", "text", 36),
        field(loc({ uk: "ID законного представника", en: "Guardian ID", ru: "ID законного представителя", "zh-Hant": "監護人 ID" }), "guardianId", "text", 36),
        send(loc({ uk: "Запросити представника", en: "Invite guardian", ru: "Пригласить представителя", "zh-Hant": "邀請監護人" }))),
      linkUrl && el("p", null, el("code", null, linkUrl)),
      ...invitations.map((inv) => el("article", { className: "functional-card", key: inv.id },
        el("h3", null, inv.team), el("p", null, inv.state, inv.permissions ? ` · ${Object.entries(inv.permissions).filter(([, v]) => v).map(([k]) => k).join(", ")}` : ""),
        el("button", { className: "button secondary", type: "button", disabled: busy, onClick: () => run(async () => {
          const r = await api(`junior/invitations/${inv.id}/link`, "POST", {}) as any;
          setLinkUrl(`${window.location.origin}${r.path}`);
        }) }, loc({ uk: "Створити захищене посилання", en: "Create secure link", ru: "Создать защищённую ссылку", "zh-Hant": "建立安全連結" })),
        inv.state === "invited" && form(async (data) => {
          const permissions: Record<string, boolean> = {};
          for (const c of ["profile", "attendance", "progress", "coach-notes", "achievements", "schedule"]) permissions[c] = data.get(`perm-${c}`) === "on";
          await api(`junior/invitations/${inv.id}/consent`, "POST", { consentVersion: "junior-2026-12-07", consent: true, jurisdiction: data.get("jurisdiction"), permissions });
          sessionStorage.removeItem("ironJuniorInvite");
        },
          el("a", { href: "/privacy", target: "_blank", rel: "noopener" }, t("privacyPolicy") ?? "Privacy"),
          field(loc({ uk: "Країна (2 літери)", en: "Country (2 letters)", ru: "Страна (2 буквы)", "zh-Hant": "國家（2字母）" }), "jurisdiction", "text", 2),
          ...["profile", "attendance", "progress", "coach-notes", "achievements", "schedule"].map((c) => el("label", { key: c }, el("input", { type: "checkbox", name: `perm-${c}`, defaultChecked: true }), c)),
          send(loc({ uk: "Надати згоду", en: "Give consent", ru: "Дать согласие", "zh-Hant": "同意" }))),
        inv.state === "review" && el("p", null, loc({ uk: "Очікує підтвердження оператора.", en: "Awaiting operator confirmation.", ru: "Ожидает подтверждения оператора.", "zh-Hant": "等待營運方確認。" })),
        inv.state === "verified" && form(async (data) => {
          await api(`junior/invitations/${inv.id}/profile`, "POST", { nickname: data.get("nickname"), birthDate: data.get("birthDate") });
        },
          field(loc({ uk: "Псевдонім дитини", en: "Child nickname", ru: "Псевдоним ребёнка", "zh-Hant": "兒童暱稱" }), "nickname", "text", 40),
          field(loc({ uk: "Дата народження", en: "Date of birth", ru: "Дата рождения", "zh-Hant": "出生日期" }), "birthDate", "date"),
          send(loc({ uk: "Створити закритий профіль", en: "Create private profile", ru: "Создать закрытый профиль", "zh-Hant": "建立私人檔案" }))),
        btn(loc({ uk: "Відкликати згоду", en: "Withdraw consent", ru: "Отозвать согласие", "zh-Hant": "撤回同意" }), async () => { await api(`junior/invitations/${inv.id}`, "DELETE"); await reloadAll(); }))));
  } else if (tab === "programs") {
    const available = selected ? catalog.filter((e) => e.bands.includes(selected.ageBand)) : catalog;
    body = el("div", null,
      el("p", { className: "help-text" }, loc({ uk: "Безпечні програми лише з елементів каталогу за віковою смугою. Програми схуднення, голодування, тренувань через біль та дорослих силових нормативів відхиляються сервером.", en: "Safe programs use catalog exercises for the age band only. Weight-loss, fasting, train-through-pain and adult strength programs are rejected by the server.", ru: "Безопасные программы — только из каталога по возрастной группе. Программы похудения, голодания, тренировок через боль и взрослых силовых нормативов отклоняются сервером.", "zh-Hant": "安全計畫僅使用該年齡層目錄中的運動。減重、禁食、忍痛訓練與成人力量標準都會被伺服器拒絕。" })),
      form(async (data) => {
        const ids = available.filter((e) => data.get(`ex-${e.id}`) === "on").map((e) => e.id);
        await api("junior/programs", "POST", { title: data.get("title"), profileId: selected?.id, exerciseIds: ids });
      },
        field(loc({ uk: "Назва програми", en: "Program title", ru: "Название программы", "zh-Hant": "計畫名稱" }), "title", "text", 120),
        el("div", { className: "junior-grid" }, ...available.slice(0, 24).map((e) => el("label", { key: e.id }, el("input", { type: "checkbox", name: `ex-${e.id}` }), exerciseText(e.id) ? localized(exerciseText(e.id)!.name, locale) : e.id))),
        send(loc({ uk: "Створити безпечну програму", en: "Create safe program", ru: "Создать безопасную программу", "zh-Hant": "建立安全計畫" }))),
      ...programs.map((p) => el("article", { className: "functional-card", key: p.id },
        el("h3", null, p.title), el("p", null, bandLabel(p.ageBand), " · ", loc({ uk: "занять виконано", en: "sessions done", ru: "занятий выполнено", "zh-Hant": "已完成課程" }), ": ", String(p.sessionsDone), " · ", p.exerciseIds.join(", ")),
        btn(loc({ uk: "Позначити заняття виконаним", en: "Mark session done", ru: "Отметить занятие выполненным", "zh-Hant": "標記課程完成" }), async () => { await api(`junior/programs/${p.id}/session`, "POST", {}); await reloadAll(); if (selected) await reloadSelected(); }))));
  } else if (tab === "catalog") {
    const filtered = catalog.filter((e) => (bandFilter === "all" || e.bands.includes(bandFilter)) && (catFilter === "all" || e.category === catFilter));
    body = el("div", null,
      el("div", { className: "junior-chips" },
        el("select", { value: bandFilter, onChange: (e: any) => setBandFilter(e.currentTarget.value) },
          el("option", { value: "all" }, loc({ uk: "Усі вікові категорії", en: "All age categories", ru: "Все возрастные категории", "zh-Hant": "全部年齡類別" })),
          ...["under6", "6-8", "9-11", "12-14", "15-17"].map((b) => el("option", { key: b, value: b }, bandLabel(b)))),
        el("select", { value: catFilter, onChange: (e: any) => setCatFilter(e.currentTarget.value) },
          el("option", { value: "all" }, loc({ uk: "Усі категорії", en: "All categories", ru: "Все категории", "zh-Hant": "全部類別" })),
          ...Object.keys(categoryNames).map((c) => el("option", { key: c, value: c }, loc(categoryNames[c]))))),
      el("div", { className: "junior-grid" }, ...filtered.map((e) => {
        const tx = exerciseText(e.id);
        return el("article", { className: "functional-card junior-exercise", key: e.id },
          el("h3", null, tx ? localized(tx.name, locale) : e.id),
          el("p", { className: "help-text" }, loc(categoryNames[e.category] ?? { uk: e.category, en: e.category, ru: e.category, "zh-Hant": e.category }), " · ", e.bands.map(bandLabel).join(", ")),
          tx && el("p", null, localized(tx.desc, locale)),
          tx && el("p", null, el("strong", null, loc({ uk: "Техніка: ", en: "Technique: ", ru: "Техника: ", "zh-Hant": "技巧：" })), localized(tx.technique, locale)),
          el("p", null, el("strong", null, loc({ uk: "Обладнання: ", en: "Equipment: ", ru: "Оборудование: ", "zh-Hant": "器材：" })), loc(equipmentNames[e.equipment] ?? { uk: e.equipment, en: e.equipment, ru: e.equipment, "zh-Hant": e.equipment }), " · ", loc(supervisionNames[e.supervision] ?? { uk: e.supervision, en: e.supervision, ru: e.supervision, "zh-Hant": e.supervision })),
          el("p", null, el("strong", null, loc({ uk: "Безпека: ", en: "Safety: ", ru: "Безопасность: ", "zh-Hant": "安全：" })), loc(safetyByCategory[e.category] ?? safetyByCategory.general)),
          el("p", null, localized([easierText.uk, easierText.en, easierText.ru, easierText["zh-Hant"]], locale)),
          el("p", null, loc(stopText)));
      })));
  } else if (tab === "calendar") {
    body = el("div", null,
      el("p", { className: "help-text" }, loc({ uk: "Розклад занять команди ведеться в COACH CENTER та кімнатах IRON ROOM; тут показано найближчі заняття кімнати обраного профілю.", en: "The team schedule lives in COACH CENTER and IRON ROOM rooms; upcoming sessions of the selected profile's room are shown here.", ru: "Расписание занятий ведётся в COACH CENTER и комнатах IRON ROOM; здесь показаны ближайшие занятия комнаты выбранного профиля.", "zh-Hant": "團隊課程表存於 COACH CENTER 與 IRON ROOM 房間；此處顯示所選檔案房間的近期課程。" })),
      btn(loc({ uk: "Завантажити розклад і звіт", en: "Load schedule & report", ru: "Загрузить расписание и отчёт", "zh-Hant": "載入課程表與報告" }), async () => { await loadReport(); }),
      report?.schedule && el("ul", null, ...report.schedule.map((s: any) => el("li", { key: s.id }, s.title, " · ", new Date(s.startsAt).toLocaleString(locale === "uk" ? "uk-UA" : locale === "zh-Hant" ? "zh-Hant" : locale)))));
  } else if (tab === "attendance") {
    body = el("div", null,
      selected && form(async (data) => {
        await api(`junior/profiles/${selected.id}/activity`, "POST", { activity: data.get("activity"), day: data.get("day") });
        await reloadSelected();
      },
        el("label", null, loc({ uk: "Активність", en: "Activity", ru: "Активность", "zh-Hant": "活動" }),
          el("select", { name: "activity" }, ...["active-play", "coordination", "movement-skills", "bodyweight-basics"].map((a) => el("option", { key: a, value: a }, a)))),
        field(loc({ uk: "Дата", en: "Date", ru: "Дата", "zh-Hant": "日期" }), "day", "date"),
        send(loc({ uk: "Відмітити участь", en: "Record participation", ru: "Отметить участие", "zh-Hant": "記錄參與" }))),
      ...entries.slice(0, 30).map((e, i) => el("p", { key: i }, e.day, " · ", e.activity)));
  } else if (tab === "development") {
    body = el("div", null,
      support && el("p", null, Object.entries(support.counts).map(([k, v]) => `${k}: ${v}`).join(" · ")),
      form(async (data) => {
        await api(`junior/profiles/${selected!.id}/observations`, "POST", { kind: data.get("kind"), note: data.get("note") });
        setObservationRows((await api(`junior/profiles/${selected!.id}/observations`) as any).observations ?? []);
      },
        el("label", null, loc({ uk: "Спостереження тренера", en: "Coach observation", ru: "Наблюдение тренера", "zh-Hant": "教練觀察" }),
          el("select", { name: "kind" }, ...["participation", "balance", "coordination", "mobility", "controlled-movement", "endurance", "teamwork"].map((k) => el("option", { key: k, value: k }, k)))),
        field(loc({ uk: "Коментар (необов'язково)", en: "Comment (optional)", ru: "Комментарий (необязательно)", "zh-Hant": "備註（選填）" }), "note", "text", 500, false),
        send(loc({ uk: "Зберегти спостереження", en: "Save observation", ru: "Сохранить наблюдение", "zh-Hant": "儲存觀察" }))),
      ...observationRows.map((o, i) => el("p", { key: i }, o.kind, o.note ? ` — ${o.note}` : "")));
  } else if (tab === "achievements") {
    body = el("div", null,
      el("div", { className: "junior-grid" }, ...Object.entries(badgeNames).map(([id, name]) => {
        const earned = achievements.some((a) => a.badge === id);
        return el("article", { className: "functional-card junior-badge" + (earned ? " junior-earned" : ""), key: id }, el("h3", null, loc(name)), el("p", null, earned ? "★" : "☆"));
      })),
      form(async (data) => {
        await api(`junior/profiles/${selected!.id}/achievements`, "POST", { badge: data.get("badge") });
        setAchievements((await api(`junior/profiles/${selected!.id}/achievements`) as any).achievements ?? []);
      },
        el("select", { name: "badge" }, el("option", { value: "nature-guardian" }, loc(badgeNames["nature-guardian"])), el("option", { value: "team-player" }, loc(badgeNames["team-player"]))),
        send(loc({ uk: "Вручити відзнаку", en: "Award badge", ru: "Вручить награду", "zh-Hant": "頒發徽章" }))));
  } else if (tab === "reports") {
    body = el("div", null,
      btn(loc({ uk: "Сформувати звіт для представника", en: "Build guardian report", ru: "Сформировать отчёт для представителя", "zh-Hant": "產生監護人報告" }), async () => { await loadReport(); }),
      report && el("div", null,
        el("p", null, el("strong", null, report.profile.nickname), " · ", bandLabel(report.profile.ageBand)),
        el("p", null, loc({ uk: "Відвідуваність (занять/активностей)", en: "Attendance (recorded activities)", ru: "Посещаемость (записанных активностей)", "zh-Hant": "出勤（已記錄活動）" }), ": ", String(report.attendance.total), " · ", Object.entries(report.attendance.counts).map(([k, v]: any) => `${k}: ${v}`).join(", ")),
        report.program && el("p", null, loc({ uk: "Активна програма", en: "Active program", ru: "Активная программа", "zh-Hant": "進行中的計畫" }), ": ", report.program.title, " · ", String(report.program.sessionsDone)),
        el("p", null, loc({ uk: "Відзнаки", en: "Badges", ru: "Награды", "zh-Hant": "徽章" }), ": ", report.achievements.map((a: any) => loc(badgeNames[a.badge] ?? { uk: a.badge, en: a.badge, ru: a.badge, "zh-Hant": a.badge })).join(", ") || "—"),
        el("p", null, loc({ uk: "Коментарі тренера", en: "Coach comments", ru: "Комментарии тренера", "zh-Hant": "教練評語" }), ": ", report.observations.map((o: any) => o.note || o.kind).join("; ") || "—"),
        el("p", null, loc({ uk: "Статус дозволів", en: "Permission status", ru: "Статус разрешений", "zh-Hant": "權限狀態" }), ": ", Object.entries(report.permissions).map(([k, v]: any) => `${k}=${v}`).join(", ")),
        el("p", { className: "help-text" }, loc({ uk: "Рекомендація: регулярні рухливі ігри та активний відпочинок під наглядом дорослих корисніші за навантаження заради результату.", en: "Recommendation: regular active play and outdoor activity under adult supervision help more than load for results.", ru: "Рекомендация: регулярные подвижные игры и активный отдых под наблюдением взрослых полезнее нагрузки ради результата.", "zh-Hant": "建議：在成年人監督下定期活動遊戲與戶外活動，比追求表現的負荷更有益。" }))));
  } else if (tab === "settings") {
    body = el("div", null,
      el("p", null, loc({ uk: "Єдине джерело дати народження — захищений запис вашого акаунта. Зміна року у AI-профілі не змінює вікову категорію.", en: "The single source of birth date is the protected record of your account. Changing the year in the AI profile does not change your age category.", ru: "Единый источник даты рождения — защищённая запись вашего аккаунта. Изменение года в AI-профиле не меняет возрастную категорию.", "zh-Hant": "出生日期的唯一來源是您帳戶的受保護記錄。在 AI 檔案中更改年份不會改變您的年齡類別。" })),
      age && !age.birthDateSet && form(async (data) => {
        await api("account/birth-date", "POST", { birthDate: data.get("birthDate"), jurisdiction: data.get("jurisdiction") });
        setAge((await api("account/age")) as any);
      },
        field(loc({ uk: "Дата народження", en: "Date of birth", ru: "Дата рождения", "zh-Hant": "出生日期" }), "birthDate", "date"),
        field(loc({ uk: "Країна (2 літери, для підлітків)", en: "Country (2 letters, teens)", ru: "Страна (2 буквы, для подростков)", "zh-Hant": "國家（2字母，青少年適用）" }), "jurisdiction", "text", 2, false),
        send(loc({ uk: "Дозаповнити дату", en: "Add birth date", ru: "Заполнить дату", "zh-Hant": "補上出生日期" }))),
      age?.birthDateSet && form(async (data) => {
        await api("account/birth-date", "POST", { birthDate: data.get("birthDate"), jurisdiction: data.get("jurisdiction"), confirmCorrection: true });
        setAge((await api("account/age")) as any);
      },
        field(loc({ uk: "Виправлена дата народження", en: "Corrected birth date", ru: "Исправленная дата рождения", "zh-Hant": "更正出生日期" }), "birthDate", "date"),
        field(loc({ uk: "Країна (2 літери, для підлітків)", en: "Country (2 letters, teens)", ru: "Страна (2 буквы, для подростков)", "zh-Hant": "國家（2字母，青少年適用）" }), "jurisdiction", "text", 2, false),
        send(loc({ uk: "Підтвердити виправлення (журналюється)", en: "Confirm correction (logged)", ru: "Подтвердить исправление (журналируется)", "zh-Hant": "確認更正（記錄在案）" }))),
      el("p", { className: "help-text" }, loc({ uk: "Реклама для дітей відсутня, геолокація не публикується, приватні повідомлення закритим профілям недоступні. Дані дітей не передаються зовнішнім мовним моделям.", en: "No advertising to children, no published geolocation, no direct messages to private profiles. Children's data is never sent to external language models.", ru: "Рекламы для детей нет, геолокация не публикуется, личные сообщения закрытым профилям недоступны. Данные детей не передаются внешним языковым моделям.", "zh-Hant": "不向兒童投放廣告、不公開定位、私人訊息無法傳送至私人檔案。兒童資料絕不傳送至外部語言模型。" })));
  }

  return el("div", { className: "module-dashboard junior-cabinet" },
    el("div", { className: "junior-tabs" }, ...tabsDef.map((tb) => el("button", {
      key: tb.id, type: "button", className: "button secondary junior-tab" + (tab === tb.id ? " junior-selected" : ""),
      onClick: () => setTab(tb.id),
    }, loc(tb.name)))),
    failed && el("p", { role: "alert", className: "error" }, loc({ uk: "Дію не виконано. Оновіть розділ і перевірте доступ чи стан згоди.", en: "The action failed. Refresh the section and check access or consent state.", ru: "Действие не выполнено. Обновите раздел и проверьте доступ или состояние согласия.", "zh-Hant": "操作未完成。請重新整理並檢查存取權或同意狀態。" })),
    selected && tab !== "athletes" && tab !== "overview" && tab !== "settings" && tab !== "consent" && tab !== "catalog" && el("p", { className: "help-text" },
      loc({ uk: "Обраний профіль", en: "Selected profile", ru: "Выбранный профиль", "zh-Hant": "所選檔案" }), ": ", selected.nickname, " · ", bandLabel(selected.ageBand)),
    body);
}
