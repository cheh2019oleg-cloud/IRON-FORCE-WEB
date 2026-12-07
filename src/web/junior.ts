import type { createElement, FormEvent, SyntheticEvent, useEffect, useState } from "react";

export type JuniorReact = { createElement: typeof createElement; useEffect: typeof useEffect; useState: typeof useState };
type React = JuniorReact;
type Locale = "uk" | "en" | "ru" | "zh-Hant";
type Policy = { enabled: boolean; ageRequired: boolean; consentVersion: string };
type Viewer = { id: string; role: string };
type Invite = { id: string; team: string; state: "invited" | "review" | "verified" };
type Profile = { id: string; nickname: string; ageBand: string; team: string; viewer: "guardian" | "coach" };
type Review = { id: string; team: string; coachId: string; guardianId: string; jurisdiction: string };
type Room = { id: string; title: string; owned: number };
type Activity = "active-play" | "coordination" | "movement-skills" | "bodyweight-basics";
type Observation = "participation" | "balance" | "coordination" | "controlled-movement";
type Report = { permittedActivities: Activity[]; observations: Observation[]; counts: Record<Activity, number> };
type Entry = { activity: Activity; day: string };

const labels = {
  birth: ["Дата народження", "Date of birth", "Дата рождения", "出生日期"],
  country: ["Країна проживання (дві літери ISO)", "Country of residence (two-letter ISO code)", "Страна проживания (две буквы ISO)", "居住國家（兩字母 ISO 代碼）"],
  private: ["Закритий кабінет дитини веде законний представник. Доступ тренера діє лише для його команди за підтвердженою згодою.", "The guardian manages the child's private profile. Confirmed consent limits the coach's access to their own team.", "Закрытый кабинет ребёнка ведёт законный представитель. Доступ тренера действует в его команде при подтверждённом согласии.", "由法定監護人管理兒童的私人檔案。教練僅能依已核實同意存取所屬隊伍的資料。"],
  required: ["Вкажіть коректну дату народження.", "Enter a valid date of birth.", "Укажите правильную дату рождения.", "請輸入有效出生日期。"],
  invitation: ["До 12 років потрібні запрошення тренера та підтверджена згода представника.", "Under 12, a coach invitation and verified guardian consent are required.", "До 12 лет нужны приглашение тренера и подтверждённое согласие представителя.", "未滿 12 歲須有教練邀請及經核實的監護人同意。"],
  consentRequired: ["Для цього віку і країни потрібна підтверджена згода представника.", "Your age and country require verified guardian consent.", "Для этого возраста и страны требуется подтверждённое согласие представителя.", "此年齡及國家需要經核實的監護人同意。"],
  adultCoach: ["Акаунт тренера доступний повнолітнім.", "A coach account is available to adults.", "Аккаунт тренера доступен совершеннолетним.", "教練帳戶僅供成年人使用。"],
  guardianId: ["ID представника", "Guardian ID", "ID представителя", "監護人 ID"],
  room: ["Команда IRON ROOM", "IRON ROOM team", "Команда IRON ROOM", "IRON ROOM 隊伍"],
  invite: ["Запросити представника", "Invite guardian", "Пригласить представителя", "邀請監護人"],
  invitations: ["Запрошення", "Invitations", "Приглашения", "邀請"],
  consent: ["Я є законним представником і погоджуюсь на закритий профіль та обмежений доступ тренера команди. Згоду можу відкликати в будь-який час.", "I am the legal guardian and consent to a private profile and limited access for this team's coach. I can withdraw consent at any time.", "Я законный представитель и согласен на закрытый профиль и ограниченный доступ тренера команды. Согласие можно отозвать в любой момент.", "我是法定監護人，同意建立私人檔案並授予該隊教練有限存取權。我可隨時撤回同意。"],
  privacy: ["Політика конфіденційності", "Privacy policy", "Политика конфиденциальности", "隱私政策"],
  request: ["Подати згоду на перевірку", "Submit consent for review", "Отправить согласие на проверку", "送出同意以供核實"],
  pending: ["Очікує перевірки оператора", "Awaiting operator verification", "Ожидает проверки оператора", "等待營運方核實"],
  name: ["Псевдонім дитини", "Child's nickname", "Псевдоним ребёнка", "兒童暱稱"],
  create: ["Створити закритий профіль", "Create private profile", "Создать закрытый профиль", "建立私人檔案"],
  revoke: ["Відкликати згоду / закрити запрошення", "Withdraw consent / close invitation", "Отозвать согласие / закрыть приглашение", "撤回同意／關閉邀請"],
  refresh: ["Оновити", "Refresh", "Обновить", "重新整理"],
  reviews: ["Перевірка згоди", "Consent verification", "Проверка согласия", "同意核實"],
  approve: ["Підтверджую перевірку представника, тренера й дозволеної юрисдикції за процедурою оператора.", "I confirm the guardian, coach and eligible jurisdiction were verified under the operator's procedure.", "Подтверждаю проверку представителя, тренера и разрешённой юрисдикции по процедуре оператора.", "我確認已依營運方流程核實監護人、教練與合資格司法管轄區。"],
  save: ["Зберегти", "Save", "Сохранить", "儲存"],
  activity: ["Активність", "Activity", "Активность", "活動"],
  day: ["Дата", "Date", "Дата", "日期"],
  journal: ["Перегляд журналу", "View activity log", "Посмотреть журнал", "查看活動記錄"],
  report: ["Підсумок для тренера", "Coach summary", "Отчёт для тренера", "教練摘要"],
  guidance: ["Підсумок охоплює до 100 останніх відміток. Категорії — для контролю тренером, без призначень ваги, дієт чи програм схуднення.", "The summary covers up to 100 recent entries. Categories support coach supervision and give no weight, diet or weight-loss prescriptions.", "Отчёт охватывает до 100 последних записей. Категории помогают тренеру без назначения веса, диет и программ похудения.", "摘要最多涵蓋最近 100 筆記錄。分類供教練督導使用，不提供重量、飲食或減重處方。"],
  observations: ["На що звернути увагу", "What to observe", "На что обратить внимание", "觀察重點"],
  participation: ["Участь у грі", "Participation in play", "Участие в игре", "遊戲參與"],
  balance: ["Рівновага", "Balance", "Равновесие", "平衡"],
  "controlled-movement": ["Контроль руху", "Movement control", "Контроль движения", "動作控制"],
  "active-play": ["Активна гра", "Active play", "Активная игра", "活躍遊戲"],
  coordination: ["Координація", "Coordination", "Координация", "協調"],
  "movement-skills": ["Рухові навички", "Movement skills", "Двигательные навыки", "動作技能"],
  "bodyweight-basics": ["Базові рухи з власною вагою", "Bodyweight movement basics", "Базовые движения с собственным весом", "自體重量基本動作"],
  EMPTY: ["Записів поки немає.", "No entries yet.", "Записей пока нет.", "目前沒有記錄。"],
  fail: ["Дію не виконано. Оновіть кабінет і перевірте стан запрошення чи доступу.", "The action could not be completed. Refresh and check the invitation or access status.", "Действие не выполнено. Обновите кабинет и проверьте приглашение или доступ.", "無法完成操作。請更新頁面並檢查邀請或存取狀態。"],
} as const;

