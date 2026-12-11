import type { ComponentType, createElement, useEffect, useRef, useState } from "react";
import { ZERO_CIRCUITS, ZERO_EXERCISES } from "./zero-catalog.js";
import type { Localized } from "./zero-catalog.js";

type Locale = "uk" | "en" | "ru" | "zh-Hant";

interface ZeroReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}

interface PendingWorkout {
  id: string;
  operationId: string;
  title: string;
  minutes: number;
  date: string;
  rounds: number;
  reps: Record<string, number>;
}

type Api = (path: string, method: string, body?: object) => Promise<unknown>;

interface Props {
  react: ZeroReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  roundIcon: ComponentType<{ size: number }>;
}

const copy = {
  addRep: ["Додати повторення", "Add repetition", "Добавить повторение", "增加次數"],
  removeRep: ["Прибрати повторення", "Remove repetition", "Убрать повторение", "減少次數"],
  finish: ["Завершити тренування", "Finish workout", "Завершить тренировку", "結束訓練"],
  savedToJournal: ["Тренування збережено в журналі спортсмена.", "Workout saved to the athlete log.", "Тренировка сохранена в журнале спортсмена.", "訓練已儲存到運動員日誌。"],
  loginToSave: ["Увійдіть або зареєструйтесь, щоб зберегти результат у журналі. Після входу тренування збережеться автоматично.", "Sign in or join to save this result to your log. After signing in, the workout will be saved automatically.", "Войдите или зарегистрируйтесь, чтобы сохранить результат в журнале. После входа тренировка сохранится автоматически.", "請登入或註冊以將結果儲存到日誌，登入後將自動儲存本次訓練。"],
  exerciseCatalog: ["Каталог вправ", "Exercise catalog", "Каталог упражнений", "運動目錄"],
  category: ["Категорія", "Category", "Категория", "分類"],
  allCategories: ["Усі категорії", "All categories", "Все категории", "所有分類"],
  level: ["Рівень", "Level", "Уровень", "程度"],
  focus: ["Мета комплексу", "Circuit goal", "Цель комплекса", "訓練目標"],
  roundsWord: ["Рекомендовано кіл", "Recommended rounds", "Рекомендуемых кругов", "建議輪數"],
  softerLabel: ["Полегшений варіант", "Easier option", "Облегчённый вариант", "輕鬆版本"],
  muscles: ["М’язи", "Muscles", "Мышцы", "肌群"],
  difficulty: ["Складність", "Difficulty", "Сложность", "難度"],
  inventory: ["Інвентар", "Equipment", "Инвентарь", "器材"],
  dose: ["Повторення або тривалість", "Repetitions or duration", "Повторения или длительность", "次數或持續時間"],
  technique: ["Техніка виконання", "Technique", "Техника выполнения", "動作技巧"],
  mistakes: ["Типові помилки", "Common mistakes", "Типичные ошибки", "常見錯誤"],
  precautions: ["Застереження", "Precautions", "Предостережения", "注意事項"],
  variant: ["Полегшений варіант вправи", "Easier exercise option", "Облегчённый вариант упражнения", "動作輕鬆版本"],
  pickExercise: ["Виберіть вправу, щоб побачити техніку виконання.", "Select an exercise to see its technique.", "Выберите упражнение, чтобы увидеть технику выполнения.", "選擇一個動作以查看其技巧。"],
} as const;

const categoryLabels: Record<string, Localized> = {
  bodyweight: ["З власною вагою", "Bodyweight", "С собственным весом", "自體重量"],
  bottles: ["Пластикові пляшки води", "Water bottles", "Пластиковые бутылки воды", "塑膠水瓶"],
  bench: ["Із лавкою", "Bench", "Со скамьёй", "長凳"],
  wall: ["Біля стіни", "At the wall", "У стены", "靠牆"],
  limited: ["Обмежений простір", "Limited space", "Ограниченное пространство", "狹小空間"],
  warmup: ["Розминка", "Warm-up", "Разминка", "熱身"],
  mobility: ["Розтягування та мобільність", "Stretching and mobility", "Растяжка и мобильность", "伸展與活動度"],
  cardio: ["Кардіо без стрибків", "Low-impact cardio", "Кардио без прыжков", "低衝擊有氧"],
  strength: ["Силові вправи", "Strength exercises", "Силовые упражнения", "力量訓練"],
  recovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
};