function message(key: keyof typeof labels, locale: string) {
  const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];
  return labels[key][Math.max(0, locales.indexOf(locale as Locale))];
}

const notices = {
  "/privacy": [
    "JUNIOR зберігає псевдонім, вікову групу, команду, записи активності й відомості про згоду. Доступ мають представник та перевірений тренер. Дитячі дані не використовуються для рекламного профілювання чи хмарних моделей. Відкликання згоди видаляє профіль і журнал з активної бази. Записи згоди та копії мають окремі строки зберігання.",
    "JUNIOR stores a nickname, age band, team, activity entries and consent information. The guardian and verified coach have access. Children's data is never used for advertising profiles or cloud models. Withdrawal removes the profile and activity log from the live database. Consent records and backups have separate retention periods.",
    "JUNIOR хранит псевдоним, возрастную группу, команду, записи активности и сведения о согласии. Доступ есть у представителя и проверенного тренера. Детские данные не используются для рекламного профилирования или облачных моделей. Отзыв согласия удаляет профиль и журнал из рабочей базы. Записи о согласии и копии имеют отдельные сроки хранения.",
    "JUNIOR 保存暱稱、年齡組別、隊伍、活動記錄及同意資料。僅監護人及經核實的教練可以存取。兒童資料不用於廣告剖析或雲端模型。撤回同意後，檔案與活動記錄會從運行資料庫移除。同意記錄與備份有各自的保存期限。",
  ],
  "/terms": [
    "Платформа призначена для різних вікових груп. До 12 років профіль створює представник після персонального запрошення тренера й підтвердження згоди. Самостійна реєстрація від 12 років залежить від правил країни проживання. JUNIOR надає підсумки для нагляду тренером.",
    "The platform serves multiple age groups. For a child under 12, the guardian creates the profile after a personal coach invitation and verified consent. Self-registration from age 12 depends on the country of residence. JUNIOR provides summaries for coach supervision.",
    "Платформа предназначена для разных возрастов. До 12 лет профиль создаёт представитель после персонального приглашения тренера и подтверждения согласия. Самостоятельная регистрация с 12 лет зависит от правил страны проживания. JUNIOR предоставляет отчёты для сопровождения занятий тренером.",
    "平台服務不同年齡層。未滿 12 歲須由監護人於收到教練的個人邀請及完成同意核實後建立檔案。滿 12 歲自行註冊仍須符合居住國家規定。JUNIOR 提供教練督導用的摘要。",
  ],
  "/community-rules": [
    "Профілі JUNIOR закриті. Сторонні не можуть знайти їх у спільноті або надіслати дитині приватне повідомлення. Поважайте конфіденційність дитини в дописах і рейтингах.",
    "JUNIOR profiles are private. Other users cannot find them in the community or send a child a direct message. Respect children's privacy in posts and rankings.",
    "Профили JUNIOR закрыты. Посторонние не могут найти их в сообществе или отправить ребёнку личное сообщение. Уважайте частную жизнь ребёнка в публикациях и рейтингах.",
    "JUNIOR 檔案為私人資料。其他使用者無法在社群找到檔案或向兒童傳送私人訊息。請在貼文及排名中尊重兒童隱私。",
  ],
  "/help": [
    "Представник може переглянути журнал і відкликати згоду в JUNIOR. Запити про дані, видалення й перевірку повноважень надсилайте оператору через підтримку.",
    "Guardians can view the activity log and withdraw consent in JUNIOR. Contact the operator through Support for data, deletion and verification requests.",
    "Представитель может просмотреть журнал и отозвать согласие в JUNIOR. Запросы о данных, удалении и проверке полномочий направляйте оператору через поддержку.",
    "監護人可在 JUNIOR 查看活動記錄及撤回同意。資料、刪除與權限核實請求請透過支援聯絡營運方。",
  ],
} as const;

export function registrationAgeMessage(code: string, locale: string) {
  const keys = { age_required: "required", junior_invitation_required: "invitation", guardian_consent_required: "consentRequired", adult_coach_required: "adultCoach" } as const;
  if (Object.hasOwn(keys, code)) return message(keys[code as keyof typeof keys], locale);
}

async function api<T>(path: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(`/api/v1/junior/${path}`, {
    method, cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`Junior HTTP ${response.status}`);
  return response.json();
}

export function JuniorLegalNotice({ react, locale, path }: { react: React; locale: string; path: string }) {
  const [enabled, setEnabled] = react.useState(false);
  react.useEffect(() => { void api<Policy>("policy").then(policy => setEnabled(policy.enabled)).catch(() => {}); }, []);
  if (!enabled || !Object.hasOwn(notices, path)) return null;
  const index = Math.max(0, ["uk", "en", "ru", "zh-Hant"].indexOf(locale));
  return react.createElement("section", null, react.createElement("h2", null, "IRON FORCE JUNIOR"),
    react.createElement("p", { className: "help-text" }, notices[path as keyof typeof notices][index]));
}

export function RegistrationAge({ react, locale, onEligible }: { react: React; locale: string; onEligible: (value: boolean) => void }) {
  const [policy, setPolicy] = react.useState<Policy>();
  const [birthDate, setBirthDate] = react.useState("");
  const [jurisdiction, setJurisdiction] = react.useState("");
  react.useEffect(() => {
    void api<Policy>("policy").then(setPolicy).catch(error => {
      if (error instanceof Error && error.message === "Junior HTTP 404") onEligible(true);
    });
  }, [onEligible]);
  react.useEffect(() => {
    if (!policy) return;
    if (!policy.ageRequired) { onEligible(true); return; }
    const today = new Date().toISOString().slice(0, 10);
    const age = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - Number(today.slice(5) < birthDate.slice(5));
    onEligible(birthDate.length === 10 && birthDate <= today && age >= 12 && (age >= 18 || /^[A-Z]{2}$/.test(jurisdiction)));
  }, [birthDate, jurisdiction, policy, onEligible]);
  if (!policy?.ageRequired) return null;
  const el = react.createElement;
  return el("div", { className: "functional-fieldset" },
    el("label", null, message("birth", locale), el("input", { name: "birthDate", type: "date", required: true, value: birthDate,
      onChange: (event) => setBirthDate(event.currentTarget.value) })),
    el("label", null, message("country", locale), el("input", { name: "jurisdiction", autoComplete: "country", maxLength: 2, pattern: "[A-Z]{2}", value: jurisdiction,
      onChange: (event) => setJurisdiction(event.currentTarget.value.toUpperCase()) })),
    el("p", { className: "help-text" }, message("invitation", locale)),
  );
}

export function JuniorPanel({ react, locale, account }: { react: React; locale: string; account: Viewer }) {
  const { createElement: el, useEffect, useState } = react;
  const [policy, setPolicy] = useState<Policy>();
  const [invitations, setInvitations] = useState<Invite[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [journal, setJournal] = useState<{ id: string; entries: Entry[] }>();
  const [summary, setSummary] = useState<{ id: string; report: Report }>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = (key: keyof typeof labels) => message(key, locale);
  useEffect(() => { void api<Policy>("policy").then(setPolicy).catch(() => {}); }, []);
  if (!policy?.enabled) return null;

  async function reload() {
    setJournal(undefined);
    setSummary(undefined);
    const [pending, active, queue, teams] = await Promise.all([
      api<{ invitations: Invite[] }>("invitations"), api<{ profiles: Profile[] }>("profiles"),
      api<{ reviews: Review[] }>("reviews").catch(() => ({ reviews: [] })),
      account.role === "coach" ? fetch("/api/v1/rooms", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("Unable to list rooms");
        return await response.json() as { rooms: Room[] };
      }) : { rooms: [] },
    ]);
    setInvitations(pending.invitations);
    setProfiles(active.profiles);
    setReviews(queue.reviews);
    setRooms(teams.rooms.filter(room => room.owned === 1));
  }
  function run(action: () => Promise<unknown>) {
    if (busy) return;
    setFailed(false);
    setBusy(true);
    void action().catch(() => setFailed(true)).finally(() => setBusy(false));
  }
  const submit = (action: (data: FormData) => Promise<unknown>) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const form = event.currentTarget;
    run(async () => { await action(data); form.reset(); });
  };
  const action = (label: keyof typeof labels, perform: () => Promise<unknown>) => el("button", {
    className: "button secondary", type: "button", disabled: busy, onClick: () => run(perform),
  }, t(label));
  const field = (label: keyof typeof labels, name: string, type = "text", maxLength?: number) => el("label", null, t(label),
    el("input", { type, name, required: true, maxLength, ...(name === "jurisdiction" && { pattern: "[A-Z]{2}" }) }));
  const send = (label: keyof typeof labels) => el("button", { className: "button primary", disabled: busy }, t(label));
  const formProps = (handler: (data: FormData) => Promise<unknown>) => ({ className: "functional-fieldset", onSubmit: submit(handler) });
  const revoke = (id: string) => action("revoke", async () => { await api(`invitations/${id}`, "DELETE"); await reload(); });

  return el("details", { id: "junior", className: "workouts functional-section", onToggle: (event: SyntheticEvent<HTMLElement>) => {
    if (event.currentTarget.hasAttribute("open")) run(reload);
  } },
  el("summary", null, "IRON FORCE JUNIOR"),
  el("div", { className: "functional-body" },
    el("p", { className: "help-text" }, t("private")),
    el("p", null, t("guardianId"), " ", el("code", null, account.id)),
    action("refresh", reload),
    failed && el("p", { role: "alert", className: "error" }, t("fail")),
    account.role === "coach" && rooms.length > 0 && el("form", formProps(async data => {
      await api("invitations", "POST", { roomId: data.get("roomId"), guardianId: data.get("guardianId") }); await reload();
    }), el("label", null, t("room"), el("select", { name: "roomId", required: true },
      ...rooms.map(room => el("option", { key: room.id, value: room.id }, room.title)))),
    field("guardianId", "guardianId", "text", 36), send("invite")),
    invitations.length > 0 && el("h3", null, t("invitations")),
    ...invitations.map(invite => el("article", { className: "functional-card", key: invite.id },
      el("h4", null, invite.team),
      invite.state === "invited" && el("form", formProps(async data => {
        await api(`invitations/${invite.id}/consent`, "POST", { consentVersion: policy.consentVersion, consent: true, jurisdiction: data.get("jurisdiction") });
        await reload();
      }), el("a", { href: "/privacy", target: "_blank", rel: "noopener" }, t("privacy")), field("country", "jurisdiction", "text", 2),
        el("label", null, el("input", { type: "checkbox", required: true }), t("consent")), send("request")),
      invite.state === "review" && el("p", null, t("pending")),
      invite.state === "verified" && el("form", formProps(async data => {
        await api(`invitations/${invite.id}/profile`, "POST", { nickname: data.get("nickname"), birthDate: data.get("birthDate") }); await reload();
      }), field("name", "nickname", "text", 40), field("birth", "birthDate", "date"), send("create")),
      revoke(invite.id),
    )),
    reviews.length > 0 && el("h3", null, t("reviews")),
    ...reviews.map(review => el("form", { ...formProps(async () => {
      await api(`invitations/${review.id}/approve`, "POST", { guardianAndCoachVerified: true }); await reload();
    }), key: review.id }, el("p", null, review.team, " · ", review.jurisdiction),
      el("p", null, review.guardianId, " · ", review.coachId),
      el("label", null, el("input", { type: "checkbox", required: true }), t("approve")), send("save"))),
    ...profiles.map(profile => el("article", { className: "functional-card", key: profile.id },
      el("h3", null, profile.nickname), el("p", null, profile.team, " · ", profile.ageBand),
      action("journal", async () => setJournal({ id: profile.id, ...await api<{ entries: Entry[] }>(`profiles/${profile.id}/activity`) })),
      journal?.id === profile.id && (journal.entries.length ? el("ul", null, ...journal.entries.map(entry =>
        el("li", { key: `${entry.day}:${entry.activity}` }, entry.day, " · ", t(entry.activity)))) : el("p", null, t("EMPTY"))),
      profile.viewer === "guardian" && revoke(profile.id),
      profile.viewer === "coach" && action("report", async () => setSummary({ id: profile.id, report: await api<Report>(`profiles/${profile.id}/coach-support`) })),
      profile.viewer === "coach" && summary?.id === profile.id && el("div", null,
        el("p", null, t("guidance")),
        el("p", null, t("observations"), " · ", summary.report.observations.map(t).join(", ")),
        el("ul", null, ...summary.report.permittedActivities.map(kind => el("li", { key: kind }, t(kind), " · ", summary.report.counts[kind]))),
        el("form", formProps(async data => {
          await api(`profiles/${profile.id}/activity`, "POST", { activity: data.get("activity"), day: data.get("day") });
          setSummary({ id: profile.id, report: await api<Report>(`profiles/${profile.id}/coach-support`) });
        }), el("label", null, t("activity"), el("select", { name: "activity" }, ...summary.report.permittedActivities.map(kind =>
          el("option", { key: kind, value: kind }, t(kind))))), field("day", "day", "date"), send("save"))),
    )),
  ));
}