const focusLabels: Record<string, Localized> = {
  beginner: ["Для початківців", "For beginners", "Для начинающих", "初學者"],
  intermediate: ["Середній рівень", "Intermediate level", "Средний уровень", "中級程度"],
  advanced: ["Підготовлені спортсмени", "Advanced athletes", "Подготовленные спортсмены", "進階運動員"],
  overweight: ["Для людей із надмірною вагою", "For people with excess weight", "Для людей с избыточным весом", "體重較重者適用"],
  limited: ["Дуже обмежений простір", "Very limited space", "Очень ограниченное пространство", "非常狹小的空間"],
  fullbody: ["Усе тіло", "Full body", "Всё тело", "全身"],
  split: ["Окремі групи м’язів", "Individual muscle groups", "Отдельные группы мышц", "特定肌群"],
  strength: ["Сила та витривалість", "Strength and endurance", "Сила и выносливость", "力量與耐力"],
  morning: ["Ранкова зарядка", "Morning routine", "Утренняя зарядка", "晨間鍛鍊"],
  recovery: ["Відновлення", "Recovery", "Восстановление", "恢復"],
};

const difficultyLabels: Record<number, Localized> = {
  1: ["Легкий рівень", "Easy level", "Лёгкий уровень", "程度輕鬆"],
  2: ["Середній рівень", "Moderate level", "Средний уровень", "程度中等"],
  3: ["Складний рівень", "Hard level", "Сложный уровень", "程度困難"],
};

const inventoryLabels: Record<string, Localized> = {
  none: ["Без інвентарю", "No equipment", "Без инвентаря", "免器材"],
  bottles: ["Пластикові пляшки води", "Water bottles", "Пластиковые бутылки воды", "塑膠水瓶"],
  bench: ["Стійка лавка або стілець", "Stable bench or chair", "Устойчивая скамья или стул", "穩固長凳或椅子"],
  wall: ["Стіна", "Wall", "Стена", "牆面"],
};

const muscleLabels: Record<string, Localized> = {
  chest: ["Груди", "Chest", "Грудь", "胸部"],
  back: ["Спина", "Back", "Спина", "背部"],
  shoulders: ["Плечі", "Shoulders", "Плечи", "肩部"],
  arms: ["Руки", "Arms", "Руки", "手臂"],
  core: ["Корпус", "Core", "Корпус", "核心"],
  glutes: ["Сідниці", "Glutes", "Ягодицы", "臀部"],
  quads: ["Передня поверхня стегна", "Quadriceps", "Передняя поверхность бедра", "股四頭肌"],
  hamstrings: ["Задня поверхня стегна", "Hamstrings", "Задняя поверхность бедра", "腿後肌"],
  calves: ["Литки", "Calves", "Икры", "小腿"],
  cardio: ["Кардіо", "Cardio", "Кардио", "有氧"],
};

const pendingKey = "iron-zero-pending";

function text(key: keyof typeof copy, locale: string): string {
  const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];
  const index = Math.max(0, locales.indexOf(locale as Locale));
  return copy[key][index];
}

function loc(values: Localized, locale: string): string {
  const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];
  const index = Math.max(0, locales.indexOf(locale as Locale));
  return values[index] ?? values[0];
}

function exerciseOf(id: string) {
  return ZERO_EXERCISES.find((item) => item.id === id) ?? ZERO_EXERCISES[0];
}

function readPending(): PendingWorkout | null {
  try {
    const raw = localStorage.getItem(pendingKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as PendingWorkout;
    if (!value || typeof value.id !== "string" || typeof value.operationId !== "string" || typeof value.title !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

function storePending(value: PendingWorkout | null): void {
  try {
    if (value) localStorage.setItem(pendingKey, JSON.stringify(value));
    else localStorage.removeItem(pendingKey);
  } catch {
    // Storage may be unavailable; the in-memory pending workout still saves in this session.
  }
}

function today(): string {
  return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function ZeroEquipment({ react, t, locale, api, accountId, roundIcon: RoundIcon }: Props) {
  const { createElement: el, useEffect, useRef, useState } = react;
  const [circuitIndex, setCircuitIndex] = useState(0);
  const circuit = ZERO_CIRCUITS[circuitIndex] ?? ZERO_CIRCUITS[0];
  const [manualRounds, setManualRounds] = useState(0);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  const [nowTick, setNowTick] = useState(0);
  const [repsByExercise, setRepsByExercise] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "login" | "error">("idle");
  const [savedSummary, setSavedSummary] = useState("");
  const [pending, setPending] = useState<PendingWorkout | null>(() => readPending());
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const savingPendingId = useRef<string | undefined>(undefined);

  const running = startedAt !== undefined;
  const elapsedMs = accumulatedMs + (running ? Math.max(0, nowTick - startedAt) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const roundSeconds = circuit.steps.reduce((total, step) => total + step.workSeconds + step.restSeconds, 0);
  const autoRounds = roundSeconds > 0 ? Math.floor(elapsedSeconds / roundSeconds) : 0;
  const rounds = manualRounds + autoRounds;

  let position = roundSeconds > 0 ? elapsedSeconds % roundSeconds : 0;
  let step = circuit.steps[0];
  for (let index = 0; index < circuit.steps.length; index += 1) {
    const candidate = circuit.steps[index];
    const span = candidate.workSeconds + candidate.restSeconds;
    if (position < span || index === circuit.steps.length - 1) {
      step = candidate;
      break;
    }
    position -= span;
  }
  const working = position < step.workSeconds;
  const remaining = (working ? step.workSeconds : step.workSeconds + step.restSeconds) - position;
  const currentExercise = step.exerciseId;
  const currentReps = repsByExercise[currentExercise] ?? 0;
  const totalReps = Object.values(repsByExercise).reduce((total, value) => total + value, 0);
  const currentName = loc(exerciseOf(currentExercise).name, locale);

  async function savePending(value: PendingWorkout, account: string): Promise<number> {
    await api("sync/push", "POST", {
      entity: "workout",
      id: value.id,
      baseVersion: 0,
      operationId: value.operationId,
      expectedAccountId: account,
      action: "upsert",
      data: { title: value.title, minutes: value.minutes, date: value.date },
    });
    let savedSets = 0;
    for (const [exerciseId, reps] of Object.entries(value.reps)) {
      if (!reps) continue;
      try {
        await api(`workouts/${value.id}/sets`, "POST", { exerciseId, reps, weightGrams: 0 });
        savedSets += 1;
      } catch {
        // Sets are athlete-only diary records; the workout itself is already saved.
      }
    }
    return savedSets;
  }

  function resetWorkout(clearPending: boolean) {
    setManualRounds(0);
    setAccumulatedMs(0);
    setStartedAt(undefined);
    setNowTick(0);
    setRepsByExercise({});
    if (clearPending) {
      setPending(null);
      storePending(null);
    }
  }

  useEffect(() => {
    if (!accountId || !pending || savingPendingId.current === pending.id) return;
    const value = pending;
    savingPendingId.current = value.id;
    setStatus("saving");
    void savePending(value, accountId)
      .then(() => {
        if (savingPendingId.current === value.id) savingPendingId.current = undefined;
        storePending(null);
        setPending(null);
        setSavedSummary(value.title);
        setStatus("saved");
        resetWorkout(false);
      })
      .catch(() => {
        if (savingPendingId.current === value.id) savingPendingId.current = undefined;
        setStatus("error");
      });
    // resetWorkout only touches stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, pending]);

  function changeCircuit(index: number) {
    setCircuitIndex(index);
    setStatus("idle");
    setSavedSummary("");
    resetWorkout(false);
  }

  function toggleTimer() {
    const now = Date.now();
    if (!running) {
      setNowTick(now);
      setStartedAt(now);
    } else {
      setAccumulatedMs(accumulatedMs + Math.max(0, now - startedAt));
      setStartedAt(undefined);
    }
  }

  function changeReps(delta: number) {
    setRepsByExercise((previous) => {
      const next = Math.max(0, Math.min(200, (previous[currentExercise] ?? 0) + delta));
      return { ...previous, [currentExercise]: next };
    });
  }

  async function finishWorkout() {
    if (running) {
      setAccumulatedMs(elapsedMs);
      setStartedAt(undefined);
    }
    const minutes = Math.max(1, Math.round(elapsedMs / 60000));
    const title = `ZERO EQUIPMENT · ${loc(circuit.name, locale)} · ${rounds} ${t("round")} · ${totalReps} ${t("reps")}`.slice(0, 120);
    const date = today();
    const reusable = pending && pending.title === title && pending.minutes === minutes && pending.date === date ? pending : null;
    const value: PendingWorkout = reusable ?? {
      id: crypto.randomUUID(),
      operationId: crypto.randomUUID(),
      title,
      minutes,
      date,
      rounds,
      reps: { ...repsByExercise },
    };
    setPending(value);
    storePending(value);
    if (!accountId) {
      setStatus("login");
      return;
    }
    if (savingPendingId.current === value.id) return;
    savingPendingId.current = value.id;
    setStatus("saving");
    try {
      await savePending(value, accountId);
      savingPendingId.current = undefined;
      storePending(null);
      setPending(null);
      setSavedSummary(title);
      setStatus("saved");
      resetWorkout(false);
    } catch {
      savingPendingId.current = undefined;
      setStatus("error");
    }
  }

  const busy = status === "saving";
  const hasActivity = elapsedMs > 0 || manualRounds > 0 || totalReps > 0;
  const statusText = status === "saving"
    ? t("loading")
    : status === "saved"
      ? `${text("savedToJournal", locale)} ${savedSummary}`
      : status === "login"
        ? text("loginToSave", locale)
        : status === "error"
          ? t("error")
          : "";
  const filteredExercises = categoryFilter === "all"
    ? ZERO_EXERCISES
    : ZERO_EXERCISES.filter((item) => item.category === categoryFilter);
  const selectedExercise = selectedExerciseId
    ? ZERO_EXERCISES.find((item) => item.id === selectedExerciseId) ?? null
    : null;

  return el("details", { className: "zero-details" },
    el("summary", null, loc(circuit.name, locale)),
    el("label", null, t("trainingCircuit"),
      el("select", {
        value: circuitIndex,
        onChange: (event: { currentTarget: HTMLSelectElement }) => changeCircuit(Number(event.currentTarget.value)),
      }, ...ZERO_CIRCUITS.map((item, index) => el("option", { key: item.id, value: index }, loc(item.name, locale)))),
    ),
    el("p", null, loc(circuit.instructions, locale)),
    el("p", null, `${text("level", locale)}: ${loc(difficultyLabels[circuit.level], locale)} · ${text("focus", locale)}: ${loc(focusLabels[circuit.focus], locale)} · ${text("roundsWord", locale)}: ${circuit.rounds}`),
    el("p", null, `${text("softerLabel", locale)}: ${loc(circuit.softer, locale)}`),
    el("ol", { className: "functional-list" },
      ...circuit.steps.map((item) => el("li", { key: item.exerciseId },
        loc(exerciseOf(item.exerciseId).name, locale), " · ", item.workSeconds, "/", item.restSeconds, " ", t("seconds"))),
    ),
    el("p", { "aria-live": "polite" },
      el(RoundIcon, { size: 15 }), t("round"), ": ", rounds,
    ),
    el("div", null,
      el("span", { "aria-live": "polite" }, `${working ? t("workInterval") : t("restInterval")} · ${currentName}`),
      " · ",
      el("output", { "aria-live": "off" }, `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`),
    ),
    el("div", null,
      el("span", { "aria-live": "polite" }, `${t("reps")} · ${currentName}: ${currentReps}`),
      " ",
      el("button", { type: "button", className: "eco-link", "aria-label": text("addRep", locale), disabled: currentReps >= 200, onClick: () => changeReps(1) }, "+"),
      " ",
      el("button", { type: "button", className: "eco-link", "aria-label": text("removeRep", locale), disabled: currentReps === 0, onClick: () => changeReps(-1) }, "−"),
    ),
    el("div", null,
      el("button", {
        type: "button", className: "eco-link",
        onClick: toggleTimer,
        children: t(running ? "pause" : "startTimer"),
      }),
      " ",
      el("button", { type: "button", className: "eco-link", onClick: () => setManualRounds(manualRounds + 1) }, t("countRound")),
      " ",
      el("button", {
        type: "button", className: "eco-link",
        disabled: !hasActivity && !running && status === "idle" && !pending,
        onClick: () => {
          setStatus("idle");
          setSavedSummary("");
          resetWorkout(true);
        },
      }, t("reset")),
    ),
    el("div", null,
      el("button", {
        type: "button", className: "button primary", disabled: busy || !hasActivity,
        onClick: () => void finishWorkout(),
      }, text("finish", locale)),
    ),
    statusText && el("p", { role: status === "error" ? "alert" : "status", className: status === "error" ? "error" : undefined }, statusText),
    el("div", null,
      el("p", null, el("strong", null, text("exerciseCatalog", locale))),
      el("label", null, text("category", locale),
        el("select", {
          value: categoryFilter,
          onChange: (event: { currentTarget: HTMLSelectElement }) => setCategoryFilter(event.currentTarget.value),
        },
          el("option", { value: "all" }, text("allCategories", locale)),
          ...Object.entries(categoryLabels).map(([key, values]) => el("option", { key, value: key }, loc(values, locale))),
        ),
      ),
      el("ul", { className: "functional-list" },
        ...filteredExercises.map((item) => el("li", { key: item.id },
          el("button", {
            type: "button", className: "eco-link", "aria-pressed": selectedExerciseId === item.id,
            onClick: () => setSelectedExerciseId(item.id),
          }, loc(item.name, locale)),
        )),
      ),
      selectedExercise
        ? el("div", null,
            el("p", null, el("strong", null, loc(selectedExercise.name, locale))),
            el("p", null, `${text("technique", locale)}: ${loc(selectedExercise.technique, locale)}`),
            el("p", null, `${text("muscles", locale)}: ${selectedExercise.muscles.map((group) => loc(muscleLabels[group], locale)).join(" · ")}`),
            el("p", null, `${text("difficulty", locale)}: ${loc(difficultyLabels[selectedExercise.difficulty], locale)} · ${text("inventory", locale)}: ${loc(inventoryLabels[selectedExercise.inventory], locale)} · ${text("dose", locale)}: ${selectedExercise.dose.min}–${selectedExercise.dose.max} ${selectedExercise.dose.kind === "reps" ? t("reps") : t("seconds")}`),
            el("p", null, `${text("mistakes", locale)}: ${loc(selectedExercise.mistakes, locale)}`),
            el("p", null, `${text("precautions", locale)}: ${loc(selectedExercise.precautions, locale)}`),
            el("p", null, `${text("variant", locale)}: ${loc(selectedExercise.variant, locale)}`),
          )
        : el("p", null, text("pickExercise", locale)),
    ),
  );
}
